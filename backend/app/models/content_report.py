"""Errors in exercise content reported by learners ("report an error" button)."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text

from app.db.base import Base


def _utcnow_naive() -> datetime:
    # Naive UTC, like the rest of the schema (SQLite has no timezone type).
    return datetime.now(timezone.utc).replace(tzinfo=None)


class ContentReport(Base):
    __tablename__ = "content_reports"
    __table_args__ = {"extend_existing": True}

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    # Exercise item the report is about ("2-pic_choice-001", group questions "…#2").
    item_id = Column(String(128), nullable=False)
    section = Column(String(32), nullable=False)
    reason = Column(String(32), nullable=False)
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime, default=_utcnow_naive, nullable=False)
    resolved = Column(Boolean, default=False, nullable=False)
