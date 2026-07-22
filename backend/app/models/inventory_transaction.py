from __future__ import annotations
import uuid
from typing import TYPE_CHECKING
from sqlalchemy import CheckConstraint, Enum, ForeignKey, Integer, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base_class import BaseModel
from app.models.enums import TransactionType

if TYPE_CHECKING:
    from app.models.tenant import Tenant
    from app.models.product import Product
    from app.models.purchase_order import PurchaseOrder
    from app.models.sales_order import SalesOrder


class InventoryTransaction(BaseModel):
    """
    Records a stock movement (IN or OUT) against a Product.
    Each transaction is tenant-scoped and atomically adjusts Product.stock_quantity.
    """
    __table_args__ = (
        CheckConstraint("quantity > 0", name="ck_inventory_transactions_quantity_positive"),
    )

    tenant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("tenants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    product_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("products.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    transaction_type: Mapped[str] = mapped_column(
        Enum(TransactionType, name="transaction_type"),
        nullable=False,
    )
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    notes: Mapped[str] = mapped_column(Text, nullable=True)
    purchase_order_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("purchase_orders.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    sales_order_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("sales_orders.id", ondelete="RESTRICT"),
        nullable=True,
        index=True,
    )

    # Relationships
    tenant: Mapped["Tenant"] = relationship("Tenant")  # noqa: F821
    product: Mapped["Product"] = relationship(  # noqa: F821
        "Product", back_populates="inventory_transactions"
    )
    purchase_order: Mapped["PurchaseOrder"] = relationship(  # noqa: F821
        "PurchaseOrder", back_populates="inventory_transactions"
    )
    sales_order: Mapped["SalesOrder"] = relationship(  # noqa: F821
        "SalesOrder", back_populates="inventory_transactions"
    )

