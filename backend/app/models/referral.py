"""Learners who bring a friend — see app/services/referral_service.py."""

from __future__ import annotations

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String

from app.core.utc import utcnow
from app.db.base import Base


class ReferralCode(Base):
    __tablename__ = "referral_codes"
    __table_args__ = {"extend_existing": True}

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    code = Column(String(16), nullable=False, unique=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)


class Referral(Base):
    """One row per account that entered a code."""

    __tablename__ = "referrals"
    __table_args__ = {"extend_existing": True}

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    # Empty when the one who invited deleted their account.
    referrer_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    # The one who invited received their coins.
    paid_at = Column(DateTime, nullable=True)
