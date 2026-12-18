"""XP, ranks, streaks and the leaderboard."""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

from app.db.session import SessionLocal
from app.models.progress import UserProgress
from app.services import progress_service as ps


def d(n: int) -> date:
    return date(2026, 12, 1) + timedelta(days=n)


# --- rules --------------------------------------------------------------------------------


def test_xp_rules() -> None:
    assert ps.answer_xp(True) == 5 and ps.answer_xp(False) == 2
    assert ps.set_xp(18, 20) == 2 * 20 + 3 * 18 + 10
    assert ps.set_xp(0, 0) == 0  # skipped structures etc.
    assert ps.set_xp(99, 10) == ps.set_xp(10, 10)  # never more right answers than questions
    assert ps.expression_xp(None) == 20 and ps.expression_xp(100) == 40


def test_ranks_get_far_apart() -> None:
    assert [ps.rank_info(x)["key"] for x in (0, 599, 600, 999_999, 1_000_000, 10**7)] == [
        "rat", "rat", "rooster", "tiger", "dragon", "dragon",
    ]
    gaps = [b[2] - a[2] for a, b in zip(ps.RANKS, ps.RANKS[1:])]
    assert gaps == sorted(gaps)  # each rank takes longer than the one before
    assert ps.rank_info(1_000_000)["next_xp"] is None


def test_streak_milestones_jokers_and_breaks() -> None:
    days = [(d(i), 50) for i in range(10)]
    t = ps.replay(days)
    assert (t.streak, t.freezes) == (10, 1)
    assert t.xp == 10 * 50 + 100  # milestone bonus on day 10
    # One missed day is covered by the joker.
    t = ps.replay(days + [(d(11), 50)])
    assert (t.streak, t.freezes) == (11, 0)
    # Two missed days with one joker: the streak restarts.
    t = ps.replay(days + [(d(12), 50)])
    assert (t.streak, t.best_streak) == (1, 10)
    # Jokers stop at 2; bonuses stop at +500.
    long = ps.replay([(d(i), 10) for i in range(70)])
    assert long.freezes == 2 and long.streak == 70
    assert long.xp == 70 * 10 + 100 + 200 + 300 + 400 + 500 + 500 + 500


def test_daily_cap() -> None:
    assert ps.replay([(d(0), 50_000)]).xp == ps.DAILY_CAP


def test_live_streak_today() -> None:
    p = UserProgress(streak=12, freezes=1, last_active_day=d(10))
    assert ps.live_streak(p, d(10)) == (12, True)
    assert ps.live_streak(p, d(11)) == (12, False)  # not trained yet today
    assert ps.live_streak(p, d(12)) == (12, False)  # one missed day, one joker
    assert ps.live_streak(p, d(13)) == (0, False)  # lost


def test_local_day_follows_the_time_zone() -> None:
    late_utc = datetime(2026, 12, 18, 20, 0, tzinfo=timezone.utc)  # 04:00 next day in Shanghai
    assert ps.local_today("Asia/Shanghai", late_utc) == date(2026, 12, 19)
    assert ps.local_today("Europe/Paris", late_utc) == date(2026, 12, 18)
    assert ps.local_today("Not/AZone", late_utc) == date(2026, 12, 18)


# --- API ----------------------------------------------------------------------------------


def _signup(client, email: str) -> dict[str, str]:
    token = client.post("/v1/auth/register", json={"email": email, "password": "password123"}).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _finish_set(client, headers, score: int, total: int):
    answers = [{"id": f"q{i}", "correct": i < score} for i in range(total)]
    return client.post(
        "/v1/exercises/results",
        json={"section": "listening", "level": 1, "part": "L1", "answers": answers},
        headers=headers,
    )


def test_new_account_starts_as_rat_with_a_nickname(client) -> None:
    me = client.get("/v1/progress/me", headers=_signup(client, "new@example.com")).json()
    assert me["xp"] == 0 and me["rank"]["key"] == "rat" and me["rank"]["next_key"] == "rooster"
    assert me["streak"]["current"] == 0 and len(me["streak"]["week"]) == 7
    assert me["nickname"] and "@" not in me["nickname"]


def test_finishing_a_set_earns_xp_starts_the_streak_and_can_rank_up(client, seed_quizzes) -> None:
    headers = _signup(client, "learner@example.com")
    body = _finish_set(client, headers, 8, 10).json()
    assert body["xp"]["gained"] == ps.set_xp(8, 10) and body["xp"]["ranked_up"] is False
    me = client.get("/v1/progress/me", headers=headers).json()
    assert me["xp"] == ps.set_xp(8, 10)
    assert me["streak"]["current"] == 1 and me["streak"]["today_done"] is True
    # Enough sets to pass 600 XP: rank 2.
    ups = [_finish_set(client, headers, 10, 10).json()["xp"]["ranked_up"] for _ in range(10)]
    assert ups.count(True) == 1  # 600 XP passed exactly once
    assert client.get("/v1/progress/me", headers=headers).json()["rank"]["key"] == "rooster"


def test_vocabulary_answers_earn_xp_once(client, seed_quizzes) -> None:
    headers = _signup(client, "vocab@example.com")
    due = client.get("/v1/srs/due?quiz=HSK1&count=2", headers=headers).json()
    first = due[0]
    entry_id = first.get("entry_id") or first.get("id")
    client.post("/v1/srs/rate", json={"entry_id": entry_id, "rating": "good"}, headers=headers)
    client.post("/v1/srs/rate", json={"entry_id": entry_id, "rating": "again", "replaces_last": True}, headers=headers)
    assert client.get("/v1/progress/me", headers=headers).json()["xp"] == ps.answer_xp(True)


