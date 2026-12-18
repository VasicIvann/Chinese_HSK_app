"""E-mail verification date on users.

Accounts created before this migration are considered verified (they were created before
verification existed, and nothing can be sent to them retroactively without annoying them).

Revision ID: 0014_email_verification
Revises: 0013_content_reports
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "0014_email_verification"
down_revision = "0013_content_reports"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("email_verified_at", sa.DateTime(), nullable=True))
    op.execute("UPDATE users SET email_verified_at = created_at")


def downgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.drop_column("email_verified_at")
