"""Pydantic schemas for saved (starred) words."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel


class SavedWordItem(BaseModel):
    entry_id: int
    hanzi: str
    pinyin: str
    translation: str
    level: int | None = None
    saved_at: datetime
