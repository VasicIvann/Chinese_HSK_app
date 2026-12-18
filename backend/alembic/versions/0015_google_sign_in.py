"""Sign in with Google: password becomes optional, Google account identifier.

Revision ID: 0015_google_sign_in
Revises: 0014_email_verification
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "0015_google_sign_in"
down_revision = "0014_email_verification"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.alter_column("password_hash", existing_type=sa.String(length=255), nullable=True)
        batch.add_column(sa.Column("google_sub", sa.String(length=255), nullable=True))
        batch.create_unique_constraint("uq_users_google_sub", ["google_sub"])


def downgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.drop_constraint("uq_users_google_sub", type_="unique")
        batch.drop_column("google_sub")
        batch.alter_column("password_hash", existing_type=sa.String(length=255), nullable=False)
