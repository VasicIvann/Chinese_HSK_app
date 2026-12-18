"""Sign in with Google: checks the ID token sent by Google Identity Services.

The token is checked by Google's tokeninfo endpoint (signature, expiry), then its audience,
issuer and e-mail confirmation are checked here. One HTTPS call per sign-in: fine at this
scale, and no key rotation to handle.
"""

from __future__ import annotations

import json
import logging
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.language import tr
from app.core.utc import utcnow
from app.models import User
from app.services.auth_service import RegistrationNotAllowedError

log = logging.getLogger(__name__)

TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo"
ISSUERS = {"accounts.google.com", "https://accounts.google.com"}


class GoogleAuthError(Exception):
    """The Google credential is invalid, or Google sign-in is not configured."""


@dataclass(frozen=True)
class GoogleIdentity:
    sub: str
    email: str


def _tokeninfo(credential: str) -> dict:
    url = f"{TOKENINFO_URL}?{urllib.parse.urlencode({'id_token': credential})}"
    with urllib.request.urlopen(url, timeout=8) as response:  # noqa: S310 (fixed https URL)
        return json.loads(response.read())


def verify_credential(credential: str) -> GoogleIdentity:
    client_id = get_settings().GOOGLE_CLIENT_ID
    invalid = GoogleAuthError(tr("Google sign-in failed. Please try again.", "La connexion avec Google a échoué. Réessaie."))
    if not client_id:
        raise GoogleAuthError(tr("Google sign-in is not available.", "La connexion avec Google n'est pas disponible."))
    try:
        claims = _tokeninfo(credential)
    except urllib.error.HTTPError as exc:  # 400: invalid or expired token
        raise invalid from exc
    except (urllib.error.URLError, TimeoutError, ValueError) as exc:
        log.error("Google tokeninfo unreachable: %s", exc)
        raise invalid from exc
    if claims.get("aud") != client_id or claims.get("iss") not in ISSUERS:
        raise invalid
    if str(claims.get("email_verified")).lower() != "true" or not claims.get("email") or not claims.get("sub"):
        raise invalid
    return GoogleIdentity(sub=str(claims["sub"]), email=str(claims["email"]).strip().lower())


def sign_in(db: Session, identity: GoogleIdentity, locale: str) -> tuple[User, bool]:
    """The account for this Google identity: linked, found by e-mail, or created.
    Returns (user, created)."""
    user = db.execute(select(User).where(User.google_sub == identity.sub)).scalars().first()
    created = False
    if user is None:
        user = db.execute(select(User).where(User.email == identity.email)).scalars().first()
        if user is not None:
            # Same address, confirmed by Google: it is the same person. Link the accounts.
            user.google_sub = identity.sub
        else:
            allowed = get_settings().allowed_registration_emails_set
            if allowed and identity.email not in allowed:
                raise RegistrationNotAllowedError(
                    tr(
                        "This email is not allowed to create an account on this instance.",
                        "Cet email n'est pas autorisé à créer un compte sur cette instance.",
                    )
                )
            user = User(email=identity.email, password_hash=None, google_sub=identity.sub, locale=locale)
            db.add(user)
            created = True
    if user.email_verified_at is None:
        user.email_verified_at = utcnow()
    db.commit()
    db.refresh(user)
    return user, created


__all__ = ["GoogleAuthError", "GoogleIdentity", "sign_in", "verify_credential"]
