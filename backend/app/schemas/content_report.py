"""Pydantic schemas for content error reports."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

ReportReason = Literal["wrong_answer", "typo", "audio", "translation", "other"]


class ContentReportCreate(BaseModel):
    item_id: str = Field(min_length=1, max_length=128)
    section: str = Field(min_length=1, max_length=32)
    reason: ReportReason
    comment: str | None = Field(default=None, max_length=1000)


class ContentReportItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    item_id: str
    section: str
    reason: str
    comment: str | None = None
    created_at: datetime
    resolved: bool


class ContentReportUpdate(BaseModel):
    resolved: bool
