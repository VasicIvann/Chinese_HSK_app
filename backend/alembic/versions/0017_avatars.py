"""Profile pictures: one re-encoded WebP per user, served by a random token.

Revision ID: 0017_avatars
Revises: 0016_progress
"""

from __future__ import annotations

import sqlalchemy as sa

from alembic import op

revision = "0017_avatars"
down_revision = "0016_progress"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "user_avatars",
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("token", sa.String(length=32), nullable=False, unique=True),
        sa.Column("data", sa.LargeBinary(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("user_avatars")
