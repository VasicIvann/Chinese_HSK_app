"""Cloudflare Turnstile check on sign-up, sign-in and forgotten password."""

from __future__ import annotations

import urllib.error

import pytest

from app.core.config import get_settings
from app.services import captcha_service

BODY = {"email": "bot@example.com", "password": "password123"}


@pytest.fixture
def turnstile(monkeypatch):
    monkeypatch.setattr(get_settings(), "TURNSTILE_SECRET_KEY", "secret")
    monkeypatch.setattr(get_settings(), "CAPTCHA_ENABLED", True)
    calls = []

    def fake(secret, token, ip):
        calls.append((secret, token, ip))
        return {"success": token == "good-token"}

    monkeypatch.setattr(captcha_service, "_siteverify", fake)
    return calls


def test_skipped_without_a_secret(client) -> None:
    assert client.post("/v1/auth/register", json=BODY).status_code == 201


def test_register_needs_a_valid_token(client, turnstile) -> None:
    missing = client.post("/v1/auth/register", json=BODY, headers={"X-Language": "fr"})
    assert missing.status_code == 400 and "anti-robot" in missing.json()["detail"]
    bad = client.post("/v1/auth/register", json={**BODY, "captcha_token": "forged"})
    assert bad.status_code == 400
    ok = client.post("/v1/auth/register", json={**BODY, "captcha_token": "good-token"}, headers={"True-Client-IP": "1.2.3.4"})
    assert ok.status_code == 201
    assert turnstile[-1] == ("secret", "good-token", "1.2.3.4")


def test_login_and_forgot_password_are_checked_too(client, turnstile) -> None:
    client.post("/v1/auth/register", json={**BODY, "captcha_token": "good-token"})
    login = {"email": BODY["email"], "password": BODY["password"]}
    assert client.post("/v1/auth/login", json=login).status_code == 400
    assert client.post("/v1/auth/login", json={**login, "captcha_token": "good-token"}).status_code == 200
    assert client.post("/v1/auth/forgot-password", json={"email": BODY["email"]}).status_code == 400
    assert client.post("/v1/auth/forgot-password", json={"email": BODY["email"], "captcha_token": "good-token"}).status_code == 202


def test_cloudflare_outage_lets_people_in(client, monkeypatch) -> None:
    monkeypatch.setattr(get_settings(), "TURNSTILE_SECRET_KEY", "secret")
    monkeypatch.setattr(get_settings(), "CAPTCHA_ENABLED", True)

    def down(*_):
        raise urllib.error.URLError("down")

    monkeypatch.setattr(captcha_service, "_siteverify", down)
    assert client.post("/v1/auth/register", json={**BODY, "captcha_token": "anything"}).status_code == 201


def test_switched_off_even_with_a_secret(client, monkeypatch) -> None:
    """CAPTCHA_ENABLED=False (current setting): no token needed although Render has the secret."""
    monkeypatch.setattr(get_settings(), "TURNSTILE_SECRET_KEY", "secret")
    monkeypatch.setattr(get_settings(), "CAPTCHA_ENABLED", False)
    assert client.post("/v1/auth/register", json=BODY).status_code == 201
