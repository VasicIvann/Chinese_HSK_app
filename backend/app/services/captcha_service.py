"""Cloudflare Turnstile: the anti-bot check on sign-up, sign-in and forgotten password.

Off while CAPTCHA_ENABLED is False (see app/core/config.py). Without TURNSTILE_SECRET_KEY
(local development, tests) the check is skipped too. If Cloudflare
cannot be reached, the request is let through (logged): an outage at Cloudflare must not lock
everyone out, and the per-IP limits still apply.
"""

from __future__ import annotations

import json
import logging
import urllib.error
import urllib.parse
import urllib.request

from fastapi import HTTPException, status

from app.core.config import get_settings
from app.core.language import tr

log = logging.getLogger(__name__)

VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"


def _siteverify(secret: str, token: str, ip: str) -> dict:
    data = urllib.parse.urlencode({"secret": secret, "response": token, "remoteip": ip}).encode()
    request = urllib.request.Request(VERIFY_URL, data=data, method="POST")
    with urllib.request.urlopen(request, timeout=8) as response:  # noqa: S310 (fixed https URL)
        return json.loads(response.read())


def require_human(token: str | None, ip: str) -> None:
    """Raises 400 when the Turnstile token is missing or refused."""
    settings = get_settings()
    secret = settings.TURNSTILE_SECRET_KEY
    if not settings.CAPTCHA_ENABLED or not secret:
        return
    refused = HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=tr(
            "The anti-bot check failed. Please try again.",
            "La vérification anti-robot a échoué. Réessaie.",
        ),
    )
    if not token:
        raise refused
    try:
        result = _siteverify(secret, token, ip)
    except (urllib.error.URLError, TimeoutError, ValueError) as exc:
        log.error("Turnstile unreachable, request let through: %s", exc)
        return
    if not result.get("success"):
        log.info("Turnstile refused a token: %s", result.get("error-codes"))
        raise refused


__all__ = ["require_human"]
