"""Coins, chests, cards and quests of the day."""

from __future__ import annotations

import random
from collections import Counter
from datetime import date, datetime, timedelta

import pytest

from app.db.session import SessionLocal
from app.models import Entry, ExerciseResult, Quiz, User, UserCard, UserChest, UserDailyActivity, UserWallet
from app.services import achievement_service
from app.services import game_service as game
from app.services import progress_service as ps


def _signup(client, email: str = "g@example.com") -> dict[str, str]:
    token = client.post("/v1/auth/register", json={"email": email, "password": "password123"}).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _user_id(email: str = "g@example.com") -> int:
    with SessionLocal() as db:
        return db.query(User).filter_by(email=email).one().id


def _set(client, headers, section: str, score: int = 5, total: int = 5) -> None:
    answers = [{"id": f"q{i}", "correct": i < score} for i in range(total)]
    res = client.post(
        "/v1/exercises/results", json={"section": section, "level": 1, "part": "x", "answers": answers}, headers=headers
    )
    assert res.status_code == 201, res.text


def _state(client, headers) -> dict:
    res = client.get("/v1/game", headers=headers)
    assert res.status_code == 200, res.text
    return res.json()


def _give(user_id: int, **values) -> None:
    with SessionLocal() as db:
        wallet = db.get(UserWallet, user_id)
        for key, value in values.items():
            setattr(wallet, key, value)
        db.commit()


# --- catalogue and draws ----------------------------------------------------------------


def test_catalogue_is_complete() -> None:
    data = game.catalogue()
    assert len(data["cards"]) == len(data["by_key"]) == 174 and len(data["families"]) == 10
    assert Counter(c["family"] for c in data["cards"]) == {f["key"]: 12 if f["key"] == "zodiac" else 18 for f in data["families"]}
    for card in data["cards"]:
        assert card["rarity"] in game.RARITIES and len(card["key"]) <= 40
        for text in (card["meaning"], card["note"]):
            assert text["en"].strip() and text["fr"].strip()
    assert all(data["by_rarity"][r] for r in game.RARITIES)
    assert [len(game.UPGRADES[r]) for r in game.RARITIES] == [game.MAX_LEVEL - 1] * 4


def test_odds_add_up_and_each_chest_keeps_its_promise() -> None:
    order = {r: i for i, r in enumerate(game.RARITIES)}
    for chest in game.CHESTS.values():
        assert sum(chest.odds) == pytest.approx(100)
        for seed in range(300):
            drawn, _, _ = game.draw(chest, set(), 0, 0, random.Random(seed))
            assert len(drawn) == chest.cards
            assert max(order[d.rarity] for d in drawn) >= order[chest.promise]
            assert [order[d.rarity] for d in drawn] == sorted(order[d.rarity] for d in drawn)


def test_guarantees_never_wait_longer_than_announced() -> None:
    rng = random.Random(7)
    since_epic = since_legendary = 0
    longest = [0, 0]
    for _ in range(4000):
        _, since_epic, since_legendary = game.draw(game.CHESTS["bamboo"], set(), since_epic, since_legendary, rng)
        longest = [max(longest[0], since_epic), max(longest[1], since_legendary)]
    assert longest[0] < game.EPIC_WITHIN and longest[1] < game.LEGENDARY_WITHIN


def test_bigger_chests_are_better_deals_for_good_cards() -> None:
    def per_legendary(kind: str) -> float:
        chest, rng, count = game.CHESTS[kind], random.Random(3), 0
        epic = legendary = 0
        for _ in range(3000):
            drawn, epic, legendary = game.draw(chest, set(), epic, legendary, rng)
            count += sum(d.rarity == "legendary" for d in drawn)
        return 3000 * chest.price / count

    prices = [per_legendary(k) for k in ("bamboo", "jade", "dragon")]
    assert prices == sorted(prices, reverse=True)


# --- coins ------------------------------------------------------------------------------


