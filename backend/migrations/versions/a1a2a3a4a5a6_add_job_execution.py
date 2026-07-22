"""add_job_execution

Revision ID: a1a2a3a4a5a6
Revises: 9f9b9c9d9e9f
Create Date: 2026-06-09 16:30:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'a1a2a3a4a5a6'
down_revision: Union[str, None] = '9f9b9c9d9e9f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Create job_execution_history table
    op.create_table(
        'job_execution_history',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('job_name', sa.String(length=255), nullable=False),
        sa.Column('tenant_id', sa.UUID(), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('metadata_json', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['tenant_id'], ['tenants.id'], ondelete='CASCADE'),
    )
    # 2. Create indexes
    op.create_index('idx_job_execution_job_name', 'job_execution_history', ['job_name'], unique=False)
    op.create_index('idx_job_execution_tenant_id', 'job_execution_history', ['tenant_id'], unique=False)
    op.create_index('idx_job_execution_status', 'job_execution_history', ['status'], unique=False)


def downgrade() -> None:
    # 1. Drop indexes
    op.drop_index('idx_job_execution_status', table_name='job_execution_history')
    op.drop_index('idx_job_execution_tenant_id', table_name='job_execution_history')
    op.drop_index('idx_job_execution_job_name', table_name='job_execution_history')
    # 2. Drop table
    op.drop_table('job_execution_history')