def test_leaderboard_top_me_and_hidden(client, seed_quizzes) -> None:
    players = {}
    for i, n in enumerate([10, 6, 3, 1]):
        h = _signup(client, f"p{i}@example.com")
        for _ in range(n):
            _finish_set(client, h, 10, 10)
        players[i] = h
    board = client.get("/v1/leaderboard", headers=players[3]).json()
    assert [e["xp"] for e in board["top"]] == sorted([e["xp"] for e in board["top"]], reverse=True)
    assert board["top"][0]["position"] == 1 and board["players"] >= 4
    assert any(e["is_me"] for e in board["top"]) and board["me"] is None
    assert all("email" not in e and "@" not in e["nickname"] for e in board["top"])
    # Hide the leader: gone from the board, no position.
    client.put("/v1/progress/profile", json={"hidden": True}, headers=players[0])
    board = client.get("/v1/leaderboard", headers=players[1]).json()
    assert board["top"][0]["is_me"] is True
    assert client.get("/v1/progress/me", headers=players[0]).json()["position"] is None


def test_nickname_rules(client) -> None:
    a, b = _signup(client, "nick-a@example.com"), _signup(client, "nick-b@example.com")
    ok = client.put("/v1/progress/profile", json={"nickname": "  Panda   du Nord "}, headers=a)
    assert ok.status_code == 200 and ok.json()["nickname"] == "Panda du Nord"
    taken = client.put("/v1/progress/profile", json={"nickname": "panda du nord"}, headers={**b, "X-Language": "fr"})
    assert taken.status_code == 409 and "déjà pris" in taken.json()["detail"]
    for bad in ["ab", "x" * 21, "me@mail.com", "<script>", "   "]:
        assert client.put("/v1/progress/profile", json={"nickname": bad}, headers=b).status_code == 422, bad


def test_timezone_is_saved_when_valid(client) -> None:
    h = _signup(client, "tz@example.com")
    assert client.put("/v1/progress/profile", json={"timezone": "Asia/Shanghai"}, headers=h).json()["timezone"] == "Asia/Shanghai"
    assert client.put("/v1/progress/profile", json={"timezone": "Mars/Base"}, headers=h).json()["timezone"] == "Asia/Shanghai"


def test_progress_is_deleted_with_the_account(client, seed_quizzes) -> None:
    h = _signup(client, "gone@example.com")
    _finish_set(client, h, 5, 5)
    assert client.request("DELETE", "/v1/account", json={"password": "password123"}, headers=h).status_code == 204
    from app.models.progress import UserDailyActivity

    with SessionLocal() as db:
        assert db.query(UserDailyActivity).count() == 0
        assert db.query(UserProgress).count() == 0


# --- nickname pop-up ----------------------------------------------------------------------


def test_nickname_prompt_until_chosen(client) -> None:
    headers = _signup(client, "prompt@example.com")
    assert client.get("/v1/progress/me", headers=headers).json()["nickname_prompt"] is True
    me = client.put("/v1/progress/profile", json={"nickname": "Petit Panda"}, headers=headers).json()
    assert me["nickname"] == "Petit Panda" and me["nickname_prompt"] is False


def test_nickname_prompt_dont_ask_again_keeps_the_nickname(client) -> None:
    headers = _signup(client, "later@example.com")
    before = client.get("/v1/progress/me", headers=headers).json()["nickname"]
    me = client.put("/v1/progress/profile", json={"nickname_prompt_off": True}, headers=headers).json()
    assert me["nickname_prompt"] is False and me["nickname"] == before


def test_register_with_a_nickname(client) -> None:
    res = client.post(
        "/v1/auth/register", json={"email": "nick@example.com", "password": "password123", "nickname": "  Dragon   Rouge "}
    )
    assert res.status_code == 201, res.text
    headers = {"Authorization": f"Bearer {res.json()['access_token']}"}
    me = client.get("/v1/progress/me", headers=headers).json()
    assert me["nickname"] == "Dragon Rouge" and me["nickname_prompt"] is False

    taken = client.post(
        "/v1/auth/register", json={"email": "other@example.com", "password": "password123", "nickname": "dragon rouge"}
    )
    assert taken.status_code == 409
    bad = client.post("/v1/auth/register", json={"email": "x@example.com", "password": "password123", "nickname": "a@b"})
    assert bad.status_code == 422
    # Neither failed sign-up created an account.
    login = client.post("/v1/auth/login", json={"email": "other@example.com", "password": "password123"})
    assert login.status_code == 401


def test_migration_0018_regex_matches_generated_nicknames() -> None:
    import importlib.util
    import pathlib

    path = pathlib.Path(__file__).parents[1] / "alembic" / "versions" / "0018_nickname_prompt.py"
    spec = importlib.util.spec_from_file_location("m0018", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    for animal in ps._NICK_ANIMALS:
        assert module._GENERATED.match(f"{animal} 4821")
    assert module._GENERATED.match("Learner 123456")
    assert not module._GENERATED.match("Petit Panda") and not module._GENERATED.match("Panda 12")
