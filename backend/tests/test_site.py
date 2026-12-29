"""Visit counters, feedback, and the daily spending limit for Claude."""

from __future__ import annotations

import json
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.exc import OperationalError

from app.core.config import get_settings
from app.core.utc import utcnow
from app.db.session import SessionLocal
from app.models import Feedback, SiteCounter
from app.services import ai_budget, email_service, traffic_service

BROWSER = {"User-Agent": "Mozilla/5.0 (iPhone) Safari/605.1"}


@pytest.fixture(autouse=True)
def _clean(monkeypatch):
    monkeypatch.setenv("ADMIN_EMAILS", "boss@example.com")
    get_settings.cache_clear()
    traffic_service.reset()
    ai_budget.reset()
    email_service.outbox.clear()
    yield
    monkeypatch.undo()
    get_settings.cache_clear()
    traffic_service.reset()
    ai_budget.reset()


def _account(client: TestClient, email: str) -> dict[str, str]:
    res = client.post("/v1/auth/register", json={"email": email, "password": "Test-1234!"})
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def _visit(client: TestClient, headers: dict | None = None, **body):
    return client.post("/v1/visits", content=json.dumps(body), headers={"Content-Type": "text/plain", **(headers or BROWSER)})


@pytest.mark.parametrize(
    ("referrer", "utm", "expected"),
    [
        ("www.linkedin.com", "", "linkedin"),
        ("lnkd.in", "", "linkedin"),
        ("com.linkedin.android", "", "linkedin"),
        ("www.google.fr", "", "google"),
        ("old.reddit.com", "", "reddit"),
        ("notlinkedin.com", "", "notlinkedin.com"),
        ("example.org", "newsletter", "newsletter"),
        ("", "", "direct"),
        ("<script>", "", "direct"),
    ],
)
def test_source_names(referrer: str, utm: str, expected: str) -> None:
    assert traffic_service.source_name(referrer, utm) == expected


def test_visits_are_counted_without_anything_about_the_visitor(client: TestClient) -> None:
    assert _visit(client, path="/", entry=True, referrer="www.linkedin.com", mobile=True, language="fr").status_code == 204
    _visit(client, path="/signup/")
    _visit(client, path="/", signup=True, referrer="www.linkedin.com")
    _visit(client, {"User-Agent": "Googlebot/2.1"}, path="/")
    _visit(client, path="/<b>?token=secret")
    assert client.post("/v1/visits", content="not json").status_code == 422
    with SessionLocal() as db:
        assert db.scalars(select(SiteCounter)).all() == []  # waiting in memory
    traffic_service.flush()
    _visit(client, path="/signup")
    traffic_service.flush()
    with SessionLocal() as db:
        rows = {(r.metric, r.key): r.count for r in db.scalars(select(SiteCounter))}
    assert rows == {
        ("page", "/"): 1, ("page", "/signup"): 2, ("page", "other"): 1, ("source", "linkedin"): 1,
        ("device", "mobile"): 1, ("language", "fr"): 1, ("signup", "linkedin"): 1,
    }
    assert {c.name for c in SiteCounter.__table__.columns} == {"day", "metric", "key", "count"}


def test_counts_survive_a_database_error(client: TestClient, monkeypatch) -> None:
    _visit(client, path="/")
    working = traffic_service.SessionLocal

    def broken():
        raise OperationalError("x", {}, Exception())

    monkeypatch.setattr(traffic_service, "SessionLocal", broken)
    traffic_service.flush()
    monkeypatch.setattr(traffic_service, "SessionLocal", working)
    traffic_service.flush()
    with SessionLocal() as db:
        assert db.scalars(select(SiteCounter.count)).all() == [1]


def test_the_number_of_different_keys_is_limited(client: TestClient, monkeypatch) -> None:
    monkeypatch.setattr(traffic_service, "MAX_KEYS", 3)
    for i in range(10):
        _visit(client, path=f"/p{i}")
    traffic_service.flush()
    with SessionLocal() as db:
        assert len(db.scalars(select(SiteCounter)).all()) == 4  # 3 pages + "other"


def test_traffic_report_is_for_the_admin(client: TestClient, seed_quizzes: None) -> None:
    boss, user = _account(client, "boss@example.com"), _account(client, "u@example.com")
    entry = client.get("/v1/quizzes/HSK1/entries", headers=user).json()[0]["id"]
    client.post("/v1/srs/rate", headers=user, json={"entry_id": entry, "rating": "good"})
    _visit(client, path="/", entry=True, referrer="lnkd.in")
    assert client.get("/v1/admin/traffic").status_code in (401, 403)
    assert client.get("/v1/admin/traffic", headers=user).status_code == 403
    report = client.get("/v1/admin/traffic?days=7", headers=boss).json()
    assert report["visits"] == 1 and report["sources"] == [{"key": "linkedin", "count": 1}]
    assert report["funnel"] == {"signups": 2, "practised": 1, "came_back": 0}
    assert len(report["per_day"]) == 7 and report["per_day"][-1]["signups"] == 2
    assert report["exercises"][0] == {"section": "vocabulary", "sets": 1, "questions": 1, "people": 1}
    assert report["ai"] == {"spent_today": 0, "budget": 0.5}


