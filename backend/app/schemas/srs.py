"""Pydantic schemas for the SRS endpoints."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.services.srs_service import RatingEnum


class RateRequest(BaseModel):
    entry_id: int = Field(ge=1)
    rating: RatingEnum
    # Optional context stored in the review history.
    mode: Literal["auto-assess", "pinyin-input", "hanzi-input"] | None = None
    elapsed_ms: int | None = Field(default=None, ge=0)
    # True to replace the user's last rating (mis-click on the previous card).
    replaces_last: bool = False


class MasterySnapshotResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    entry_id: int
    rating: RatingEnum
    rating_value: int
    confidence_score: float
    review_count: int
    last_seen_at: datetime
    next_review_at: datetime | None = None
    stability_days: float | None = None
    difficulty: float | None = None
    state: int | None = None


class DueEntry(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    quiz_id: int
    hanzi: str
    pinyin: str
    translation: str
    alt_translations: str | None = None
    tags: str | None = None
    # Other HSK words with the same meaning, accepted in the "type the hanzi" mode.
    synonyms: list[str] = []


class StatsResponse(BaseModel):
    due: int
    new: int
    upcoming: int


class AddByHanziRequest(BaseModel):
    """Add a word to spaced repetition by its hanzi (exercise answers carry no entry id)."""

    hanzi: str = Field(min_length=1, max_length=32)


class AddToSrsResponse(MasterySnapshotResponse):
    hanzi: str
    pinyin: str
    translation: str
