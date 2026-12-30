"""Coins offered from one learner to another, or by the site.

Revision ID: 0023_gifts
Revises: 0022_reminders
"""

from __future__ import annotations

import sqlalchemy as sa

from alembic import op

revision = "0023_gifts"
down_revision = "0022_reminders"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "gifts",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("sender_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("from_site", sa.Boolean(), nullable=False),
        sa.Column("coins", sa.Integer(), nullable=False),
        sa.Column("message", sa.String(length=200), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("opened_at", sa.DateTime(), nullable=True),
        sa.Column("reported_at", sa.DateTime(), nullable=True),
    )
    op.create_index("ix_gifts_user_opened", "gifts", ["user_id", "opened_at"])
    op.create_index("ix_gifts_sender_created", "gifts", ["sender_id", "created_at"])


def downgrade() -> None:
    op.drop_table("gifts")
