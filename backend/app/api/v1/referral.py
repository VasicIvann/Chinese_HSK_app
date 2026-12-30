"""Referral codes (rules in app/services/referral_service.py)."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.language import tr
from app.core.rate_limit import rate_limit
from app.db.session import get_db
from app.models import User
from app.services import referral_service

router = APIRouter(prefix="/referral", tags=["referral"])


class ClaimRequest(BaseModel):
    code: str = Field(min_length=1, max_length=40)


def referral_http_error(exc: referral_service.ReferralError) -> HTTPException:
    texts = {
        "unknown": tr("This referral code does not exist.", "Ce code de parrainage n'existe pas."),
        "self": tr("You cannot use this code.", "Tu ne peux pas utiliser ce code."),
        "late": tr("Referral codes are for new accounts.", "Les codes de parrainage sont réservés aux nouveaux comptes."),
        "used": tr("You have already entered a code.", "Tu as déjà entré un code."),
    }
    code = status.HTTP_422_UNPROCESSABLE_CONTENT if exc.code == "unknown" else status.HTTP_409_CONFLICT
    return HTTPException(code, texts[exc.code])


@router.get("", summary="The learner's own code, the friends who came with it, and whether they can still enter one.")
def get_referral(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, Any]:
    return referral_service.state(db, user)


@router.post("/code", summary="Create the learner's code (the same one is returned afterwards).")
def post_code(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, Any]:
    referral_service.create_code(db, user.id)
    return referral_service.state(db, user)


@router.post("/claim", summary="Enter the code of the one who invited you (new accounts, once).")
def post_claim(
    payload: ClaimRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    _: None = Depends(rate_limit("referral")),
) -> dict[str, Any]:
    try:
        referral_service.claim(db, user, payload.code)
    except referral_service.ReferralError as exc:
        raise referral_http_error(exc) from exc
    return referral_service.state(db, user)
