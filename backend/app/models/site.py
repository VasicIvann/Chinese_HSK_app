"""Anonymous visit counters and the feedback sent from the site."""

from __future__ import annotations

from sqlalchemy import Boolean, Column, Date, DateTime, ForeignKey, Integer, String, Text

from app.core.utc import utcnow
from app.db.base import Base


class SiteCounter(Base):
    """How many times `key` was counted for `metric` on a day (UTC). Nothing about who."""

    __tablename__ = "site_counters"
    __table_args__ = {"extend_existing": True}

    day = Column(Date, primary_key=True)
    metric = Column(String(16), primary_key=True)
    key = Column(String(96), primary_key=True)
    count = Column(Integer, nullable=False, default=0)


class Feedback(Base):
    __tablename__ = "feedback"
    __table_args__ = {"extend_existing": True}

    id = Column(Integer, primary_key=True, index=True)
    # Empty when sent without being signed in.
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    kind = Column(String(16), nullable=False)
    message = Column(Text, nullable=False)
    # Where to answer, only if the person typed it.
    email = Column(String(255), nullable=True)
    page = Column(String(96), nullable=False, default="")
    language = Column(String(2), nullable=False, default="en")
    created_at = Column(DateTime, default=utcnow, nullable=False)
    resolved = Column(Boolean, default=False, nullable=False)
