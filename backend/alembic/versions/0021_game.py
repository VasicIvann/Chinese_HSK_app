"""Coins, chests, cards and collected rewards.

Revision ID: 0021_game
Revises: 0020_visits_feedback
"""

from __future__ import annotations

import sqlalchemy as sa

from alembic import op

revision = "0021_game"
down_revision = "0020_visits_feedback"
branch_labels = None
depends_on = None


def _user_id() -> sa.Column:
    return sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)


def upgrade() -> None:
    # No backfill: a wallet is created, with its welcome gift, the first time an account needs one.
    op.create_table(
        "user_wallets",
        _user_id(),
        sa.Column("coins", sa.Integer(), nullable=False),
        sa.Column("xp_counted", sa.Integer(), nullable=False),
        sa.Column("since_epic", sa.Integer(), nullable=False),
        sa.Column("since_legendary", sa.Integer(), nullable=False),
        sa.Column("chests_opened", sa.Integer(), nullable=False),
        sa.Column("waiting", sa.Integer(), nullable=False),
        sa.Column("showcase", sa.String(length=40), nullable=True),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    )
    op.create_table(
        "user_chests",
        _user_id(),
        sa.Column("kind", sa.String(length=16), primary_key=True),
        sa.Column("count", sa.Integer(), nullable=False),
    )
    op.create_table(
        "user_cards",
        _user_id(),
        sa.Column("card_key", sa.String(length=40), primary_key=True),
        sa.Column("level", sa.Integer(), nullable=False),
        sa.Column("copies", sa.Integer(), nullable=False),
        sa.Column("found_at", sa.DateTime(), nullable=False),
    )
    op.create_table(
        "user_claims",
        _user_id(),
        sa.Column("key", sa.String(length=64), primary_key=True),
        sa.Column("claimed_at", sa.DateTime(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("user_claims")
    op.drop_table("user_cards")
    op.drop_table("user_chests")
    op.drop_table("user_wallets")
