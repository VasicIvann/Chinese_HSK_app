"""XP, ranks and streaks: daily activity and progress tables, filled from the history.

Past activity is counted in UTC days (time zones were not known before). The rules come from
app/services/progress_service.py (pure functions only).

Revision ID: 0016_progress
Revises: 0015_google_sign_in
"""

from __future__ import annotations

import random
from collections import defaultdict
from datetime import date, datetime

import sqlalchemy as sa
from alembic import op

revision = "0016_progress"
down_revision = "0015_google_sign_in"
branch_labels = None
depends_on = None

_ANIMALS = ["Panda", "Crane", "Lotus", "Bamboo", "Tiger", "Koi", "Phoenix", "Lantern", "Jade", "Plum"]


def _day(value) -> date:
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    return datetime.fromisoformat(str(value)[:19]).date()


def upgrade() -> None:
    op.create_table(
        "user_daily_activity",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("day", sa.Date(), nullable=False),
        sa.Column("xp", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("actions", sa.Integer(), nullable=False, server_default="0"),
        sa.UniqueConstraint("user_id", "day", name="uq_user_daily_activity_user_day"),
    )
    op.create_index("ix_user_daily_activity_id", "user_daily_activity", ["id"])
    op.create_index("ix_user_daily_activity_user_id", "user_daily_activity", ["user_id"])
    op.create_table(
        "user_progress",
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("xp", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("streak", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("best_streak", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("freezes", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("last_active_day", sa.Date(), nullable=True),
        sa.Column("nickname", sa.String(20), nullable=False),
        sa.Column("nickname_key", sa.String(20), nullable=False, unique=True),
        sa.Column("hidden", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("timezone", sa.String(64), nullable=False, server_default="UTC"),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_user_progress_xp", "user_progress", ["xp"])
    _backfill()


def _backfill() -> None:
    from app.services.progress_service import DRAWING_XP, answer_xp, expression_xp, replay, set_xp

    bind = op.get_bind()
    days: dict[int, dict[date, list[int]]] = defaultdict(lambda: defaultdict(lambda: [0, 0]))

    def add(user_id: int, when, xp: int) -> None:
        if xp > 0:
            cell = days[user_id][_day(when)]
            cell[0] += xp
            cell[1] += 1

    for user_id, rating, when in bind.execute(sa.text("SELECT user_id, rating, reviewed_at FROM review_log")):
        add(user_id, when, answer_xp(int(rating) >= 2))
    for user_id, score, total, when in bind.execute(
        sa.text("SELECT user_id, score, total, created_at FROM exercise_results")
    ):
        add(user_id, when, set_xp(int(score), int(total)))
    for user_id, score, when in bind.execute(sa.text("SELECT user_id, score, created_at FROM expression_attempts")):
        add(user_id, when, expression_xp(score))
    for user_id, when in bind.execute(sa.text("SELECT user_id, created_at FROM word_drawings")):
        add(user_id, when, DRAWING_XP)

    activity = sa.table(
        "user_daily_activity",
        sa.column("user_id", sa.Integer),
        sa.column("day", sa.Date),
        sa.column("xp", sa.Integer),
        sa.column("actions", sa.Integer),
    )
    progress = sa.table(
        "user_progress",
        sa.column("user_id", sa.Integer),
        sa.column("xp", sa.Integer),
        sa.column("streak", sa.Integer),
        sa.column("best_streak", sa.Integer),
        sa.column("freezes", sa.Integer),
        sa.column("last_active_day", sa.Date),
        sa.column("nickname", sa.String),
        sa.column("nickname_key", sa.String),
        sa.column("hidden", sa.Boolean),
        sa.column("timezone", sa.String),
    )
    rng = random.Random(20261218)
    used: set[str] = set()
    for (user_id,) in bind.execute(sa.text("SELECT id FROM users ORDER BY id")):
        user_days = sorted(days.get(user_id, {}).items())
        if user_days:
            op.bulk_insert(
                activity, [{"user_id": user_id, "day": d, "xp": xp, "actions": n} for d, (xp, n) in user_days]
            )
        totals = replay([(d, xp) for d, (xp, _) in user_days])
        name = f"{rng.choice(_ANIMALS)} {rng.randint(1000, 9999)}"
        while name.lower() in used:
            name = f"{rng.choice(_ANIMALS)} {rng.randint(1000, 9999)}"
        used.add(name.lower())
        op.bulk_insert(
            progress,
            [
                {
                    "user_id": user_id,
                    "xp": totals.xp,
                    "streak": totals.streak,
                    "best_streak": totals.best_streak,
                    "freezes": totals.freezes,
                    "last_active_day": totals.last_active_day,
                    "nickname": name,
                    "nickname_key": name.lower(),
                    "hidden": False,
                    "timezone": "UTC",
                }
            ],
        )


def downgrade() -> None:
    op.drop_index("ix_user_progress_xp", table_name="user_progress")
    op.drop_table("user_progress")
    op.drop_index("ix_user_daily_activity_user_id", table_name="user_daily_activity")
    op.drop_index("ix_user_daily_activity_id", table_name="user_daily_activity")
    op.drop_table("user_daily_activity")
