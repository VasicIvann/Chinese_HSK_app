"""Saved (starred) vocabulary words.

Revision ID: 0012_saved_words
Revises: 0011_generated_language
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "0012_saved_words"
down_revision = "0011_generated_language"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "saved_words",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("entry_id", sa.Integer(), sa.ForeignKey("entries.id", ondelete="CASCADE"), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("user_id", "entry_id", name="uq_saved_words_user_entry"),
    )
    op.create_index("ix_saved_words_id", "saved_words", ["id"])
    op.create_index("ix_saved_words_user_id", "saved_words", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_saved_words_user_id", table_name="saved_words")
    op.drop_index("ix_saved_words_id", table_name="saved_words")
    op.drop_table("saved_words")
