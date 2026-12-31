"""Coins, chests, cards and quests of the day (rules in app/services/game_service.py)."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any, Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.language import tr
from app.db.session import get_db
from app.models import Entry, User
from app.schemas import DueEntry
from app.services import game_service, wheel_service
from app.services.synonym_service import synonyms_for

router = APIRouter(prefix="/game", tags=["game"])


class OpenRequest(BaseModel):
    kind: Literal["bamboo", "lacquer", "jade", "dragon"]
    # true: pay with coins; false: open one that was won.
    buy: bool = False


class SpinRequest(BaseModel):
    # again: another spin, paid.
    mode: Literal["free", "again"] = "free"


class CardRequest(BaseModel):
    key: str = Field(min_length=1, max_length=40)


class ShowcaseRequest(BaseModel):
    key: str | None = Field(default=None, max_length=40)


def _http_error(exc: game_service.GameError) -> HTTPException:
    messages = {
        "coins": tr("Not enough coins.", "Pas assez de pièces."),
        "chest": tr("You have no chest of this kind.", "Tu n'as pas de coffre de ce type."),
        "card": tr("You don't have this card yet.", "Tu n'as pas encore cette carte."),
        "copies": tr("Not enough copies of this card.", "Pas assez d'exemplaires de cette carte."),
        "max_level": tr("This card is already at the top level.", "Cette carte est déjà au niveau maximum."),
        "quest": tr("Not finished yet.", "Ce n'est pas encore terminé."),
        "claimed": tr("Already collected.", "Déjà récupéré."),
        "shop": tr("This card is not on sale today.", "Cette carte n'est pas en vente aujourd'hui."),
    }
    return HTTPException(status_code=status.HTTP_409_CONFLICT, detail=messages[exc.code])


def _do(db: Session, action: Callable[[], Any]) -> Any:
    try:
        result = action()
    except game_service.GameError as exc:
        db.rollback()
        raise _http_error(exc) from exc
    db.commit()
    return result


@router.get("", summary="Coins, chests with their odds, quests of the day, cards on sale and the collection.")
def get_game(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, Any]:
    return _do(db, lambda: game_service.state(db, user.id))


@router.post("/chests/open", summary="Open a chest: one that was won, or a new one paid with coins.")
def post_open(
    payload: OpenRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> dict[str, Any]:
    return _do(db, lambda: game_service.open_chest(db, user.id, payload.kind, buy=payload.buy))


@router.post("/cards/upgrade", summary="Raise a card by one level with spare copies and coins.")
def post_upgrade(
    payload: CardRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> dict[str, Any]:
    return _do(db, lambda: game_service.upgrade(db, user.id, payload.key))


@router.post("/cards/buy", summary="Buy one of the three cards on sale today.")
def post_buy(
    payload: CardRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> dict[str, Any]:
    return _do(db, lambda: game_service.buy_card(db, user.id, payload.key))


@router.put(
    "/showcase",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Choose the card shown next to the nickname on the leaderboard (null: none).",
)
def put_showcase(
    payload: ShowcaseRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> None:
    _do(db, lambda: game_service.set_showcase(db, user.id, payload.key))


@router.post("/quests/{key}/claim", summary="Collect the reward of a finished quest.")
def post_claim_quest(key: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, Any]:
    return _do(db, lambda: game_service.claim_quest(db, user.id, key))


@router.post(
    "/quests/{key}/swap", status_code=status.HTTP_204_NO_CONTENT, summary="Replace a quest by another one, once a day."
)
def post_swap_quest(key: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> None:
    _do(db, lambda: game_service.swap_quest(db, user.id, key))


@router.post("/families/{key}/claim", summary="Collect the reward of a complete family of cards.")
def post_claim_family(key: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, Any]:
    return _do(db, lambda: game_service.claim_family(db, user.id, key))


@router.get("/wheel", summary="The wheel of the day: spins left, prices and odds.")
def get_wheel(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, Any]:
    data = wheel_service.state(db, user.id)
    db.commit()
    return data


@router.post("/wheel/quiz", summary="The quiz that opens the wheel: today's words still to rate (empty when it is done).")
def post_wheel_quiz(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> list[DueEntry]:
    ids = _do(db, lambda: wheel_service.start_quiz(db, user.id))
    entries = {e.id: e for e in db.scalars(select(Entry).where(Entry.id.in_(ids)))}
    synonyms = synonyms_for(db, ids)
    return [DueEntry.model_validate(entries[i]).model_copy(update={"synonyms": synonyms.get(i, [])}) for i in ids]


@router.post("/wheel", summary="Spin the wheel: free once a day after the quiz, then paid.")
def post_wheel(payload: SpinRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, Any]:
    try:
        return _do(db, lambda: wheel_service.spin(db, user.id, payload.mode))
    except wheel_service.WheelError as exc:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, {
            "quiz": tr("Finish your quiz of the day first: it opens the wheel.", "Termine d'abord ton quiz du jour : il ouvre la roue."),
            "used": tr("You have already had your free spin today.", "Tu as déjà utilisé ton tour gratuit aujourd'hui."),
            "limit": tr("No more spins today. The wheel comes back tomorrow.", "Plus de tour aujourd'hui. La roue revient demain."),
        }[exc.code]) from exc
