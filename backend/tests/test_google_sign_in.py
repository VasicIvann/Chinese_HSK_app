"""Sign in with Google."""

from __future__ import annotations

import pytest

from app.core.config import get_settings
from app.services import google_auth_service

CLIENT_ID = "123-test.apps.googleusercontent.com"


@pytest.fixture
def google(monkeypatch):
    monkeypatch.setattr(get_settings(), "GOOGLE_CLIENT_ID", CLIENT_ID)
    tokens: dict[str, dict] = {}

    def fake(credential):
        if credential not in tokens:
            import urllib.error

            raise urllib.error.HTTPError("u", 400, "bad", {}, None)
        return tokens[credential]

    monkeypatch.setattr(google_auth_service, "_tokeninfo", fake)

    def issue(name, email, sub="g-1", **extra):
        tokens[name] = {"aud": CLIENT_ID, "iss": "https://accounts.google.com", "sub": sub, "email": email, "email_verified": "true", **extra}
        return name

    return issue


def _google(client, credential, **headers):
    return client.post("/v1/auth/google", json={"credential": credential, "locale": "en"}, headers=headers)


def test_creates_a_confirmed_account_without_password(client, google) -> None:
    response = _google(client, google("credential-new-user", "New.User@Gmail.com"))
    assert response.status_code == 200
    user = response.json()["user"]
    assert user["email"] == "new.user@gmail.com"
    assert user["email_verified"] is True and user["has_password"] is False
    # No password: the e-mail + password form cannot open it.
    assert client.post("/v1/auth/login", json={"email": "new.user@gmail.com", "password": "anything"}).status_code == 401
    # Signing in again gives the same account.
    again = _google(client, google("credential-again", "new.user@gmail.com"))
    assert again.json()["user"]["id"] == user["id"]


def test_links_an_existing_password_account(client, google) -> None:
    created = client.post("/v1/auth/register", json={"email": "both@example.com", "password": "password123"}).json()
    response = _google(client, google("credential-link", "both@example.com", sub="g-2"))
    assert response.status_code == 200
    user = response.json()["user"]
    assert user["id"] == created["user"]["id"] and user["has_password"] is True and user["email_verified"] is True
    assert client.post("/v1/auth/login", json={"email": "both@example.com", "password": "password123"}).status_code == 200


@pytest.mark.parametrize(
    "extra",
    [{"aud": "someone-else.apps.googleusercontent.com"}, {"iss": "https://evil.example"}, {"email_verified": "false"}],
)
def test_refuses_tokens_not_meant_for_us(client, google, extra) -> None:
    assert _google(client, google("credential-bad", "x@example.com", **extra)).status_code == 401


def test_refuses_unknown_tokens_and_is_off_without_client_id(client, google, monkeypatch) -> None:
    assert _google(client, "forged-credential-value").status_code == 401
    monkeypatch.setattr(get_settings(), "GOOGLE_CLIENT_ID", "")
    response = _google(client, google("credential-off", "x@example.com"), **{"X-Language": "fr"})
    assert response.status_code == 401 and "Google" in response.json()["detail"]


def test_google_account_deletion_confirms_with_the_email(client, google) -> None:
    token = _google(client, google("credential-del", "gone@example.com", sub="g-9")).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    assert client.request("DELETE", "/v1/account", json={"email": "wrong@example.com"}, headers=headers).status_code == 403
    assert client.request("DELETE", "/v1/account", json={"email": "Gone@example.com"}, headers=headers).status_code == 204
