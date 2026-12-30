"""Admin endpoints: counters about the registered accounts, and gifts from the site.

Reserved to the e-mails listed in ADMIN_EMAILS (checked on every request).
No content written by the users is returned, except the messages of gifts that were reported.
"""

from __future__ import annotations

from typing import Any
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.core.language import tr
from app.core.timezone import get_user_timezone
from app.db.session import get_db
from app.models import User
from app.schemas.account import StudyStats
from app.services import gift_service
from app.services.admin_service import users_overview
from app.services.stats_service import PERIODS, study_stats
from app.services.version_service import get_user_version

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users", summary="Every account with its activity counters, plus site-wide figures.")
def get_users(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
    tz: ZoneInfo = Depends(get_user_timezone),
) -> dict[str, Any]:
    return users_overview(db, tz=tz)


class SiteGift(BaseModel):
    user_id: int
    # The site's bank is endless; the ceiling only catches typing mistakes.
    coins: int = Field(ge=1, le=gift_service.SITE_MAX_COINS)
    message: str = Field(default="", max_length=gift_service.MESSAGE_MAX)


@router.post("/gifts", status_code=status.HTTP_201_CREATED, summary="Give coins from the site's bank to one learner.")
def post_site_gift(payload: SiteGift, db: Session = Depends(get_db), admin: User = Depends(require_admin)) -> dict[str, int]:
    try:
        gift = gift_service.send_from_site(db, admin.id, payload.user_id, payload.coins, payload.message)
    except gift_service.GiftError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, tr("Account not found.", "Compte introuvable.")) from exc
    return {"id": gift.id}


@router.get("/gifts", summary="The last gifts of the site, and the messages that were reported.")
def get_site_gifts(db: Session = Depends(get_db), _admin: User = Depends(require_admin)) -> dict[str, Any]:
    return gift_service.for_admin(db)


@router.get("/users/{user_id}/stats", summary="The study statistics of one account (same as its Account page).")
def get_user_stats(
    user_id: int,
    days: int = Query(30),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
    tz: ZoneInfo = Depends(get_user_timezone),
) -> dict[str, Any]:
    if days not in PERIODS:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, tr(
            f"Possible periods: {', '.join(map(str, PERIODS))} days.",
            f"Période possible : {', '.join(map(str, PERIODS))} jours.",
        ))
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, tr("Account not found.", "Compte introuvable."))
    version = get_user_version(db, user.id)
    stats = StudyStats.model_validate(study_stats(db, user.id, version=version, days=days, tz=tz))
    return {
        "user": {"id": user.id, "email": user.email, "created_at": user.created_at, "hsk_version": version},
        "stats": stats.model_dump(mode="json"),
    }
