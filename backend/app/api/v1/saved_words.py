"""Words the user starred in vocabulary sessions ("saved words")."""

from __future__ import annotations

import random
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.language import tr
from app.db.session import get_db
from app.models import Entry, SavedWord, User
from app.schemas.saved_word import SavedWordItem
from app.schemas.srs import DueEntry
from app.services.synonym_service import synonyms_for
from app.services.version_service import entry_level, get_user_version

router = APIRouter(prefix="/saved-words", tags=["saved-words"])


def _item(db: Session, entry: Entry, saved_at: datetime, version: str) -> SavedWordItem:
    return SavedWordItem(
        entry_id=entry.id,
        hanzi=entry.hanzi,
        pinyin=entry.pinyin,
        translation=entry.translation,
        level=entry_level(db, entry.id, version),
        saved_at=saved_at,
    )


@router.get("", response_model=list[SavedWordItem], summary="The user's saved words, most recent first.")
def list_saved_words(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> list[SavedWordItem]:
    version = get_user_version(db, user.id)
    rows = db.execute(
        select(Entry, SavedWord.created_at)
        .join(SavedWord, SavedWord.entry_id == Entry.id)
        .where(SavedWord.user_id == user.id)
        .order_by(SavedWord.created_at.desc(), SavedWord.id.desc())
    ).all()
    return [_item(db, entry, saved_at, version) for entry, saved_at in rows]


@router.get(
    "/entries",
    response_model=list[DueEntry],
    summary="The saved words as quiz cards, shuffled (for a review session of just these words).",
)
def saved_word_entries(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> list[DueEntry]:
    entries = list(
        db.execute(
            select(Entry)
            .join(SavedWord, SavedWord.entry_id == Entry.id)
            .where(SavedWord.user_id == user.id, Entry.is_active.is_(True))
        ).scalars()
    )
    random.shuffle(entries)
    synonyms = synonyms_for(db, [e.id for e in entries])
    return [
        DueEntry.model_validate(e).model_copy(update={"synonyms": synonyms.get(e.id, [])})
        for e in entries
    ]


@router.put("/{entry_id}", response_model=SavedWordItem, summary="Save a word (does nothing if already saved).")
def save_word(entry_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> SavedWordItem:
    entry = db.get(Entry, entry_id)
    if entry is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=tr("Word not found.", "Mot introuvable."))
    row = db.execute(
        select(SavedWord).where(SavedWord.user_id == user.id, SavedWord.entry_id == entry_id)
    ).scalar_one_or_none()
    if row is None:
        row = SavedWord(user_id=user.id, entry_id=entry_id)
        db.add(row)
        db.commit()
        db.refresh(row)
    return _item(db, entry, row.created_at, get_user_version(db, user.id))


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Remove a word from the saved words.")
def unsave_word(entry_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> Response:
    row = db.execute(
        select(SavedWord).where(SavedWord.user_id == user.id, SavedWord.entry_id == entry_id)
    ).scalar_one_or_none()
    if row is not None:
        db.delete(row)
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
