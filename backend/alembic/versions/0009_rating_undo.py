"""Add user_vocab_mastery.previous_state: the word's state before its last rating,
so the quiz can correct a mis-click on the previous card.

Idempotent: skips the column when it already exists.

Revision ID: 0009_rating_undo
Revises: 0008_exercises
Create Date: 2026-12-03

"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op


revision: str = "0009_rating_undo"
down_revision = "0008_exercises"
branch_labels = None
depends_on = None


def upgrade() -> None:
    columns = {c["name"] for c in sa.inspect(op.get_bind()).get_columns("user_vocab_mastery")}
    if "previous_state" not in columns:
        op.add_column("user_vocab_mastery", sa.Column("previous_state", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("user_vocab_mastery", "previous_state")