def test_one_xp_is_one_coin_counted_once(client) -> None:
    headers = _signup(client)
    progress = client.get("/v1/progress/me", headers=headers).json()
    assert progress["game"] == {"coins": game.WELCOME_COINS, "chests": 1, "gifts": 0}
    _set(client, headers, "speaking")  # 5 right answers: 35 XP
    xp = client.get("/v1/progress/me", headers=headers).json()["xp"]
    assert xp == ps.set_xp(5, 5) == 35
    for _ in range(3):
        assert client.get("/v1/progress/me", headers=headers).json()["game"]["coins"] == game.WELCOME_COINS + xp
    assert _state(client, headers)["coins"] == game.WELCOME_COINS + xp


def test_past_xp_counts_up_to_a_limit_and_each_rank_gives_one_chest(client) -> None:
    headers = _signup(client)
    user_id = _user_id()
    with SessionLocal() as db:
        progress = ps.get_progress(db, user_id)
        for i in range(8):
            db.add(UserDailyActivity(user_id=user_id, day=date(2026, 1, 1) + timedelta(days=i * 5), xp=900, actions=1))
        db.flush()
        ps.recompute(db, progress)
        db.commit()
        assert progress.xp == 7200  # 4th rank
    state = _state(client, headers)
    assert state["coins"] == game.WELCOME_COINS + game.PAST_XP_COINS
    assert [g["rank"] for g in state["gifts"]] == ["rooster", "rabbit", "goat"]
    owned = {c["kind"]: c["owned"] for c in state["chests"]}
    assert owned == {"bamboo": 0, "lacquer": 4, "jade": 0, "dragon": 0}
    again = _state(client, headers)
    assert again["gifts"] == [] and again["chests"] == state["chests"]
    assert client.get("/v1/progress/me", headers=headers).json()["game"]["chests"] == 4


# --- chests -----------------------------------------------------------------------------


def test_open_a_won_chest_then_buy_one(client) -> None:
    headers = _signup(client)
    _state(client, headers)
    res = client.post("/v1/game/chests/open", json={"kind": "lacquer"}, headers=headers)
    assert res.status_code == 200, res.text
    assert len(res.json()["cards"]) == 6 and res.json()["coins"] == game.WELCOME_COINS
    state = _state(client, headers)
    found = {c["key"]: c for c in state["cards"] if c["level"]}
    assert set(found) == {c["key"] for c in res.json()["cards"]}
    assert sum(1 + c["copies"] for c in found.values()) == 6
    # No other chest was won, and there are too few coins for the next one.
    assert client.post("/v1/game/chests/open", json={"kind": "lacquer"}, headers=headers).status_code == 409
    assert client.post("/v1/game/chests/open", json={"kind": "jade", "buy": True}, headers=headers).status_code == 409
    bought = client.post("/v1/game/chests/open", json={"kind": "bamboo", "buy": True}, headers=headers)
    assert bought.status_code == 200 and bought.json()["coins"] == 0
    assert client.post("/v1/game/chests/open", json={"kind": "bamboo", "buy": True}, headers=headers).status_code == 409
    assert _state(client, headers)["chests_opened"] == 2
    assert client.get("/v1/progress/me", headers=headers).json()["game"] == {"coins": 0, "chests": 0, "gifts": 0}


def test_copies_that_no_longer_serve_become_coins(client) -> None:
    headers = _signup(client)
    _state(client, headers)
    user_id = _user_id()
    with SessionLocal() as db:
        for card in game.catalogue()["cards"]:
            db.add(UserCard(user_id=user_id, card_key=card["key"], level=game.MAX_LEVEL, copies=0))
        db.commit()
    body = client.post("/v1/game/chests/open", json={"kind": "lacquer"}, headers=headers).json()
    refunds = [c["refund"] for c in body["cards"]]
    assert refunds == [game.SPARE_COINS[c["rarity"]] for c in body["cards"]]
    assert body["coins"] == game.WELCOME_COINS + sum(refunds)
    assert not any(c["new"] or c["copies"] for c in body["cards"])


