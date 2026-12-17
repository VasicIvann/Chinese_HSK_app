"""Content error reports ("report an error" on exercise questions).

Revision ID: 0013_content_reports
Revises: 0012_saved_words
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "0013_content_reports"
down_revision = "0012_saved_words"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "content_reports",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("item_id", sa.String(length=128), nullable=False),
        sa.Column("section", sa.String(length=32), nullable=False),
        sa.Column("reason", sa.String(length=32), nullable=False),
        sa.Column("comment", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("resolved", sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    op.create_index("ix_content_reports_id", "content_reports", ["id"])
    op.create_index("ix_content_reports_user_id", "content_reports", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_content_reports_user_id", table_name="content_reports")
    op.drop_index("ix_content_reports_id", table_name="content_reports")
    op.drop_table("content_reports")