def test_feedback_with_and_without_an_account(client: TestClient) -> None:
    boss, user = _account(client, "boss@example.com"), _account(client, "u@example.com")
    email_service.outbox.clear()
    body = {"kind": "idea", "message": "  Ajoute le HSK 6 <b>stp</b>  ", "page": "/grammar"}
    assert client.post("/v1/feedback", json=body, headers=user).status_code == 204
    assert client.post("/v1/feedback", json={**body, "email": "me@example.com"}).status_code == 204
    assert client.post("/v1/feedback", json=body, headers={"Authorization": "Bearer expired"}).status_code == 204
    assert client.post("/v1/feedback", json={**body, "message": "    "}).status_code == 422
    assert client.post("/v1/feedback", json={**body, "website": "http://spam"}).status_code == 204  # robot: dropped
    assert client.get("/v1/admin/feedback", headers=user).status_code == 403
    items = client.get("/v1/admin/feedback", headers=boss).json()
    assert len(items) == 3 and items[0]["message"] == "Ajoute le HSK 6 <b>stp</b>"
    assert [m.to for m in email_service.outbox] == ["boss@example.com"] * 3
    assert "<b>stp" not in email_service.outbox[0].html
    done = client.patch(f"/v1/admin/feedback/{items[0]['id']}", json={"resolved": True}, headers=boss)
    assert done.json()["resolved"] is True
    # Deleting the account deletes its message, and only that one.
    assert client.request("DELETE", "/v1/account", headers=user, json={"password": "Test-1234!"}).status_code in (200, 204)
    assert len(client.get("/v1/admin/feedback", headers=boss).json()) == 2


def test_old_anonymous_feedback_is_erased_and_notices_are_limited(client: TestClient) -> None:
    with SessionLocal() as db:
        db.add(Feedback(kind="idea", message="old", created_at=utcnow() - timedelta(days=400)))
        db.commit()
    for i in range(12):
        client.post("/v1/feedback", json={"kind": "idea", "message": f"message {i}"})
    assert len(email_service.outbox) == 10
    with SessionLocal() as db:
        assert "old" not in db.scalars(select(Feedback.message)).all()


def test_daily_budget_pauses_claude_for_everyone_but_the_admin(client: TestClient, monkeypatch) -> None:
    from app.services import llm_service

    boss, user = _account(client, "boss@example.com"), _account(client, "u@example.com")

    class Usage:
        input_tokens, output_tokens = 1_000_000, 300_000  # 1 + 1.5 dollars

    class Client:
        class messages:  # noqa: N801
            @staticmethod
            def create(**_):
                block = type("B", (), {"type": "text", "text": '{"subject": "我的家", "keywords": []}'})
                return type("M", (), {"content": [block], "usage": Usage})

    monkeypatch.setattr(llm_service, "_get_client", lambda: Client)
    monkeypatch.setenv("AI_DAILY_BUDGET_USD", "3")
    get_settings.cache_clear()
    ask = lambda headers: client.post("/v1/expression/subjects/generate", headers=headers, json={"level": 1})  # noqa: E731
    assert ask(user).status_code == 200  # 2.5
    assert ask(user).status_code == 200  # 5.0, over the 3 dollars
    blocked = ask(user)
    assert blocked.status_code == 429 and "demain" in blocked.json()["detail"] or "tomorrow" in blocked.json()["detail"]
    assert ask(boss).status_code == 200
    # A restart starts again from the usage stored in the database.
    ai_budget.reset()
    assert ask(user).status_code == 429
    monkeypatch.setenv("AI_DAILY_BUDGET_USD", "0")
    get_settings.cache_clear()
    assert ask(user).status_code == 200


def test_claude_is_called_without_holding_a_database_connection(client: TestClient, monkeypatch) -> None:
    from app.db.session import engine
    from app.services import llm_service

    user = _account(client, "u@example.com")
    held = []

    def generate(**_):
        held.append(engine.pool.checkedout())
        return {"subject": "我的家", "keywords": []}, llm_service.LLMUsage(input_tokens=1, output_tokens=1)

    monkeypatch.setattr(llm_service, "generate_subject", generate)
    assert client.post("/v1/expression/subjects/generate", headers=user, json={"level": 1}).status_code == 200
    assert held == [0]
