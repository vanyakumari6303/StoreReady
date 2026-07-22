"""add payment lookup indexes

Revision ID: a2a3a4a5a6a7
Revises: a1a2a3a4a5a6
Create Date: 2026-06-15 11:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'a2a3a4a5a6a7'
down_revision: Union[str, None] = 'a1a2a3a4a5a6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    op.create_index(
        'ix_payments_provider_order_id',
        'payments',
        ['provider_order_id'],
        unique=False
    )
    op.create_index(
        'ix_payments_provider_payment_id',
        'payments',
        ['provider_payment_id'],
        unique=False
    )

def downgrade() -> None:
    op.drop_index('ix_payments_provider_payment_id', table_name='payments')
    op.drop_index('ix_payments_provider_order_id', table_name='payments')
