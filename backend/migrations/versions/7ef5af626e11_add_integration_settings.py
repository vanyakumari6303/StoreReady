"""add_integration_settings

Revision ID: 7ef5af626e11
Revises: a3a4a5a6a7a8
Create Date: 2026-07-14 16:25:58.919344

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7ef5af626e11'
down_revision: Union[str, None] = 'a3a4a5a6a7a8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'integration_settings',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('tenant_id', sa.UUID(), nullable=False),
        sa.Column('provider', sa.String(length=50), nullable=False),
        sa.Column('encrypted_credentials', sa.Text(), nullable=False),
        sa.Column('webhook_secret', sa.Text(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['tenant_id'], ['tenants.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('tenant_id', 'provider', name='uq_tenant_provider')
    )
    op.create_index('idx_integration_settings_tenant', 'integration_settings', ['tenant_id'], unique=False)
    op.create_index('idx_integration_settings_provider', 'integration_settings', ['provider'], unique=False)


def downgrade() -> None:
    op.drop_index('idx_integration_settings_provider', table_name='integration_settings')
    op.drop_index('idx_integration_settings_tenant', table_name='integration_settings')
    op.drop_table('integration_settings')
