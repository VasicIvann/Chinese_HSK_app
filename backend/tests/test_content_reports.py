"""Report an error on an exercise question: create, rate limit, admin list/resolve."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient


def _auth(client: TestClient, email: str) -> dict[str, str]:
    res = client.post("/v1/auth/register", json={"email": email, "password": "supersecret"})
    assert res.status_code == 201
    return {"Authorization": f"Bearer {res.json()['access_token']}", "X-Language": "en"}


@pytest.fixture()
def admin_env(monkeypatch):
    from app.core import config

    monkeypatch.setenv("ADMIN_EMAILS", "admin@example.com")
    config.get_settings.cache_clear()
    yield
    config.get_settings.cache_clear()


BODY = {"item_id": "2-pic_choice-001", "section": "listening", "reason": "wrong_answer", "comment": "B is right."}


def test_report_an_error(client: TestClient) -> None:
    headers = _auth(client, "reporter@example.com")
    res = client.post("/v1/reports", json=BODY, headers=headers)
    assert res.status_code == 201
    item = res.json()
    assert item["item_id"] == BODY["item_id"] and item["reason"] == "wrong_answer"
    assert item["resolved"] is False and item["comment"] == "B is right."

    # The comment is optional; a blank one is stored as none.
    res = client.post("/v1/reports", json={**BODY, "reason": "typo", "comment": "  "}, headers=headers)
    assert res.status_code == 201 and res.json()["comment"] is None


def test_report_validation_and_auth(client: TestClient) -> None:
    headers = _auth(client, "validator@example.com")
    assert client.post("/v1/reports", json=BODY).status_code == 401
    assert client.post("/v1/reports", json={**BODY, "reason": "nope"}, headers=headers).status_code == 422
    assert client.post("/v1/reports", json={**BODY, "comment": "x" * 1001}, headers=headers).status_code == 422
    assert client.post("/v1/reports", json={**BODY, "item_id": ""}, headers=headers).status_code == 422


def test_report_rate_limit_is_20_per_day(client: TestClient) -> None:
    headers = _auth(client, "chatty@example.com")
    for _ in range(20):
        assert client.post("/v1/reports", json=BODY, headers=headers).status_code == 201
    res = client.post("/v1/reports", json=BODY, headers=headers)
    assert res.status_code == 429
    assert "20" in res.json()["detail"]
    # Another user is not affected.
    other = _auth(client, "quiet@example.com")
    assert client.post("/v1/reports", json=BODY, headers=other).status_code == 201


def test_admin_lists_and_resolves_reports(client: TestClient, admin_env) -> None:
    user = _auth(client, "learner@example.com")
    admin = _auth(client, "admin@example.com")
    report_id = client.post("/v1/reports", json=BODY, headers=user).json()["id"]
    client.post("/v1/reports", json={**BODY, "item_id": "2-read_mcq-003", "section": "reading"}, headers=user)

    # Learners cannot read or resolve reports.
    assert client.get("/v1/admin/reports", headers=user).status_code == 403
    assert client.patch(f"/v1/admin/reports/{report_id}", json={"resolved": True}, headers=user).status_code == 403
    assert client.get("/v1/admin/reports").status_code == 401

    listed = client.get("/v1/admin/reports", headers=admin)
    assert listed.status_code == 200
    assert [r["item_id"] for r in listed.json()] == ["2-read_mcq-003", "2-pic_choice-001"]  # newest first

    res = client.patch(f"/v1/admin/reports/{report_id}", json={"resolved": True}, headers=admin)
    assert res.status_code == 200 and res.json()["resolved"] is True
    open_reports = client.get("/v1/admin/reports?resolved=false", headers=admin).json()
    assert [r["item_id"] for r in open_reports] == ["2-read_mcq-003"]
    # Reopening works, unknown ids 404.
    assert client.patch(f"/v1/admin/reports/{report_id}", json={"resolved": False}, headers=admin).json()["resolved"] is False
    assert client.patch("/v1/admin/reports/999999", json={"resolved": True}, headers=admin).status_code == 404
