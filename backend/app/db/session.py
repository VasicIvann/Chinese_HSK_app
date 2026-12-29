"""Database engine and per-request session dependency."""

from __future__ import annotations

import sqlite3
import time
from collections.abc import Iterator
from datetime import datetime

from sqlalchemy import create_engine, event
from sqlalchemy.exc import DisconnectionError
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings

# Python 3.12 deprecated sqlite3's default datetime adapter; register the same
# ISO-format behaviour explicitly (naive UTC values, as stored everywhere).
sqlite3.register_adapter(datetime, lambda value: value.isoformat(sep=" "))
sqlite3.register_converter("datetime", lambda raw: datetime.fromisoformat(raw.decode()))


def _build_engine():
    settings = get_settings()
    url = settings.HSK_DATABASE_URL
    if url.startswith("sqlite"):
        return create_engine(
            url,
            connect_args={"check_same_thread": False},
            future=True,
        )
    # The database is on another continent (about 90 ms a round trip), so each request keeps
    # its connection for a while: 30 connections, well under what Neon accepts. Waiting longer
    # than 10 s for one means the server is overloaded: answered with 503 (app/main.py).
    engine = create_engine(url, pool_size=10, max_overflow=20, pool_timeout=10, pool_recycle=1800, future=True)
    _ping_idle_connections(engine)
    return engine


# Neon closes connections when it suspends (5 min without a query). `pool_pre_ping` would test
# the connection before every request, one round trip each time; only idle ones need it.
PING_AFTER_IDLE_SECONDS = 60


def _ping_idle_connections(engine) -> None:
    @event.listens_for(engine, "checkin")
    def _checkin(_connection, record) -> None:
        record.info["idle_since"] = time.monotonic()

    @event.listens_for(engine, "checkout")
    def _checkout(connection, record, _proxy) -> None:
        idle_since = record.info.get("idle_since")
        if idle_since is None or time.monotonic() - idle_since < PING_AFTER_IDLE_SECONDS:
            return
        try:
            if not engine.dialect.do_ping(connection):
                raise DisconnectionError
        except engine.dialect.loaded_dbapi.Error as exc:
            raise DisconnectionError from exc  # SQLAlchemy opens a new one


engine = _build_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


def get_db() -> Iterator[Session]:
    """FastAPI dependency yielding a request-scoped SQLAlchemy session."""
    session = SessionLocal()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def release(db: Session) -> None:
    """Commits and gives the connection back to the pool, before something slow (an answer of
    Claude, an e-mail). Loaded objects stay readable; the next query takes a connection again."""
    db.expire_on_commit = False
    try:
        db.commit()
    finally:
        db.expire_on_commit = True


__all__ = ["SessionLocal", "engine", "get_db", "release"]