def test_upgrade_costs_copies_and_coins(client) -> None:
    headers = _signup(client)
    _state(client, headers)
    user_id = _user_id()
    with SessionLocal() as db:
        db.add(UserCard(user_id=user_id, card_key="nature.mountain", level=1, copies=0))
        db.commit()

    def upgrade():
        return client.post("/v1/game/cards/upgrade", json={"key": "nature.mountain"}, headers=headers)

    assert upgrade().status_code == 409  # one copy missing
    with SessionLocal() as db:
        db.get(UserCard, (user_id, "nature.mountain")).copies = 7
        db.commit()
    body = upgrade().json()
    assert (body["level"], body["copies"], body["need"], body["cost"]) == (2, 6, 2, 100)
    assert upgrade().json()["level"] == 3
    assert _state(client, headers)["coins"] == game.WELCOME_COINS - 150
    _give(user_id, coins=10_000)
    with SessionLocal() as db:
        row = db.get(UserCard, (user_id, "nature.mountain"))
        row.level, row.copies = game.MAX_LEVEL, 50
        db.commit()
    assert upgrade().status_code == 409
    assert client.post("/v1/game/cards/upgrade", json={"key": "nature.rain"}, headers=headers).status_code == 409
    assert _state(client, headers)["coins"] == 10_000  # refused: nothing spent


def test_failed_upgrade_gives_the_coins_back(client, monkeypatch) -> None:
    headers = _signup(client)
    _state(client, headers)
    user_id = _user_id()
    with SessionLocal() as db:
        db.add(UserCard(user_id=user_id, card_key="nature.mountain", level=1, copies=2))
        db.commit()
    spend = game._spend

    def spend_while_another_tab_upgrades(db, uid, coins):
        spend(db, uid, coins)
        db.get(UserCard, (uid, "nature.mountain")).copies = 0
        db.flush()

    monkeypatch.setattr(game, "_spend", spend_while_another_tab_upgrades)
    assert client.post("/v1/game/cards/upgrade", json={"key": "nature.mountain"}, headers=headers).status_code == 409
    state = _state(client, headers)
    card = next(c for c in state["cards"] if c["key"] == "nature.mountain")
    assert state["coins"] == game.WELCOME_COINS and (card["level"], card["copies"]) == (1, 2)


def test_shop_sells_each_card_once_a_day(client) -> None:
    headers = _signup(client)
    offers = _state(client, headers)["shop"]
    assert len(offers) == 3 and offers[0]["price"] == game.SHOP_PRICES["common"]
    res = client.post("/v1/game/cards/buy", json={"key": offers[0]["key"]}, headers=headers)
    assert res.status_code == 200 and res.json()["new"] and res.json()["level"] == 1
    again = client.post("/v1/game/cards/buy", json={"key": offers[0]["key"]}, headers=headers)
    assert again.status_code == 409 and again.json()["detail"] == "Already collected."
    assert client.post("/v1/game/cards/buy", json={"key": offers[2]["key"]}, headers=headers).status_code == 409
    state = _state(client, headers)
    assert state["coins"] == game.WELCOME_COINS - game.SHOP_PRICES["common"]
    # The refused purchase left the offer open.
    assert [o["bought"] for o in state["shop"]] == [True, False, False]
    sunday = date(2027, 1, 3)
    assert game.catalogue()["by_key"][game.shop_of(1, sunday)[2]]["rarity"] == "legendary"


# --- quests -----------------------------------------------------------------------------


def test_quests_change_every_day_and_differ() -> None:
    days = [game.quests_of(12, date(2027, 1, 1) + timedelta(days=i)) for i in range(12)]
    for quests in days:
        assert quests[0] == "goal" and len(set(quests)) == 3 and set(quests) <= set(game.QUESTS)
    assert all(a[1] != b[1] and a[2] != b[2] for a, b in zip(days, days[1:]))
    assert {q for quests in days for q in quests} == set(game.QUESTS)


