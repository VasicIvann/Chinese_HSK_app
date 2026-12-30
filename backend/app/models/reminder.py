"""Daily reminders sent to phones and browsers — see app/services/reminder_service.py."""

from __future__ import annotations

from sqlalchemy import Column, Date, DateTime, ForeignKey, Integer, String, Text

from app.core.utc import utcnow
from app.db.base import Base


class UserReminder(Base):
    """The time chosen by the user. No row: no reminder."""

    __tablename__ = "user_reminders"
    __table_args__ = {"extend_existing": True}

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    # Minutes after midnight, on the clock of `timezone`.
    minute = Column(Integer, nullable=False)
    timezone = Column(String(64), nullable=False, default="UTC")
    language = Column(String(2), nullable=False, default="en")
    # Local day of the last reminder: never two on the same day.
    last_sent_on = Column(Date, nullable=True)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)


class PushDevice(Base):
    """One browser or phone that accepted notifications (a Web Push subscription)."""

    __tablename__ = "push_devices"
    __table_args__ = {"extend_existing": True}

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    # Address given by the browser's push service; `digest` (SHA-256) is what is unique.
    endpoint = Column(Text, nullable=False)
    digest = Column(String(64), nullable=False, unique=True)
    # Keys of that browser: only it can read the notification.
    p256dh = Column(String(120), nullable=False)
    auth = Column(String(40), nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)
