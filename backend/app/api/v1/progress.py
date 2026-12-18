"""HSK Learner progression: XP, rank, streak, public profile, leaderboard."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.language import tr
from app.db.session import get_db
from app.models import User
from app.services import progress_service

router = APIRouter(tags=["progress"])


class ProfileUpdate(BaseModel):
    nickname: str | None = Field(default=None, max_length=40)
    hidden: bool | None = None
    # IANA time zone of the browser (e.g. "Asia/Shanghai"): days of the streak follow it.
    timezone: str | None = Field(default=None, max_length=64)


@router.get("/progress/me", summary="XP, rank, streak and leaderboard place of the signed-in user.")
def get_my_progress(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, Any]:
    data = progress_service.summary(db, user)
    db.commit()  # the progress row may just have been created
    return data


@router.put("/progress/profile", summary="Change the public nickname, leaderboard visibility or time zone.")
def put_profile(
    payload: ProfileUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> dict[str, Any]:
    try:
        progress_service.set_profile(
            db, user.id, nickname=payload.nickname, hidden=payload.hidden, tz=payload.timezone
        )
    except progress_service.NicknameError as exc:
        if str(exc) == "taken":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=tr("This nickname is already taken.", "Ce pseudo est déjà pris."),
            ) from exc
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=tr(
                "3 to 20 characters: letters, digits, spaces, . - _ or '.",
                "3 à 20 caractères : lettres, chiffres, espaces, . - _ ou '.",
            ),
        ) from exc
    data = progress_service.summary(db, user)
    db.commit()
    return data


@router.get("/leaderboard", summary="Top 10 HSK Learners by XP, and the user's own place.")
def get_leaderboard(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, Any]:
    data = progress_service.leaderboard(db, user)
    db.commit()
    return data