def test_quests_are_paid_once_and_the_third_gives_a_chest(client, monkeypatch) -> None:
    monkeypatch.setattr(game, "quests_of", lambda *_: ["goal", "speaking", "perfect"])
    headers = _signup(client)
    state = _state(client, headers)
    assert [(q["value"], q["done"]) for q in state["quests"]["items"]] == [(0, False)] * 3
    assert client.post("/v1/game/quests/speaking/claim", headers=headers).status_code == 409
    _set(client, headers, "speaking", 3, 5)
    items = {q["key"]: q for q in _state(client, headers)["quests"]["items"]}
    assert items["speaking"]["done"] and not items["perfect"]["done"]
    assert client.post("/v1/game/quests/speaking/claim", headers=headers).json() == {"coins": 50, "chest": None}
    assert client.post("/v1/game/quests/speaking/claim", headers=headers).status_code == 409
    for _ in range(6):
        _set(client, headers, "handwriting", 5, 5)
    assert client.post("/v1/game/quests/perfect/claim", headers=headers).json() == {"coins": 60, "chest": None}
    before = _state(client, headers)
    assert client.post("/v1/game/quests/goal/claim", headers=headers).json() == {"coins": 50, "chest": "bamboo"}
    after = _state(client, headers)
    assert after["coins"] == before["coins"] + 50
    assert after["quests"]["chest"]["claimed"] and all(q["claimed"] for q in after["quests"]["items"])
    assert next(c for c in after["chests"] if c["kind"] == "bamboo")["owned"] == 1


def test_one_quest_can_be_swapped_each_day(client) -> None:
    headers = _signup(client)
    items = [q["key"] for q in _state(client, headers)["quests"]["items"]]
    assert client.post("/v1/game/quests/goal/swap", headers=headers).status_code == 409
    assert client.post(f"/v1/game/quests/{items[1]}/swap", headers=headers).status_code == 204
    state = _state(client, headers)
    now = [q["key"] for q in state["quests"]["items"]]
    assert now[1] != items[1] and now[2] == items[2] and not state["quests"]["can_swap"]
    assert client.post(f"/v1/game/quests/{items[2]}/swap", headers=headers).status_code == 409


def test_quests_follow_the_learners_own_day(client) -> None:
    headers = _signup(client)
    client.put("/v1/progress/profile", json={"timezone": "Asia/Shanghai"}, headers=headers)
    user_id = _user_id()
    with SessionLocal() as db:
        late = game.state(db, user_id, now=datetime(2026, 12, 29, 15, 59))
        next_day = game.state(db, user_id, now=datetime(2026, 12, 29, 16, 1))
    assert late["quests"]["next_at"] == "2026-12-29T16:00:00Z"
    assert next_day["quests"]["next_at"] == "2026-12-30T16:00:00Z"
    assert [q["key"] for q in late["quests"]["items"]] != [q["key"] for q in next_day["quests"]["items"]]


# --- families, showcase, account --------------------------------------------------------


def test_a_complete_family_is_rewarded_once(client) -> None:
    headers = _signup(client)
    _state(client, headers)
    user_id = _user_id()
    keys = [c["key"] for c in game.catalogue()["cards"] if c["family"] == "zodiac"]
    with SessionLocal() as db:
        db.add_all([UserCard(user_id=user_id, card_key=k, level=1, copies=0) for k in keys[:-1]])
        db.commit()
    assert client.post("/v1/game/families/zodiac/claim", headers=headers).status_code == 409
    with SessionLocal() as db:
        db.add(UserCard(user_id=user_id, card_key=keys[-1], level=1, copies=0))
        db.commit()
    assert client.post("/v1/game/families/zodiac/claim", headers=headers).json() == {"coins": 1000, "chest": "jade"}
    assert client.post("/v1/game/families/zodiac/claim", headers=headers).status_code == 409
    assert client.post("/v1/game/families/nothing/claim", headers=headers).status_code == 409


