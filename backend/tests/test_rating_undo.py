"""Correcting the rating of the previous card (mis-click) leaves no trace of the wrong one."""

from __future__ import annotations

from fastapi.testclient import TestClient
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models import ReviewLog, UserVocabMastery


def _register(client: TestClient, email: str) -> str:
    res = client.post("/v1/auth/register", json={"email": email, "password": "supersecret"})
    assert res.status_code == 201
    return res.json()["access_token"]


def _auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _word(client: TestClient, token: str, quiz: str) -> int:
    return client.get(f"/v1/quizzes/{quiz}/entries", headers=_auth(token)).json()[0]["id"]


def _rate(client: TestClient, token: str, entry_id: int, rating: str, **extra):
    return client.post(
        "/v1/srs/rate", headers=_auth(token), json={"entry_id": entry_id, "rating": rating, **extra}
    )


def _state(entry_id: int) -> tuple:
    with SessionLocal() as s:
        row = s.execute(select(UserVocabMastery).where(UserVocabMastery.entry_id == entry_id)).scalars().first()
        if row is None:
            return None
        return (row.review_count, row.status, round(row.confidence_score, 4), row.fsrs_state,
                row.fsrs_stability, row.fsrs_difficulty, row.fsrs_due_at, row.fsrs_last_rating)


def _logs() -> list[tuple[int, int, bool]]:
    with SessionLocal() as s:
        return [(l.entry_id, l.rating, l.was_new) for l in s.execute(select(ReviewLog).order_by(ReviewLog.id)).scalars()]


def test_replacing_the_last_rating_gives_the_same_result_as_rating_right(client: TestClient, seed_quizzes) -> None:
    token = _register(client, "undo@example.com")
    first, second = (_word(client, token, "HSK1"), _word(client, token, "HSK2"))

    # Reference: the word rated "good" then "easy" straight away.
    assert _rate(client, token, first, "good").status_code == 200
    assert _rate(client, token, first, "easy").status_code == 200
    expected = _state(first)

    # Same word history on another one, with a mis-click "hard" corrected to "easy".
    assert _rate(client, token, second, "good").status_code == 200
    assert _rate(client, token, second, "hard").status_code == 200
    res = _rate(client, token, second, "easy", replaces_last=True)
    assert res.status_code == 200 and res.json()["rating"] == "easy"
    got = _state(second)
    # Same scheduling (dates differ by the few ms between calls).
    assert got[:6] == expected[:6] and got[7] == expected[7]
    assert _logs() == [(first, 3, True), (first, 4, False), (second, 3, True), (second, 4, False)]


def test_correcting_a_new_word_keeps_it_new(client: TestClient, seed_quizzes) -> None:
    token = _register(client, "undo-new@example.com")
    entry_id = client.get("/v1/quizzes/HSK1/entries", headers=_auth(token)).json()[0]["id"]
    _rate(client, token, entry_id, "again")
    assert _rate(client, token, entry_id, "good", replaces_last=True).status_code == 200
    assert _logs() == [(entry_id, 3, True)]
    assert _state(entry_id)[0] == 1
    # And it can be corrected again.
    assert _rate(client, token, entry_id, "easy", replaces_last=True).status_code == 200
    assert _logs() == [(entry_id, 4, True)]


def test_only_the_last_rating_of_the_user_can_be_replaced(client: TestClient, seed_quizzes) -> None:
    token = _register(client, "undo-guard@example.com")
    other = _register(client, "undo-other@example.com")
    first, second = (_word(client, token, "HSK1"), _word(client, token, "HSK2"))

    assert _rate(client, token, first, "good", replaces_last=True).status_code == 409  # nothing to replace
    _rate(client, token, first, "good")
    _rate(client, token, second, "good")
    assert _rate(client, token, first, "easy", replaces_last=True).status_code == 409  # not the last one
    assert _rate(client, other, second, "easy", replaces_last=True).status_code == 409  # someone else's
    assert len(_logs()) == 2
