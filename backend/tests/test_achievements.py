"""Achievements, daily goal, HSK level and the welcome steps."""

from __future__ import annotations

from datetime import timedelta

from app.core.utc import utcnow
from app.db.session import SessionLocal
from app.models import ExerciseResult, UserDailyActivity
from app.services import achievement_service as ach
from app.services import progress_service as ps


def _signup(client, email: str) -> dict[str, str]:
    token = client.post("/v1/auth/register", json={"email": email, "password": "password123"}).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _set(client, headers, score: int, total: int, section: str = "listening") -> None:
    answers = [{"id": f"q{i}", "correct": i < score} for i in range(total)]
    res = client.post(
        "/v1/exercises/results",
        json={"section": section, "level": 1, "part": "L1", "answers": answers},
        headers=headers,
    )
    assert res.status_code == 201, res.text


def _get(client, headers) -> dict:
    body = client.get("/v1/achievements", headers=headers).json()
    return {**body, "by_key": {item["key"]: item for item in body["items"]}}


def test_tiers_are_increasing_and_counted() -> None:
    assert len(ach.ACHIEVEMENTS) == 15
    for _, steps in ach.ACHIEVEMENTS:
        assert list(steps) == sorted(set(steps))
    assert [ach.tier_for(v, (5, 25, 100)) for v in (0, 4, 5, 24, 25, 100, 999)] == [0, 0, 1, 1, 2, 3, 3]


def test_new_account_has_nothing_unlocked(client) -> None:
    body = _get(client, _signup(client, "a@example.com"))
    assert (body["unlocked"], body["total"], body["fresh"]) == (0, 45, [])
    assert body["by_key"]["perfect"] == {
        "key": "perfect", "value": 0, "tier": 0, "steps": [1, 10, 50], "next": 1, "unlocked_at": None,
    }


def test_a_flawless_set_unlocks_perfect_and_is_announced_once(client, seed_quizzes) -> None:
    headers = _signup(client, "b@example.com")
    _set(client, headers, 4, 4)  # too short to count as flawless
    _set(client, headers, 9, 10)
    assert _get(client, headers)["by_key"]["perfect"]["tier"] == 0
    _set(client, headers, 10, 10)
    body = _get(client, headers)
    assert body["by_key"]["perfect"]["tier"] == 1 and body["by_key"]["perfect"]["next"] == 10
    assert body["by_key"]["listening"]["value"] == 3
    assert body["fresh"] == [{"key": "perfect", "tier": 1}]
    assert client.post("/v1/achievements/seen", headers=headers).status_code == 204
    assert _get(client, headers)["fresh"] == []


def test_explorer_counts_different_kinds_of_practice(client, seed_quizzes) -> None:
    headers = _signup(client, "c@example.com")
    for section in ("listening", "listening", "reading", "tones"):
        _set(client, headers, 1, 10, section)
    item = _get(client, headers)["by_key"]["explorer"]
    assert (item["value"], item["tier"]) == (3, 1)


def test_a_tier_is_never_lost_and_history_counts(client) -> None:
    headers = _signup(client, "d@example.com")
    uid = client.get("/v1/auth/me", headers=headers).json()["id"]
    with SessionLocal() as db:
        today = utcnow().date()
        db.add_all([UserDailyActivity(user_id=uid, day=today - timedelta(days=i), xp=10, actions=1) for i in range(30)])
        db.add_all(
            [
                ExerciseResult(user_id=uid, version="3.0", level=1, section="tones", part_key="all", score=5, total=5)
                for _ in range(25)
            ]
        )
        db.flush()
        ps.recompute(db, ps.get_progress(db, uid))
        db.commit()
    body = _get(client, headers)
    assert body["by_key"]["streak"]["tier"] == 2 and body["by_key"]["tones"]["tier"] == 2
    # Only the highest new tier of each seal is announced.
    assert {"key": "tones", "tier": 2} in body["fresh"] and {"key": "tones", "tier": 1} not in body["fresh"]
    with SessionLocal() as db:
        db.query(ExerciseResult).delete()
        db.commit()
    item = _get(client, headers)["by_key"]["tones"]
    assert (item["value"], item["tier"]) == (0, 2)


def test_achievements_are_exported_and_deleted_with_the_account(client, seed_quizzes) -> None:
    headers = _signup(client, "e@example.com")
    _set(client, headers, 10, 10)
    _get(client, headers)
    export = client.get("/v1/account/export", headers=headers).json()
    assert [row["key"] for row in export["user_achievements"]] == ["perfect"]
    res = client.request("DELETE", "/v1/account", json={"password": "password123"}, headers=headers)
    assert res.status_code == 204


# --- settings and welcome steps -------------------------------------------------------------


def test_level_and_goal_are_saved(client) -> None:
    headers = _signup(client, "f@example.com")
    settings = client.get("/v1/account/settings", headers=headers).json()
    assert (settings["hsk_level"], settings["daily_goal"], settings["onboarding"]) == (None, 100, True)
    settings = client.put(
        "/v1/account/settings", json={"hsk_level": 3, "daily_goal": 200, "onboarding": False}, headers=headers
    ).json()
    assert (settings["hsk_level"], settings["daily_goal"], settings["onboarding"]) == (3, 200, False)
    assert client.get("/v1/progress/me", headers=headers).json()["daily_goal"] == 200
    for bad in ({"hsk_level": 9}, {"daily_goal": 7}, {"onboarding": True}):
        assert client.put("/v1/account/settings", json=bad, headers=headers).status_code == 422


def test_welcome_steps_are_not_for_accounts_that_already_practised(client, seed_quizzes) -> None:
    headers = _signup(client, "g@example.com")
    _set(client, headers, 1, 10)
    assert client.get("/v1/account/settings", headers=headers).json()["onboarding"] is False
