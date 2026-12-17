"""Add a word to spaced repetition by hanzi (from a missed exercise question)."""

from __future__ import annotations

from fastapi.testclient import TestClient
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models import Entry, UserVocabMastery


def _auth(client: TestClient, email: str = "adder@example.com") -> dict[str, str]:
    res = client.post("/v1/auth/register", json={"email": email, "password": "supersecret"})
    assert res.status_code == 201
    return {"Authorization": f"Bearer {res.json()['access_token']}", "X-Language": "en"}


def test_add_word_by_hanzi_schedules_it_for_review(client: TestClient, seed_quizzes) -> None:
    headers = _auth(client)
    res = client.post("/v1/srs/add-by-hanzi", json={"hanzi": "爱"}, headers=headers)
    assert res.status_code == 200
    body = res.json()
    assert body["hanzi"] == "爱" and body["translation"] == "to love"
    assert body["rating"] == "again" and body["next_review_at"]

    with SessionLocal() as session:
        entry = session.execute(select(Entry).where(Entry.hanzi == "爱")).scalar_one()
        mastery = session.execute(
            select(UserVocabMastery).where(UserVocabMastery.entry_id == entry.id)
        ).scalar_one()
        assert mastery.fsrs_due_at is not None
        assert mastery.status == "faux"  # same state as a wrong quiz answer

    # Adding it again is fine (still scheduled, no duplicate row).
    assert client.post("/v1/srs/add-by-hanzi", json={"hanzi": "爱"}, headers=headers).status_code == 200
    with SessionLocal() as session:
        rows = session.execute(select(UserVocabMastery)).scalars().all()
        assert len(rows) == 1


def test_add_unknown_word_and_no_token(client: TestClient, seed_quizzes) -> None:
    headers = _auth(client, "nobody-add@example.com")
    assert client.post("/v1/srs/add-by-hanzi", json={"hanzi": "龘"}, headers=headers).status_code == 404
    assert client.post("/v1/srs/add-by-hanzi", json={"hanzi": "爱"}).status_code == 401
    assert client.post("/v1/srs/add-by-hanzi", json={"hanzi": ""}, headers=headers).status_code == 422
