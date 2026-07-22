from __future__ import annotations
import uuid
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING
from sqlalchemy import DateTime, Enum, ForeignKey, Numeric, String, Sequence
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base_class import BaseModel, Base
from app.models.enums import SalesOrderStatus

if TYPE_CHECKING:
    from app.models.tenant import Tenant
    from app.models.customer import Customer
    from app.models.sales_order_item import SalesOrderItem
    from app.models.inventory_transaction import InventoryTransaction
    from app.models.payment import Payment
    from app.models.shipment import Shipment

# Define the sequence for generating sequential human-readable SO numbers
so_number_seq = Sequence("sales_order_number_seq", metadata=Base.metadata)


class SalesOrder(BaseModel):
    """
    SalesOrder represents an outgoing sales transaction.
    It is tenant-scoped, tracks financial amounts, and has items and inventory transactions.
    """
    tenant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("tenants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    customer_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("customers.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    status: Mapped[SalesOrderStatus] = mapped_column(
        Enum(SalesOrderStatus, name="sales_order_status"),
        nullable=False,
        default=SalesOrderStatus.PENDING,
    )
    subtotal_amount: Mapped[Decimal] = mapped_column(
        Numeric(precision=12, scale=2),
        nullable=False,
    )
    tax_amount: Mapped[Decimal] = mapped_column(
        Numeric(precision=12, scale=2),
        nullable=False,
        default=Decimal("0.00"),
    )
    discount_amount: Mapped[Decimal] = mapped_column(
        Numeric(precision=12, scale=2),
        nullable=False,
        default=Decimal("0.00"),
    )
    total_amount: Mapped[Decimal] = mapped_column(
        Numeric(precision=12, scale=2),
        nullable=False,
    )
    order_number: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        unique=True,
        index=True,
    )
    completed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    processing_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    packed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    shipped_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    delivered_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    # Relationships
    tenant: Mapped["Tenant"] = relationship(  # noqa: F821
        "Tenant", back_populates="sales_orders"
    )
    customer: Mapped["Customer"] = relationship(  # noqa: F821
        "Customer", back_populates="sales_orders"
    )
    items: Mapped[list["SalesOrderItem"]] = relationship(  # noqa: F821
        "SalesOrderItem",
        back_populates="sales_order",
        cascade="all, delete-orphan",
    )
    inventory_transactions: Mapped[list["InventoryTransaction"]] = relationship(  # noqa: F821
        "InventoryTransaction",
        back_populates="sales_order",
        passive_deletes=True,
    )
    payment: Mapped["Payment"] = relationship(  # noqa: F821
        "Payment",
        back_populates="sales_order",
        cascade="all, delete-orphan",
        uselist=False,
    )
    shipment: Mapped["Shipment"] = relationship(  # noqa: F821
        "Shipment",
        back_populates="sales_order",
        cascade="all, delete-orphan",
        uselist=False,
    )


