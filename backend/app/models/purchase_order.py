from __future__ import annotations
import uuid
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING
from sqlalchemy import DateTime, Enum, ForeignKey, Numeric, String, Sequence
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base_class import BaseModel, Base
from app.models.enums import PurchaseOrderStatus

if TYPE_CHECKING:
    from app.models.tenant import Tenant
    from app.models.supplier import Supplier
    from app.models.purchase_order_item import PurchaseOrderItem
    from app.models.inventory_transaction import InventoryTransaction

# Define the sequence for generating sequential human-readable PO numbers
po_number_seq = Sequence("purchase_order_number_seq", metadata=Base.metadata)


class PurchaseOrder(BaseModel):
    """
    PurchaseOrder represents a procurement order placed with a Supplier.
    It is tenant-scoped and contains multiple PurchaseOrderItems.
    """
    tenant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("tenants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    supplier_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("suppliers.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    status: Mapped[PurchaseOrderStatus] = mapped_column(
        Enum(PurchaseOrderStatus, name="purchase_order_status"),
        nullable=False,
        default=PurchaseOrderStatus.PENDING,
    )
    total_amount: Mapped[Decimal] = mapped_column(
        Numeric(precision=12, scale=2),
        nullable=False,
    )
    po_number: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        unique=True,
        index=True,
    )
    received_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    # Relationships
    tenant: Mapped["Tenant"] = relationship(  # noqa: F821
        "Tenant", back_populates="purchase_orders"
    )
    supplier: Mapped["Supplier"] = relationship(  # noqa: F821
        "Supplier", back_populates="purchase_orders"
    )
    items: Mapped[list["PurchaseOrderItem"]] = relationship(  # noqa: F821
        "PurchaseOrderItem",
        back_populates="purchase_order",
        cascade="all, delete-orphan",
    )
    inventory_transactions: Mapped[list["InventoryTransaction"]] = relationship(  # noqa: F821
        "InventoryTransaction",
        back_populates="purchase_order",
    )

