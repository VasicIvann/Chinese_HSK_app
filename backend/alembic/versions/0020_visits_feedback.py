"""Anonymous visit counters and site feedback.

Revision ID: 0020_visits_feedback
Revises: 0019_achievements
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "0020_visits_feedback"
down_revision = "0019_achievements"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "site_counters",
        sa.Column("day", sa.Date(), primary_key=True),
        sa.Column("metric", sa.String(length=16), primary_key=True),
        sa.Column("key", sa.String(length=96), primary_key=True),
        sa.Column("count", sa.Integer(), nullable=False),
    )
    op.create_table(
        "feedback",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=True),
        sa.Column("kind", sa.String(length=16), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=True),
        sa.Column("page", sa.String(length=96), nullable=False),
        sa.Column("language", sa.String(length=2), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("resolved", sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    op.create_index("ix_feedback_id", "feedback", ["id"])
    op.create_index("ix_feedback_user_id", "feedback", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_feedback_user_id", table_name="feedback")
    op.drop_index("ix_feedback_id", table_name="feedback")
    op.drop_table("feedback")
    op.drop_table("site_counters")
