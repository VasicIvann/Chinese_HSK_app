"""Transactional e-mails (address verification, password reset), sent with Resend.

Links carry a signed token with one purpose and a short life:
- "verify_email": 3 days, tied to the address (changing it invalidates the link);
- "reset_password": 1 hour, tied to the current password hash, so it works only once
  (the reset changes the hash) and dies if the password is changed another way.

Without RESEND_API_KEY (local development, tests) nothing is sent: the e-mail is logged.
"""

from __future__ import annotations

import hashlib
import html
import json
import logging
import urllib.error
import urllib.request
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import quote

from jose import JWTError, jwt

from app.core.config import get_settings
from app.models import Feedback, User

log = logging.getLogger(__name__)

VERIFY_TTL = timedelta(days=3)
RESET_TTL = timedelta(hours=1)
RESEND_URL = "https://api.resend.com/emails"


class InvalidLinkError(Exception):
    """The link is malformed, expired, already used or meant for something else."""


# --- signed links -----------------------------------------------------------------------


def _fingerprint(value: str | None) -> str:
    return hashlib.sha256((value or "").encode()).hexdigest()[:16]


def make_token(user: User, purpose: str) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    ttl = VERIFY_TTL if purpose == "verify_email" else RESET_TTL
    claims: dict[str, Any] = {
        "sub": str(user.id),
        "type": purpose,
        "iat": int(now.timestamp()),
        "exp": int((now + ttl).timestamp()),
    }
    if purpose == "verify_email":
        claims["em"] = _fingerprint(user.email)
    else:
        claims["pw"] = _fingerprint(user.password_hash)
    return jwt.encode(claims, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def read_token(token: str, purpose: str) -> int:
    """Returns the user id, or raises InvalidLinkError. Call `check_token_user` next."""
    settings = get_settings()
    try:
        claims = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    except JWTError as exc:
        raise InvalidLinkError from exc
    if claims.get("type") != purpose:
        raise InvalidLinkError
    try:
        return int(claims["sub"])
    except (KeyError, TypeError, ValueError) as exc:
        raise InvalidLinkError from exc


def check_token_user(token: str, purpose: str, user: User | None) -> User:
    if user is None:
        raise InvalidLinkError
    claims = jwt.get_unverified_claims(token)  # signature already checked by read_token
    if purpose == "verify_email" and claims.get("em") != _fingerprint(user.email):
        raise InvalidLinkError
    if purpose == "reset_password" and claims.get("pw") != _fingerprint(user.password_hash):
        raise InvalidLinkError
    return user


# --- messages ---------------------------------------------------------------------------


@dataclass(frozen=True)
class Email:
    to: str
    subject: str
    text: str
    html: str


def _layout(lines: list[str], button: str, url: str, footer: str) -> str:
    paragraphs = "".join(f'<p style="margin:0 0 16px">{html.escape(line)}</p>' for line in lines)
    return (
        '<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;font-size:15px;'
        'line-height:1.6;color:#1c1917;max-width:520px;margin:0 auto;padding:24px">'
        '<p style="margin:0 0 24px;font-weight:600;font-size:17px">'
        '<span style="color:#b42318">学</span> HSK Trainer</p>'
        f"{paragraphs}"
        f'<p style="margin:24px 0"><a href="{html.escape(url)}" style="background:#b42318;color:#ffffff;'
        'text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block;font-weight:600">'
        f"{html.escape(button)}</a></p>"
        f'<p style="margin:0 0 16px;font-size:13px;color:#57534e;word-break:break-all">{html.escape(url)}</p>'
        f'<p style="margin:24px 0 0;font-size:12px;color:#78716c">{html.escape(footer)}</p>'
        "</div>"
    )


def _link(path: str, token: str) -> str:
    return f"{get_settings().FRONTEND_URL.rstrip('/')}{path}?token={quote(token)}"


def verification_email(user: User, language: str) -> Email:
    url = _link("/verify-email", make_token(user, "verify_email"))
    if language == "fr":
        subject = "Confirme ton adresse e-mail"
        lines = [
            "Bienvenue sur HSK Trainer !",
            "Clique sur le bouton ci-dessous pour confirmer ton adresse e-mail. Le lien est valable 3 jours.",
        ]
        button, footer = "Confirmer mon adresse", "Tu n'as pas créé de compte ? Ignore simplement cet e-mail."
    else:
        subject = "Confirm your e-mail address"
        lines = [
            "Welcome to HSK Trainer!",
            "Click the button below to confirm your e-mail address. The link is valid for 3 days.",
        ]
        button, footer = "Confirm my address", "You did not create an account? Just ignore this e-mail."
    text = "\n\n".join([*lines, url, footer])
    return Email(user.email, subject, text, _layout(lines, button, url, footer))


def reset_email(user: User, language: str) -> Email:
    url = _link("/reset-password", make_token(user, "reset_password"))
    if language == "fr":
        subject = "Réinitialise ton mot de passe"
        lines = [
            "Quelqu'un (sans doute toi) a demandé à réinitialiser le mot de passe de ton compte HSK Trainer.",
            "Clique sur le bouton ci-dessous pour en choisir un nouveau. Le lien est valable 1 heure.",
        ]
        button = "Choisir un nouveau mot de passe"
        footer = "Tu n'as rien demandé ? Ignore cet e-mail : ton mot de passe ne change pas."
    else:
        subject = "Reset your password"
        lines = [
            "Someone (probably you) asked to reset the password of your HSK Trainer account.",
            "Click the button below to choose a new one. The link is valid for 1 hour.",
        ]
        button = "Choose a new password"
        footer = "You did not ask for this? Ignore this e-mail: your password does not change."
    text = "\n\n".join([*lines, url, footer])
    return Email(user.email, subject, text, _layout(lines, button, url, footer))


# --- sending ----------------------------------------------------------------------------

def feedback_notice(feedback: Feedback, address: str) -> Email:
    """Tells the administrator that someone wrote (in French: only he reads it)."""
    kind = {"idea": "une idée", "problem": "un problème", "praise": "un avis positif"}.get(feedback.kind, "un message")
    lines = [f"Quelqu'un a envoyé {kind} depuis la page {feedback.page or '?'} :", feedback.message]
    if feedback.email:
        lines.append(f"Réponse possible à : {feedback.email}")
    url = f"{get_settings().FRONTEND_URL.rstrip('/')}/admin"
    footer = "Tu reçois cet e-mail parce que ton adresse est administratrice de HSK Trainer."
    text = "\n\n".join([*lines, url, footer])
    return Email(address, f"HSK Trainer : {kind}", text, _layout(lines, "Ouvrir l'admin", url, footer))


# Last e-mails "sent" without a key: read by the tests, handy in local development.
outbox: list[Email] = []


def send(email: Email) -> bool:
    """Sends the e-mail. Never raises: a failure is logged and reported as False."""
    settings = get_settings()
    if not settings.RESEND_API_KEY:
        outbox.append(email)
        del outbox[:-50]
        log.warning("E-mail not sent (no RESEND_API_KEY) to %s: %s\n%s", email.to, email.subject, email.text)
        return True
    body = json.dumps(
        {"from": settings.EMAIL_FROM, "to": [email.to], "subject": email.subject, "html": email.html, "text": email.text}
    ).encode()
    request = urllib.request.Request(
        RESEND_URL,
        data=body,
        method="POST",
        headers={
            "Authorization": f"Bearer {settings.RESEND_API_KEY}",
            "Content-Type": "application/json",
            "User-Agent": "hsktrainer-api",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=10) as response:  # noqa: S310 (fixed https URL)
            return 200 <= response.status < 300
    except urllib.error.HTTPError as exc:
        log.error("Resend refused the e-mail to %s: %s %s", email.to, exc.code, exc.read()[:300])
    except (urllib.error.URLError, TimeoutError) as exc:
        log.error("Resend unreachable: %s", exc)
    return False


__all__ = [
    "Email",
    "InvalidLinkError",
    "check_token_user",
    "feedback_notice",
    "make_token",
    "outbox",
    "read_token",
    "reset_email",
    "send",
    "verification_email",
]
