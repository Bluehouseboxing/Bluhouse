"""expand lead channel enum

Revision ID: df797f943117
Revises: 029af67d51ff
Create Date: 2026-11-04 23:14:02.605210

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'df797f943117'
down_revision: Union[str, None] = '029af67d51ff'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Postgres only supports adding enum values (no safe way to remove one
    # inside a transaction), and each ADD VALUE must run outside the
    # migration's wrapping transaction block.
    with op.get_context().autocommit_block():
        op.execute("ALTER TYPE leadchannel ADD VALUE IF NOT EXISTS 'INSTAGRAM'")
        op.execute("ALTER TYPE leadchannel ADD VALUE IF NOT EXISTS 'REFERIDO'")
        op.execute("ALTER TYPE leadchannel ADD VALUE IF NOT EXISTS 'WALK_IN'")


def downgrade() -> None:
    # Intentionally a no-op: Postgres can't drop enum values without
    # recreating the type, and no data in this migration's lifetime should
    # ever depend on removing them.
    pass
