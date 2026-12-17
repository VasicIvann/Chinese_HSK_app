"""Time helpers.

The database stores naive UTC datetimes (SQLite has no timezone type and the
production schema was built that way), so ``utcnow`` returns the current UTC
time without tzinfo — the same values ``utcnow()`` used to produce,
without the deprecation warning.
"""

from datetime import UTC, datetime



def utcnow() -> datetime:
    """Current UTC time as a naive datetime (stored convention)."""
    return datetime.now(UTC).replace(tzinfo=None)
