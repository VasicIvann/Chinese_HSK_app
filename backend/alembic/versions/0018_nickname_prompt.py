"""Nickname pop-up: whether the user chose a nickname, or asked not to be asked again.

Revision ID: 0018_nickname_prompt
Revises: 0017_avatars
"""

from __future__ import annotations

import re

import sqlalchemy as sa

from alembic import op

# Nicknames given automatically (0016 backfill and progress_service): "Panda 1234", "Learner 123456".
_GENERATED = re.compile(
    r"^(Panda|Crane|Lotus|Bamboo|Tiger|Koi|Phoenix|Lantern|Jade|Plum) \d{4}$|^Learner \d{6}$"
)

revision = "0018_nickname_prompt"
down_revision = "0017_avatars"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("user_progress", sa.Column("nickname_chosen", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.add_column(
        "user_progress", sa.Column("nickname_prompt_off", sa.Boolean(), nullable=False, server_default=sa.false())
    )
    # Accounts that already changed their nickname on the Account page are not asked again.
    bind = op.get_bind()
    table = sa.table("user_progress", sa.column("user_id", sa.Integer), sa.column("nickname", sa.String),
                     sa.column("nickname_chosen", sa.Boolean))
    chosen = [uid for uid, name in bind.execute(sa.select(table.c.user_id, table.c.nickname)) if not _GENERATED.match(name)]
    for start in range(0, len(chosen), 500):
        bind.execute(
            sa.update(table).where(table.c.user_id.in_(chosen[start : start + 500])).values(nickname_chosen=True)
        )


def downgrade() -> None:
    with op.batch_alter_table("user_progress") as batch:
        batch.drop_column("nickname_prompt_off")
        batch.drop_column("nickname_chosen")
