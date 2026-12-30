"""GDPR: export everything stored about a user, and delete the account with all of it.

Every table with a `user_id` column pointing to `users.id` is covered automatically, so a
table added later is exported and deleted without touching this file.
"""

from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Any

from sqlalchemy import Table, delete, select, update
from sqlalchemy.orm import Session

from app.core.utc import utcnow
from app.db.base import Base
from app.models import Gift, Referral, User

# Never exported: secrets, even hashed.
_HIDDEN_USER_COLUMNS = {"password_hash"}


def user_tables() -> list[Table]:
    """The tables holding rows of one user (FK `user_id` → `users.id`)."""
    tables = []
    for table in Base.metadata.sorted_tables:
        column = table.columns.get("user_id")
        if column is not None and any(fk.column.table.name == "users" for fk in column.foreign_keys):
            tables.append(table)
    return tables


def _plain(value: Any) -> Any:
    if isinstance(value, datetime | date):
        return value.isoformat()
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, bytes):
        return value.hex()
    return value


def export_user_data(db: Session, user: User) -> dict[str, Any]:
    account = {
        column.name: _plain(getattr(user, column.key))
        for column in User.__table__.columns
        if column.name not in _HIDDEN_USER_COLUMNS
    }
    data: dict[str, Any] = {
        "exported_at": utcnow().isoformat(),
        "service": "HSK Trainer (https://www.hsktrainer.com)",
        "account": account,
    }
    for table in user_tables():
        rows = db.execute(select(table).where(table.c.user_id == user.id).order_by(*table.primary_key.columns))
        data[table.name] = [{key: _plain(value) for key, value in row._mapping.items()} for row in rows]
    # Written by this learner, kept with the one who received them.
    sent = db.scalars(select(Gift).where(Gift.sender_id == user.id, Gift.from_site.is_(False)).order_by(Gift.id))
    data["gifts_sent"] = [{"coins": g.coins, "message": g.message, "created_at": _plain(g.created_at)} for g in sent]
    return data


def delete_user(db: Session, user: User) -> None:
    """Deletes the user's rows in every table, then the account (ON DELETE CASCADE is not
    relied on: SQLite ignores it without PRAGMA foreign_keys)."""
    db.execute(update(Referral).where(Referral.referrer_id == user.id).values(referrer_id=None))
    db.execute(update(Gift).where(Gift.sender_id == user.id).values(sender_id=None))
    for table in reversed(user_tables()):
        db.execute(delete(table).where(table.c.user_id == user.id))
    db.delete(user)
    db.commit()


__all__ = ["delete_user", "export_user_data", "user_tables"]
