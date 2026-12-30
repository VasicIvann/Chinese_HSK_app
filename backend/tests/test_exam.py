"""The exam goal: words a day, ahead or behind."""

from __future__ import annotations

import json
from datetime import timedelta

import pytest

from app.core.utc import utcnow
from app.db.session import SessionLocal
from app.models import Entry, Quiz, QuizEntry, User, UserSetting, UserVocabMastery


@pytest.fixture(autouse=True)
def _words(seed_quizzes) -> None:
    """60 words at levels 1 and 2."""
    with SessionLocal() as db:
        for level in (1, 2):
            quiz = db.query(Quiz).filter_by(version="3.0", level=level).one()
            entries = [Entry(quiz_id=quiz.id, hanzi=f"字{level}{i}", pinyin="zì", translation="mot") for i in range(60)]
            db.add_all(entries)
            db.flush()
            db.add_all([QuizEntry(quiz_id=quiz.id, entry_id=e.id) for e in entries])
        db.commit()


def _signup(client) -> dict[str, str]:
    token = client.post("/v1/auth/register", json={"email": "e@example.com", "password": "password123"}).json()["access_token"]
    return {"Authorization": f"Bearer {token}", "X-Timezone": "UTC"}


def _day(n: int) -> str:
    return (utcnow().date() + timedelta(days=n)).isoformat()


def _choose(client, headers, days: int, level: int = 1, scope: str = "level"):
    return client.put("/v1/account/exam", headers=headers, json={"level": level, "date": _day(days), "scope": scope})


def _meet(count: int, days_ago: int, skip: int = 0, level: int = 1) -> None:
    """Words of the level met for the first time that day."""
    with SessionLocal() as db:
        user = db.query(User).one()
        ids = [r.entry_id for r in db.query(QuizEntry).join(Quiz, Quiz.id == QuizEntry.quiz_id)
               .filter(Quiz.version == "3.0", Quiz.level == level).order_by(QuizEntry.entry_id)]
        when = utcnow() - timedelta(days=days_ago)
        for entry_id in ids[skip : skip + count]:
            db.add(UserVocabMastery(user_id=user.id, entry_id=entry_id, status="juste", confidence_score=0.75, created_at=when, last_seen_at=when, fsrs_due_at=when))
        db.commit()


def _started(days_ago: int) -> None:
    with SessionLocal() as db:
        row = db.query(UserSetting).filter_by(key="exam").one()
        row.value = json.dumps({**json.loads(row.value), "start": _day(-days_ago)})
        db.commit()


def test_nothing_until_an_exam_is_chosen(client) -> None:
    headers = _signup(client)
    assert client.get("/v1/account/exam", headers=headers).json() is None
    assert client.get("/v1/account/exam").status_code in (401, 403)


def test_words_a_day_and_the_last_week_for_reviews(client) -> None:
    headers = _signup(client)
    body = _choose(client, headers, 37).json()
    total = body["total"]
    assert (body["phase"], body["days_left"], body["target"]) == ("learn", 37, _day(30))
    assert body["per_day"] == body["left_today"] == -(-total // 31)
    assert (body["ahead"], body["seen"], len(body["series"])) == (0, 0, 1)
    # Two words met today: they come off what is left, the number of the day does not move.
    _meet(2, 0)
    after = client.get("/v1/account/exam", headers=headers).json()
    assert after["per_day"] == body["per_day"]
    assert after["left_today"] == max(0, body["per_day"] - 2)
    assert (after["new_today"], after["due"]) == (2, 2)


def test_ahead_and_behind(client) -> None:
    headers = _signup(client)
    total = _choose(client, headers, 17).json()["total"]
    _started(10)  # 21 days for the words, 10 of them gone
    behind = client.get("/v1/account/exam", headers=headers).json()
    assert behind["ahead"] == -round(total * 10 / 21) and behind["ahead_days"] in (-9, -10)
    _meet(total, 1)
    done = client.get("/v1/account/exam", headers=headers).json()
    assert (done["phase"], done["left_today"]) == ("review", 0)
    assert done["ahead"] > 0 and done["series"][-1]["seen"] == total and len(done["series"]) == 11


def test_scope_date_and_removal(client) -> None:
    headers = _signup(client)
    one = _choose(client, headers, 30, level=2).json()
    both = _choose(client, headers, 30, level=2, scope="all").json()
    assert len(one["quizzes"]) == 1 and len(both["quizzes"]) == 2 and both["total"] > one["total"]
    _started(5)
    assert _choose(client, headers, 40, level=2, scope="all").json()["start"] == _day(-5)  # moved: goes on
    assert _choose(client, headers, 40, level=1).json()["start"] == _day(0)
    assert _choose(client, headers, 0).status_code == 422
    assert _choose(client, headers, 900).status_code == 422
    assert client.put("/v1/account/exam", headers=headers, json={"level": 9, "date": _day(5)}).status_code == 422
    assert client.delete("/v1/account/exam", headers=headers).status_code == 204
    assert client.get("/v1/account/exam", headers=headers).json() is None


def test_once_the_day_has_come(client) -> None:
    headers = _signup(client)
    _choose(client, headers, 3)
    for shift, phase in ((0, "day"), (-1, "passed")):
        with SessionLocal() as db:
            row = db.query(UserSetting).filter_by(key="exam").one()
            row.value = json.dumps({**json.loads(row.value), "date": _day(shift), "start": _day(-20)})
            db.commit()
        body = client.get("/v1/account/exam", headers=headers).json()
        assert (body["phase"], body["left_today"]) == (phase, 0)
