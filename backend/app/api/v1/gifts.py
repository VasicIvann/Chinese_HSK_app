"""Gifts of coins between learners (rules in app/services/gift_service.py)."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.language import tr
from app.core.rate_limit import rate_limit
from app.db.session import get_db
from app.models import User
from app.services import game_service, gift_service, progress_service

router = APIRouter(prefix="/gifts", tags=["gifts"])


class GiftRequest(BaseModel):
    to: str = Field(min_length=1, max_length=40)
    coins: int = Field(ge=gift_service.MIN_COINS, le=gift_service.MAX_COINS)
    message: str = Field(default="", max_length=gift_service.MESSAGE_MAX)


class GiftSettings(BaseModel):
    accept: bool


def gift_http_error(exc: gift_service.GiftError) -> HTTPException:
    codes = {"who": status.HTTP_404_NOT_FOUND, "link": status.HTTP_422_UNPROCESSABLE_CONTENT}
    texts = {
        "who": tr("This learner cannot be found.", "Ce joueur est introuvable."),
        "self": tr("You cannot give coins to yourself.", "Tu ne peux pas t'offrir des pièces."),
        "off": tr("This learner does not take gifts from you.", "Ce joueur n'accepte pas tes cadeaux."),
        "xp": tr(f"You can give coins from {gift_service.SENDER_XP} XP on.", f"Tu peux offrir des pièces à partir de {gift_service.SENDER_XP} XP."),
        "limit": tr("You have given all you can for today. Try again tomorrow.", "Tu as offert tout ce que tu pouvais aujourd'hui. Réessaie demain."),
        "link": tr("No links or addresses in the message, please.", "Pas de lien ni d'adresse dans le message."),
    }
    return HTTPException(codes.get(exc.code, status.HTTP_409_CONFLICT), texts[exc.code])


@router.get("", summary="Envelopes to open, what is left to give today, and whether gifts are accepted.")
def get_gifts(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, Any]:
    progress = progress_service.get_progress(db, user.id)
    return {
        "inbox": gift_service.inbox(db, user.id),
        "left": gift_service.allowance(db, user.id),
        "can_send": progress.xp >= gift_service.SENDER_XP,
        "accept": gift_service.accepts(db, user.id),
    }


@router.post("", status_code=status.HTTP_201_CREATED, summary="Give coins to a learner of the leaderboard.")
def post_gift(
    payload: GiftRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    _: None = Depends(rate_limit("gifts")),
) -> dict[str, Any]:
    try:
        gift_service.send(db, user.id, payload.to, payload.coins, payload.message)
    except gift_service.GiftError as exc:
        raise gift_http_error(exc) from exc
    except game_service.GameError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, tr("Not enough coins.", "Pas assez de pièces.")) from exc
    return {"coins": game_service.badge(db, progress_service.get_progress(db, user.id))["coins"], "left": gift_service.allowance(db, user.id)}


@router.post("/{gift_id}/open", summary="Open an envelope: its coins are paid now.")
def open_gift(gift_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, int]:
    try:
        return {"coins": gift_service.open_gift(db, user.id, gift_id)}
    except gift_service.GiftError as exc:
        raise gift_http_error(exc) from exc


@router.post("/{gift_id}/report", status_code=status.HTTP_204_NO_CONTENT, summary="Report a message; its sender is blocked.")
def report_gift(gift_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> Response:
    try:
        gift_service.report(db, user.id, gift_id)
    except gift_service.GiftError as exc:
        raise gift_http_error(exc) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.put("/settings", summary="Accept gifts from other learners, or not.")
def put_gift_settings(payload: GiftSettings, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, bool]:
    gift_service.set_accepts(db, user.id, payload.accept)
    return {"accept": payload.accept}
