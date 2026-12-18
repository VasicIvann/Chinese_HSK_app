"""Error reports to Sentry (API side). Off without SENTRY_DSN.

Privacy (see /privacy): no personal data is sent — no IP address, no e-mail, no request body,
no cookies or Authorization header; only the account's numeric id to group errors. No
performance tracing (keeps the free quota for errors).
"""

from __future__ import annotations

from typing import Any

from app.core.config import get_settings

# Request headers never sent, even in error context.
_DROPPED_HEADERS = {"authorization", "cookie", "x-forwarded-for", "true-client-ip", "cf-connecting-ip"}


def _scrub(event: dict[str, Any], _hint: dict[str, Any]) -> dict[str, Any] | None:
    request = event.get("request") or {}
    if isinstance(request.get("url"), str):
        request["url"] = request["url"].split("?", 1)[0]
    request.pop("query_string", None)
    request.pop("data", None)
    request.pop("cookies", None)
    headers = request.get("headers")
    if isinstance(headers, dict):
        request["headers"] = {k: v for k, v in headers.items() if k.lower() not in _DROPPED_HEADERS}
    user = event.get("user")
    if isinstance(user, dict):
        event["user"] = {"id": user["id"]} if "id" in user else {}
    return event


def init_monitoring() -> bool:
    settings = get_settings()
    if not settings.SENTRY_DSN:
        return False
    import sentry_sdk

    sentry_sdk.init(
        dsn=settings.SENTRY_DSN,
        environment=settings.SENTRY_ENVIRONMENT,
        traces_sample_rate=0.0,
        # Collect nothing personal: no user info (IP), cookies, headers, bodies, query strings
        # (reset links carry a token), local variables (passwords), SQL values, AI texts.
        data_collection={
            "user_info": False,
            "cookies": {"mode": "off"},
            "http_headers": {"request": {"mode": "off"}},
            "http_bodies": [],
            "url_query_params": {"mode": "off"},
            "stack_frame_variables": False,
            "database_query_data": False,
            "gen_ai": {"inputs": False, "outputs": False},
        },
        before_send=_scrub,
    )
    return True


def tag_user(user_id: int) -> None:
    """Attaches the account id (only) to the errors of this request."""
    if not get_settings().SENTRY_DSN:
        return
    import sentry_sdk

    sentry_sdk.set_user({"id": str(user_id)})


__all__ = ["init_monitoring", "tag_user"]
