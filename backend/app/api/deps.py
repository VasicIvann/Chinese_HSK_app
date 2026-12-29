"""Reusable FastAPI dependencies (auth, DB, quotas)."""

from __future__ import annotations

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.monitoring import tag_user
from app.core.language import tr
from app.core.rate_limit import check as rate_limit_check
from app.core.security import JWTError, decode_access_token
from app.db.session import get_db, release
from app.models import User
from app.services import ai_budget
from app.services.auth_service import get_user_by_id
from app.services.expression_service import get_daily_usage

bearer_scheme = HTTPBearer(auto_error=True)


# Same daily limit for every kind of Claude call; admins (ADMIN_EMAILS) get a higher one.
DAILY_QUOTA = 15
ADMIN_DAILY_QUOTA = 100
QUOTA_KINDS = (
    "expression_correction",  # Expression: text correction
    "subject_generation",  # Expression: new subject
    "example_generation",  # Comprehension: generated example sentence
    "exercise_generation",  # Listening / Writing new set + Classifiers "more sentences"
    "exercise_check",  # Writing: sentence with an imposed word or structure
)


def daily_quota(user: User, kind: str) -> int:
    """Today's limit for `kind` for this user (0 = unlimited, for unknown kinds)."""
    if kind not in QUOTA_KINDS:
        return 0
    return ADMIN_DAILY_QUOTA if is_admin(user) else DAILY_QUOTA


def quota_remaining(user: User, kind: str, used: int | None) -> int:
    return max(0, daily_quota(user, kind) - int(used or 0))


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Decode the JWT and return the matching user, or raise 401."""
    token = credentials.credentials
    try:
        payload = decode_access_token(token)
    except JWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=tr("Invalid or expired token.", "Token invalide ou expiré."),
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    # E-mail verification and password-reset links are signed with the same key: they must
    # never work as a session.
    if payload.get("type", "access") != "access":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=tr("Invalid or expired token.", "Token invalide ou expiré."),
            headers={"WWW-Authenticate": "Bearer"},
        )

    subject = payload.get("sub")
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=tr("Token without subject.", "Token sans sujet."),
        )
    try:
        user_id = int(subject)
    except (TypeError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=tr("Invalid token subject.", "Sujet du token invalide."),
        ) from exc

    user = get_user_by_id(db, user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=tr("User not found.", "Utilisateur introuvable."),
        )
    tag_user(user.id)
    return user


def verification_required() -> bool:
    """Claude features need a confirmed address, once e-mails can actually be sent."""
    settings = get_settings()
    return settings.REQUIRE_VERIFIED_EMAIL and bool(settings.RESEND_API_KEY)


def enforce_quota(kind: str):
    """Dependency factory: 429 when the user has hit today's quota for `kind`."""

    def _check(
        request: Request,
        user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ) -> User:
        # Per IP too, all accounts together: fresh accounts must not bypass the quotas.
        rate_limit_check(request, "claude")
        # Claude costs money: only confirmed addresses (stops throwaway accounts).
        if verification_required() and user.email_verified_at is None and not is_admin(user):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=tr(
                    "Confirm your e-mail address to use this feature: open the link we sent you "
                    "(check your spam folder too).",
                    "Confirme ton adresse e-mail pour utiliser cette fonction : ouvre le lien que nous "
                    "t'avons envoyé (regarde aussi dans les spams).",
                ),
            )
        # The day's budget for the whole site; the admin can still check that things work.
        if not is_admin(user) and ai_budget.exhausted(db):
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=tr(
                    "AI corrections and generated exercises are very busy today and are paused until tomorrow. "
                    "Everything else works as usual.",
                    "Les corrections et les exercices générés par IA sont très demandés aujourd'hui : ils "
                    "reprendront demain. Tout le reste fonctionne normalement.",
                ),
            )
        limit = daily_quota(user, kind)
        if limit <= 0:
            return user
        usage = get_daily_usage(db, user.id, kind)
        if int(usage.count or 0) >= limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=tr(
                    f"Daily limit reached ({usage.count}/{limit}). Try again tomorrow.",
                    f"Quota quotidien atteint ({usage.count}/{limit}). Réessaie demain.",
                ),
            )
        # The answer of Claude takes seconds: do not keep a database connection meanwhile.
        release(db)
        return user

    return _check


__all__ = [
    "ADMIN_DAILY_QUOTA",
    "DAILY_QUOTA",
    "QUOTA_KINDS",
    "bearer_scheme",
    "daily_quota",
    "enforce_quota",
    "get_current_user",
    "quota_remaining",
]


def is_admin(user: User) -> bool:
    """Admins are listed by e-mail in the ADMIN_EMAILS environment variable."""
    return (user.email or "").strip().lower() in get_settings().admin_emails_set


def require_admin(user: User = Depends(get_current_user)) -> User:
    """Dependency for the read-only Admin endpoints: 403 for everybody else."""
    if not is_admin(user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=tr("Administrator only.", "Accès réservé à l'administrateur."))
    return user
