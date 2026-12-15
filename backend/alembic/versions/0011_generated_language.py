"""Language of Claude-generated content (exercises, measure-word sentences, examples).

Existing rows were all written in French.

Revision ID: 0011_generated_language
Revises: 0010_english_meanings
"""

from __future__ import annotations

import sqlalchemy as sa

from alembic import op

revision = "0011_generated_language"
down_revision = "0010_english_meanings"
branch_labels = None
depends_on = None

TABLES = ("generated_exercises", "word_examples")


def upgrade() -> None:
    for table in TABLES:
        with op.batch_alter_table(table) as batch:
            batch.add_column(sa.Column("language", sa.String(2), nullable=False, server_default="fr"))


def downgrade() -> None:
    for table in TABLES:
        with op.batch_alter_table(table) as batch:
            batch.drop_column("language")
