"""HSK Learner progression: XP, rank, streak, public profile, leaderboard."""

from __future__ import annotations

from typing import Any

from fastapi.concurrency import run_in_threadpool
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.language import tr
from app.db.session import get_db
from app.models import User
from app.services import achievement_service, avatar_service, game_service, gift_service, progress_service, referral_service

router = APIRouter(tags=["progress"])


def _summary(db: Session, user: User) -> dict[str, Any]:
    data = progress_service.summary(db, user)
    progress = progress_service.get_progress(db, user.id)
    referral_service.pay_referrer(db, progress)
    game = game_service.badge(db, progress)
    return {**data, "game": {**game, "gifts": gift_service.waiting(db, user.id)}}


def nickname_http_error(exc: progress_service.NicknameError) -> HTTPException:
    if str(exc) == "taken":
        return HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=tr("This nickname is already taken.", "Ce pseudo est déjà pris."),
        )
    return HTTPException(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        detail=tr(
            "Nickname: 3 to 20 characters, letters, digits, spaces, . - _ or '.",
            "Pseudo : 3 à 20 caractères, lettres, chiffres, espaces, . - _ ou '.",
        ),
    )


class ProfileUpdate(BaseModel):
    nickname: str | None = Field(default=None, max_length=40)
    hidden: bool | None = None
    # IANA time zone of the browser (e.g. "Asia/Shanghai"): days of the streak follow it.
    timezone: str | None = Field(default=None, max_length=64)
    # "Don't ask again" on the nickname pop-up.
    nickname_prompt_off: bool | None = None


@router.get("/progress/me", summary="XP, rank, streak and leaderboard place of the signed-in user.")
def get_my_progress(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, Any]:
    data = _summary(db, user)
    db.commit()  # the progress row may just have been created
    return data


@router.put("/progress/profile", summary="Change the public nickname, leaderboard visibility or time zone.")
def put_profile(
    payload: ProfileUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> dict[str, Any]:
    try:
        progress_service.set_profile(
            db,
            user.id,
            nickname=payload.nickname,
            hidden=payload.hidden,
            tz=payload.timezone,
            nickname_prompt_off=payload.nickname_prompt_off,
        )
    except progress_service.NicknameError as exc:
        raise nickname_http_error(exc) from exc
    data = _summary(db, user)
    db.commit()
    return data


@router.get("/achievements", summary="The 12 achievements with their progress; stores the tiers just reached.")
def get_achievements(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, Any]:
    data = achievement_service.refresh(db, user.id)
    db.commit()
    return data


@router.post(
    "/achievements/seen",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="The app has announced the new achievements.",
)
def post_achievements_seen(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> Response:
    achievement_service.mark_seen(db, user.id)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/leaderboard", summary="Top 10 HSK Learners by XP, and the user's own place.")
def get_leaderboard(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, Any]:
    return _with_cards(db, progress_service.leaderboard(db, user))


@router.get("/leaderboard/more", summary="The learners after the first `offset` ones, up to 50 at a time.")
def get_more_leaderboard(
    offset: int = Query(10, ge=0, le=1_000_000), db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> dict[str, Any]:
    data = _with_cards(db, progress_service.leaderboard(db, user, limit=50, offset=offset))
    return {"entries": data["top"], "players": data["players"]}


def _with_cards(db: Session, data: dict[str, Any]) -> dict[str, Any]:
    entries = [*data["top"], *([data["me"]] if data["me"] else [])]
    cards = game_service.showcases(db, [e["user_id"] for e in entries])
    for entry in entries:
        entry["card"] = cards.get(entry.pop("user_id"))
    db.commit()
    return data


@router.put(
    "/progress/avatar",
    summary="Upload a profile picture (JPEG, PNG, WebP or GIF, 5 MB max, sent as the raw body).",
)
async def put_avatar(
    request: Request, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> dict[str, Any]:
    too_large = HTTPException(
        status_code=status.HTTP_413_CONTENT_TOO_LARGE,
        detail=tr("The picture is too large (5 MB max).", "L'image est trop lourde (5 Mo maximum)."),
    )
    declared = request.headers.get("content-length")
    if declared and declared.isdigit() and int(declared) > avatar_service.MAX_BYTES:
        raise too_large
    raw = bytearray()
    async for chunk in request.stream():
        raw.extend(chunk)
        if len(raw) > avatar_service.MAX_BYTES:
            raise too_large
    try:
        # Decoding is CPU work: off the event loop, so other requests keep being served.
        data = await run_in_threadpool(avatar_service.process, bytes(raw))
        avatar_service.save_avatar(db, user.id, data)
    except avatar_service.AvatarError as exc:
        if str(exc) == "too_large":
            raise too_large from exc
        if str(exc) == "too_many_pixels":
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=tr(
                    "This picture is too big in pixels: use a JPEG photo, or a PNG / WebP / GIF under 8 megapixels.",
                    "Image trop grande en pixels : utilise une photo JPEG, ou un PNG / WebP / GIF de moins de 8 mégapixels.",
                ),
            ) from exc
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=tr(
                "This file is not a picture we can read (JPEG, PNG, WebP or GIF).",
                "Ce fichier n'est pas une image lisible (JPEG, PNG, WebP ou GIF).",
            ),
        ) from exc
    data = _summary(db, user)
    db.commit()
    return data


@router.delete("/progress/avatar", summary="Remove the profile picture: the rank badge is shown again.")
def delete_avatar(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, Any]:
    avatar_service.remove_avatar(db, user.id)
    data = _summary(db, user)
    db.commit()
    return data


@router.get(
    "/avatars/{token}.webp",
    summary="A profile picture (public, by its random token).",
    response_class=Response,
)
def get_avatar(token: str, db: Session = Depends(get_db)) -> Response:
    row = avatar_service.by_token(db, token) if len(token) == 32 else None
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=tr("Not found.", "Introuvable."))
    return Response(
        content=row.data,
        media_type="image/webp",
        # The token changes with every upload: the picture under one URL never changes.
        headers={"Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff"},
    )
