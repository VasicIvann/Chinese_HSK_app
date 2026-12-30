"""Weak points, read from the answers already kept."""

from __future__ import annotations

from app.db.session import SessionLocal
from app.models import Entry
from app.services import grammar_service
from app.services.weak_service import score


def _signup(client, email: str = "w@example.com") -> dict[str, str]:
    token = client.post("/v1/auth/register", json={"email": email, "password": "password123"}).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _ids() -> list[int]:
    with SessionLocal() as db:
        return [e.id for e in db.query(Entry).order_by(Entry.id)]


def _rate(client, headers, entry_id: int, *ratings: str) -> None:
    for rating in ratings:
        assert client.post("/v1/srs/rate", headers=headers, json={"entry_id": entry_id, "rating": rating}).status_code == 200


def _word(client, headers, entry_id: int, mode: str, *corrects: bool) -> None:
    for correct in corrects:
        res = client.post("/v1/exercises/word", headers=headers, json={"entry_id": entry_id, "mode": mode, "correct": correct})
        assert res.status_code == 200


def _weak(client, headers) -> dict:
    res = client.get("/v1/weak", headers=headers)
    assert res.status_code == 200, res.text
    return res.json()


def test_score() -> None:
    assert score([1], 1) == 1 and score([1], 2) == 0  # one miss is enough for a tone, not for a meaning
    assert score([1, 1, 0], 2) > 0  # one right answer is not the end of it
    assert score([1, 1, 0, 0], 2) == 0  # two are
    assert score([0, 1], 1) > score([1, 0], 1)  # the latest counts most
    assert score([1, 1, 0, 0.5], 2) > 0


def test_words_enter_and_leave(client, seed_quizzes) -> None:
    headers = _signup(client)
    one, two = _ids()[:2]
    assert _weak(client, headers) == {
        "counts": {"vocab": 0, "tones": 0, "speaking": 0, "handwriting": 0}, "words": [], "papers": [], "grammar": [],
    }
    _rate(client, headers, one, "again")
    assert _weak(client, headers)["words"] == []
    _rate(client, headers, one, "again")
    _word(client, headers, two, "tones", False)
    _word(client, headers, two, "read", False)
    body = _weak(client, headers)
    assert body["counts"] == {"vocab": 1, "tones": 1, "speaking": 1, "handwriting": 0}
    assert [(w["id"], set(w["skills"])) for w in body["words"]] == [(two, {"tones", "speaking"}), (one, {"vocab"})]
    assert body["words"][1]["hanzi"] and body["words"][1]["translation"]
    _rate(client, headers, one, "good", "easy")
    _word(client, headers, two, "tones", True, True)
    assert [(w["id"], set(w["skills"])) for w in _weak(client, headers)["words"]] == [(two, {"speaking"})]
    # Another learner has none of it.
    assert _weak(client, _signup(client, "z@example.com"))["words"] == []


def test_low_papers_and_grammar_points(client, seed_quizzes) -> None:
    headers = _signup(client)
    point = grammar_service.all_points()[0]

    def save(section: str, part: str, right: int, total: int) -> None:
        answers = [{"id": f"q{i}", "correct": i < right} for i in range(total)]
        assert client.post("/v1/exercises/results", headers=headers, json={"section": section, "level": 1, "part": part, "answers": answers}).status_code == 201

    save("listening", "L1", 4, 10)
    save("reading", "R1", 9, 10)
    save("writing", "W1", 1, 3)  # too few answers to tell
    save("grammar", point["id"], 1, 3)
    body = _weak(client, headers)
    assert body["papers"] == [{"section": "listening", "level": 1, "rate": 0.4}]
    assert [(g["id"], bool(g["title"])) for g in body["grammar"]] == [(point["id"], True)]
    save("grammar", point["id"], 3, 3)
    assert _weak(client, headers)["grammar"] == []


def test_signed_in_only(client) -> None:
    assert client.get("/v1/weak").status_code in (401, 403)
