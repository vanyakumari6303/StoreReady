"""add_shipments_and_shipment_events
 
Revision ID: 8f8b8c8d8e8f
Revises: 5c6b9d8e7f0a
Create Date: 2026-06-09 11:55:00.000000
 
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '8f8b8c8d8e8f'
down_revision: Union[str, None] = '5c6b9d8e7f0a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # 1. Create shipments table
    op.create_table(
        'shipments',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('tenant_id', sa.UUID(), nullable=False),
        sa.Column('sales_order_id', sa.UUID(), nullable=False),
        sa.Column('provider', sa.String(length=50), nullable=False, server_default='custom'),
        sa.Column('tracking_number', sa.String(length=100), nullable=True),
        sa.Column('tracking_url', sa.String(length=255), nullable=True),
        sa.Column('carrier_service', sa.String(length=100), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='pending'),
        sa.Column('estimated_delivery_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('shipped_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('delivered_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('recipient_name', sa.String(length=100), nullable=False),
        sa.Column('shipping_address', sa.Text(), nullable=False),
        sa.Column('metadata_json', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['sales_order_id'], ['sales_orders.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['tenant_id'], ['tenants.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('sales_order_id')
    )
    op.create_index('idx_shipments_tenant', 'shipments', ['tenant_id'], unique=False)
    op.create_index('idx_shipments_provider_tracking', 'shipments', ['provider', 'tracking_number'], unique=False)

    # 2. Create shipment_events table
    op.create_table(
        'shipment_events',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('shipment_id', sa.UUID(), nullable=False),
        sa.Column('status', sa.String(length=50), nullable=False),
        sa.Column('location', sa.String(length=150), nullable=True),
        sa.Column('description', sa.String(length=255), nullable=False),
        sa.Column('timestamp', sa.DateTime(timezone=True), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['shipment_id'], ['shipments.id'], ondelete='CASCADE')
    )
    op.create_index('idx_shipment_events_shipment', 'shipment_events', ['shipment_id'], unique=False)

def downgrade() -> None:
    op.drop_index('idx_shipment_events_shipment', table_name='shipment_events')
    op.drop_table('shipment_events')
    op.drop_index('idx_shipments_provider_tracking', table_name='shipments')
    op.drop_index('idx_shipments_tenant', table_name='shipments')
    op.drop_table('shipments')
