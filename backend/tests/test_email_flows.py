"""E-mail verification and password reset."""

from __future__ import annotations

import re
from urllib.parse import unquote

import pytest

from app.core.config import get_settings
from app.services import email_service


@pytest.fixture(autouse=True)
def empty_outbox():
    email_service.outbox.clear()
    yield
    email_service.outbox.clear()


def _token_in(email) -> str:
    match = re.search(r"token=([^\s\"<]+)", email.text)
    assert match, email.text
    return unquote(match.group(1))


def _register(client, email="mail@example.com", locale="en"):
    response = client.post("/v1/auth/register", json={"email": email, "password": "password123", "locale": locale})
    assert response.status_code == 201
    return response.json()


def test_registration_sends_a_confirmation_link_in_the_account_language(client) -> None:
    body = _register(client, locale="fr")
    assert body["user"]["email_verified"] is False
    (sent,) = email_service.outbox
    assert sent.to == "mail@example.com" and sent.subject == "Confirme ton adresse e-mail"
    assert "https://www.hsktrainer.com/verify-email?token=" in sent.text and "/verify-email?token=" in sent.html


def test_link_confirms_the_address(client) -> None:
    body = _register(client)
    token = _token_in(email_service.outbox[0])
    response = client.post("/v1/auth/verify-email", json={"token": token})
    assert response.status_code == 200 and response.json()["email_verified"] is True
    me = client.get("/v1/auth/me", headers={"Authorization": f"Bearer {body['access_token']}"}).json()
    assert me["email_verified"] is True
    # Opening the link again is harmless.
    assert client.post("/v1/auth/verify-email", json={"token": token}).status_code == 200


def test_links_are_not_sessions_and_sessions_are_not_links(client) -> None:
    body = _register(client)
    token = _token_in(email_service.outbox[0])
    assert client.get("/v1/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401
    assert client.post("/v1/auth/verify-email", json={"token": body["access_token"]}).status_code == 400
    assert client.post("/v1/auth/reset-password", json={"token": token, "password": "newpass123"}).status_code == 400


def test_resend_only_for_unconfirmed_addresses(client) -> None:
    body = _register(client)
    headers = {"Authorization": f"Bearer {body['access_token']}"}
    assert client.post("/v1/auth/resend-verification", headers=headers).status_code == 204
    assert len(email_service.outbox) == 2
    client.post("/v1/auth/verify-email", json={"token": _token_in(email_service.outbox[0])})
    client.post("/v1/auth/resend-verification", headers=headers)
    assert len(email_service.outbox) == 2


def test_forgot_password_does_not_reveal_accounts(client) -> None:
    _register(client)
    email_service.outbox.clear()
    known = client.post("/v1/auth/forgot-password", json={"email": "MAIL@example.com"})
    unknown = client.post("/v1/auth/forgot-password", json={"email": "ghost@example.com"})
    assert known.status_code == unknown.status_code == 202 and known.json() == unknown.json()
    (sent,) = email_service.outbox
    assert sent.to == "mail@example.com" and "/reset-password?token=" in sent.text


def test_reset_password_works_once_and_signs_in(client) -> None:
    _register(client)
    client.post("/v1/auth/forgot-password", json={"email": "mail@example.com"})
    token = _token_in(email_service.outbox[-1])
    response = client.post("/v1/auth/reset-password", json={"token": token, "password": "brand-new-1"})
    assert response.status_code == 200
    assert response.json()["access_token"] and response.json()["user"]["email_verified"] is True
    login = {"email": "mail@example.com"}
    assert client.post("/v1/auth/login", json={**login, "password": "password123"}).status_code == 401
    assert client.post("/v1/auth/login", json={**login, "password": "brand-new-1"}).status_code == 200
    # Second use of the same link: refused (the password hash changed).
    again = client.post("/v1/auth/reset-password", json={"token": token, "password": "other-pass-2"}, headers={"X-Language": "fr"})
    assert again.status_code == 400 and "lien" in again.json()["detail"]


def test_claude_features_need_a_confirmed_address(client, monkeypatch, seed_quizzes) -> None:
    from app.api import deps

    monkeypatch.setattr(get_settings(), "REQUIRE_VERIFIED_EMAIL", True)
    assert deps.verification_required() is False  # no e-mail service configured: nothing required
    monkeypatch.setattr(deps, "verification_required", lambda: True)
    body = _register(client)
    headers = {"Authorization": f"Bearer {body['access_token']}", "X-Language": "en"}
    blocked = client.post("/v1/expression/subjects/generate", json={"level": 1}, headers=headers)
    assert blocked.status_code == 403 and "Confirm your e-mail" in blocked.json()["detail"]
    client.post("/v1/auth/verify-email", json={"token": _token_in(email_service.outbox[0])})
    assert client.post("/v1/expression/subjects/generate", json={"level": 1}, headers=headers).status_code != 403


def test_sending_without_a_key_only_logs(monkeypatch) -> None:
    monkeypatch.setattr(get_settings(), "RESEND_API_KEY", "")
    email = email_service.Email("a@example.com", "s", "t", "<p>t</p>")
    assert email_service.send(email) is True and email_service.outbox[-1] is email
