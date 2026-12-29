"""One spending limit for Claude, all accounts together, per day (UTC).

The per-account quotas stop one person from using too much; this stops a crowd. Every answer
of Claude is counted here, usable or not. The counter lives in memory (single process) and
starts from the usage stored in the database, so a restart does not reset the budget.
"""

from __future__ import annotations

import logging
import threading
from datetime import date

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import UserDailyUsage

log = logging.getLogger(__name__)

_lock = threading.Lock()
_day: date | None = None
_spent = 0.0


def cost(tokens_input: int, tokens_output: int) -> float:
    """Dollars for this many tokens (prices per million, in the settings)."""
    settings = get_settings()
    return (tokens_input * settings.AI_PRICE_INPUT_USD + tokens_output * settings.AI_PRICE_OUTPUT_USD) / 1_000_000


def _stored(db: Session, day: date) -> float:
    tokens_in, tokens_out = db.execute(
        select(func.sum(UserDailyUsage.tokens_input), func.sum(UserDailyUsage.tokens_output)).where(
            UserDailyUsage.usage_date == day
        )
    ).one()
    return cost(int(tokens_in or 0), int(tokens_out or 0))


def spent_today(db: Session) -> float:
    global _day, _spent
    today = date.today()
    if _day != today:
        stored = _stored(db, today)
        with _lock:
            if _day != today:
                _day, _spent = today, stored
    return _spent


def spend(tokens_input: int, tokens_output: int) -> None:
    global _spent
    with _lock:
        # A new day is opened by spent_today(), checked before every call.
        _spent += cost(tokens_input, tokens_output)


def exhausted(db: Session) -> bool:
    limit = get_settings().AI_DAILY_BUDGET_USD
    if limit <= 0:
        return False
    if spent_today(db) < limit:
        return False
    log.error("Claude daily budget reached: %.2f USD", limit)  # also reaches Sentry
    return True


def reset() -> None:
    """Forget the counter (tests)."""
    global _day, _spent
    with _lock:
        _day, _spent = None, 0.0


__all__ = ["cost", "exhausted", "reset", "spend", "spent_today"]
