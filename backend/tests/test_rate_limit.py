"""Per-IP request limits."""

from __future__ import annotations

import pytest

from app.core import rate_limit
from app.core.config import get_settings
from app.core.rate_limit import Limit, RateLimiter


@pytest.fixture
def limits_on(monkeypatch):
    monkeypatch.setattr(get_settings(), "RATE_LIMITS_ENABLED", True)
    rate_limit.limiter.reset()
    yield
    rate_limit.limiter.reset()


def test_sliding_window() -> None:
    limiter = RateLimiter()
    limit = Limit(2, 60)
    assert limiter.hit("b", "1.2.3.4", limit, now=0) == 0
    assert limiter.hit("b", "1.2.3.4", limit, now=10) == 0
    assert limiter.hit("b", "1.2.3.4", limit, now=20) == pytest.approx(40)
    assert limiter.hit("b", "5.6.7.8", limit, now=20) == 0  # other IP, own counter
    assert limiter.hit("b", "1.2.3.4", limit, now=61) == 0  # the first hit left the window


def _register(client, n: int, ip: str):
    return client.post(
        "/v1/auth/register",
        json={"email": f"rl{n}-{ip}@example.com", "password": "password123"},
        headers={"True-Client-IP": ip},
    )


def test_register_is_limited_per_ip(client, limits_on) -> None:
    count = rate_limit.LIMITS["register"].count
    for n in range(count):
        assert _register(client, n, "9.9.9.9").status_code == 201
    blocked = _register(client, count, "9.9.9.9")
    assert blocked.status_code == 429
    assert int(blocked.headers["Retry-After"]) > 0
    # Another IP is not affected.
    assert _register(client, count, "8.8.8.8").status_code == 201


def test_spoofed_forwarded_for_does_not_reset_the_counter(client, limits_on) -> None:
    count = rate_limit.LIMITS["login"].count
    body = {"email": "nobody@example.com", "password": "wrong-password"}
    for n in range(count):
        response = client.post("/v1/auth/login", json=body, headers={"True-Client-IP": "7.7.7.7", "X-Forwarded-For": f"10.0.0.{n}"})
        assert response.status_code == 401
    response = client.post("/v1/auth/login", json=body, headers={"True-Client-IP": "7.7.7.7", "X-Forwarded-For": "10.0.0.250"})
    assert response.status_code == 429


def test_message_follows_the_language(client, limits_on, monkeypatch) -> None:
    monkeypatch.setitem(rate_limit.LIMITS, "login", Limit(1, 60))
    body = {"email": "nobody@example.com", "password": "wrong-password"}
    client.post("/v1/auth/login", json=body)
    fr = client.post("/v1/auth/login", json=body, headers={"X-Language": "fr"}).json()["detail"]
    en = client.post("/v1/auth/login", json=body, headers={"X-Language": "en"}).json()["detail"]
    assert fr.startswith("Trop de requêtes") and en.startswith("Too many requests")


def test_global_limit_spares_health_checks(client, limits_on, monkeypatch) -> None:
    monkeypatch.setitem(rate_limit.LIMITS, "global", Limit(3, 60))
    for _ in range(3):
        client.get("/v1/auth/me")
    assert client.get("/v1/auth/me").status_code == 429
    assert client.get("/healthz").status_code == 200


def test_claude_calls_are_limited_per_ip_across_accounts(client, limits_on, monkeypatch, seed_quizzes) -> None:
    monkeypatch.setitem(rate_limit.LIMITS, "claude", Limit(2, 3600))
    codes = []
    for n in range(3):
        token = _register(client, 100 + n, "6.6.6.6").json()["access_token"]
        response = client.post(
            "/v1/expression/subjects/generate",
            json={"level": 1},
            headers={"Authorization": f"Bearer {token}", "True-Client-IP": "6.6.6.6"},
        )
        codes.append(response.status_code)
    assert codes[-1] == 429 and 429 not in codes[:-1]
