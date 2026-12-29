"""Achievements: one row per tier reached by a user.

Revision ID: 0019_achievements
Revises: 0018_nickname_prompt
"""

from __future__ import annotations

import sqlalchemy as sa

from alembic import op

revision = "0019_achievements"
down_revision = "0018_nickname_prompt"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # No backfill: past practice is counted the first time the account opens the app.
    op.create_table(
        "user_achievements",
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("key", sa.String(length=20), primary_key=True),
        sa.Column("tier", sa.Integer(), primary_key=True, autoincrement=False),
        sa.Column("unlocked_at", sa.DateTime(), nullable=False),
        sa.Column("seen", sa.Boolean(), nullable=False, server_default=sa.false()),
    )


def downgrade() -> None:
    op.drop_table("user_achievements")