def test_showcase_card_on_the_leaderboard(client) -> None:
    headers = _signup(client)
    _set(client, headers, "listening")
    assert client.get("/v1/leaderboard", headers=headers).json()["top"][0]["card"] is None
    assert client.put("/v1/game/showcase", json={"key": "myths.qilin"}, headers=headers).status_code == 409
    with SessionLocal() as db:
        db.add(UserCard(user_id=_user_id(), card_key="myths.qilin", level=2, copies=0))
        db.commit()
    assert client.put("/v1/game/showcase", json={"key": "myths.qilin"}, headers=headers).status_code == 204
    entry = client.get("/v1/leaderboard", headers={**headers, "X-Language": "fr"}).json()["top"][0]
    assert entry["card"]["hanzi"] == "麒麟" and entry["card"]["level"] == 2
    assert "user_id" not in entry
    assert client.put("/v1/game/showcase", json={"key": None}, headers=headers).status_code == 204
    assert _state(client, headers)["showcase"] is None


def test_languages_export_and_deletion(client) -> None:
    headers = _signup(client)
    card = next(c for c in _state(client, {**headers, "X-Language": "fr"})["cards"] if c["key"] == "nature.mountain")
    assert card["meaning"] == "montagne" and card["level"] == 0
    client.post("/v1/game/chests/open", json={"kind": "lacquer"}, headers=headers)
    user_id = _user_id()
    from app.services.account_data_service import delete_user, export_user_data

    with SessionLocal() as db:
        user = db.get(User, user_id)
        data = export_user_data(db, user)
        assert data["user_wallets"][0]["chests_opened"] == 1 and data["user_cards"]
        delete_user(db, user)
        assert db.query(UserCard).count() == db.query(UserWallet).count() == db.query(UserChest).count() == 0


def test_the_game_needs_an_account(client) -> None:
    assert client.get("/v1/game").status_code == 401
    assert client.post("/v1/game/chests/open", json={"kind": "bamboo", "buy": True}).status_code == 401


# --- one word written or said during a quiz ---------------------------------------------


def _word(client, headers, entry_id: int, mode: str = "guided", correct: bool = True):
    return client.post(
        "/v1/exercises/word",
        json={"entry_id": entry_id, "mode": mode, "correct": correct},
        headers=headers,
    )


def _entry_ids(count: int) -> list[int]:
    with SessionLocal() as db:
        return [e.id for e in db.query(Entry).order_by(Entry.id).limit(count)]


def test_a_word_of_the_quiz_is_worth_one_answer(client, seed_quizzes) -> None:
    headers = _signup(client)
    entry_id = _entry_ids(1)[0]
    assert _word(client, headers, entry_id).json()["xp"]["gained"] == 5  # no bonus of a finished set
    assert _word(client, headers, entry_id, "read", correct=False).json()["xp"]["gained"] == 2
    with SessionLocal() as db:
        rows = db.query(ExerciseResult).order_by(ExerciseResult.id).all()
        quiz = db.get(Quiz, db.get(Entry, entry_id).quiz_id)
        assert [(r.section, r.part_key, r.score, r.total) for r in rows] == [
            ("handwriting", "quiz-guided", 1, 1),
            ("speaking", "quiz-read", 0, 1),
        ]
        assert {(r.version, r.level) for r in rows} == {(quiz.version, quiz.level)}


def test_a_word_must_exist_and_the_exercise_match(client, seed_quizzes) -> None:
    headers = _signup(client)
    entry_id = _entry_ids(1)[0]
    assert _word(client, headers, 999_999).status_code == 404
    assert _word(client, headers, entry_id, "listening").status_code == 422
    assert client.post("/v1/exercises/word", json={}).status_code in (401, 403)


def test_five_words_of_the_quiz_make_a_set(client, seed_quizzes) -> None:
    headers = _signup(client)
    user_id = _user_id()
    ids = _entry_ids(2)

    def counted() -> tuple[int, int, int, int, int]:
        with SessionLocal() as db:
            badges = achievement_service.values(db, user_id)
            progress = ps.get_progress(db, user_id)
            today = game._quest_values(db, progress, ps.local_today(progress.timezone))
            return badges["handwriting"], badges["perfect"], badges["drawings"], today.get("handwriting", 0), today["perfect"]

    for i in range(4):
        assert _word(client, headers, ids[i % 2]).status_code == 200
    assert counted() == (0, 0, 4, 0, 0)
    _word(client, headers, ids[0])
    assert counted() == (1, 0, 5, 1, 0)
