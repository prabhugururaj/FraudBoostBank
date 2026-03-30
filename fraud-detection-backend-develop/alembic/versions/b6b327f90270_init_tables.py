"""create_init_tables

Revision ID: b6b327f90270
Revises: 
Create Date: 2025-02-18 08:19:18.095320

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b6b327f90270'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), autoincrement=True, primary_key=True),
        sa.Column("email", sa.VARCHAR(length=320), nullable=False),
        sa.Column("username", sa.VARCHAR(length=320), nullable=False),
        sa.Column("password", sa.VARCHAR(length=255), nullable=False),
        sa.Column("role", sa.VARCHAR(length=10), nullable=False),
        sa.Column("created_at", sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.TIMESTAMP(timezone=True), nullable=False, server_default=sa.text("now()")),
    )

def downgrade() -> None:
    op.drop_table("users")
