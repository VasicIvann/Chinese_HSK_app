"""GDPR: data export and account deletion."""

from __future__ import annotations

from sqlalchemy import func, select

from app.db.session import SessionLocal
from app.models import User
from app.services.account_data_service import user_tables


def _signup(client, email: str) -> dict[str, str]:
    token = client.post("/v1/auth/register", json={"email": email, "password": "password123"}).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_export_contains_the_account_without_the_password(client, seed_quizzes) -> None:
    headers = _signup(client, "export@example.com")
    client.put("/v1/account/settings", json={"language": "en"}, headers=headers)
    response = client.get("/v1/account/export", headers=headers)
    assert response.status_code == 200
    assert "attachment" in response.headers["content-disposition"]
    data = response.json()
    assert data["account"]["email"] == "export@example.com"
    assert "password_hash" not in data["account"]
    assert any(row["key"] == "language" for row in data["user_settings"])
    assert {t.name for t in user_tables()} <= set(data)  # every user table, even empty


def test_export_needs_a_session(client) -> None:
    assert client.get("/v1/account/export").status_code == 401


def test_delete_needs_the_right_password(client, seed_quizzes) -> None:
    headers = _signup(client, "keep@example.com")
    response = client.request("DELETE", "/v1/account", json={"password": "nope"}, headers={**headers, "X-Language": "fr"})
    assert response.status_code == 403 and response.json()["detail"] == "Mot de passe incorrect."
    assert client.get("/v1/auth/me", headers=headers).status_code == 200


def test_delete_removes_the_account_and_all_its_rows(client, seed_quizzes) -> None:
    headers = _signup(client, "bye@example.com")
    other = _signup(client, "stay@example.com")
    for h in (headers, other):
        client.put("/v1/account/settings", json={"language": "en"}, headers=h)
    with SessionLocal() as db:
        user_id = db.scalar(select(User.id).where(User.email == "bye@example.com"))
    assert client.request("DELETE", "/v1/account", json={"password": "password123"}, headers=headers).status_code == 204
    assert client.get("/v1/auth/me", headers=headers).status_code == 401
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(User).where(User.email == "bye@example.com")) == 0
        for table in user_tables():
            assert db.scalar(select(func.count()).select_from(table).where(table.c.user_id == user_id)) == 0
    # The other account is untouched, and the e-mail can be used again.
    assert client.get("/v1/auth/me", headers=other).status_code == 200
    assert client.post("/v1/auth/register", json={"email": "bye@example.com", "password": "password123"}).status_code == 201
