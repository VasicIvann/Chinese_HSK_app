"""Sentry: off without DSN, and nothing personal in the reports."""

from __future__ import annotations

from app.core import monitoring


def test_off_without_dsn(monkeypatch) -> None:
    from app.core.config import get_settings

    monkeypatch.setattr(get_settings(), "SENTRY_DSN", "")
    assert monitoring.init_monitoring() is False


def test_starts_with_a_dsn(monkeypatch) -> None:
    # Catches options the installed SDK does not know (it raises at start-up).
    import sentry_sdk

    from app.core.config import get_settings

    monkeypatch.setattr(get_settings(), "SENTRY_DSN", "https://public@o1.ingest.sentry.io/1")
    try:
        assert monitoring.init_monitoring() is True
    finally:
        sentry_sdk.init(dsn=None)


def test_reports_are_scrubbed() -> None:
    event = {
        "request": {
            "url": "https://api.hsktrainer.com/v1/auth/login?token=secret",
            "query_string": "token=secret",
            "data": {"email": "a@example.com", "password": "secret"},
            "cookies": {"x": "y"},
            "headers": {"Authorization": "Bearer abc", "True-Client-IP": "1.2.3.4", "User-Agent": "UA"},
        },
        "user": {"id": "42", "email": "a@example.com", "ip_address": "1.2.3.4"},
    }
    cleaned = monitoring._scrub(event, {})
    assert "data" not in cleaned["request"] and "cookies" not in cleaned["request"]
    assert cleaned["request"]["headers"] == {"User-Agent": "UA"}
    assert cleaned["user"] == {"id": "42"}
    assert cleaned["request"]["url"] == "https://api.hsktrainer.com/v1/auth/login" and "query_string" not in cleaned["request"]
