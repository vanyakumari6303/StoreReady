from __future__ import annotations
import uuid
from decimal import Decimal
from typing import TYPE_CHECKING
from sqlalchemy import CheckConstraint, ForeignKey, Integer, Numeric
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base_class import BaseModel

if TYPE_CHECKING:
    from app.models.sales_order import SalesOrder
    from app.models.product import Product


class SalesOrderItem(BaseModel):
    """
    SalesOrderItem represents a single line item inside a SalesOrder.
    Tracks product, quantity sold, and unit price.
    """
    __table_args__ = (
        CheckConstraint("quantity > 0", name="ck_sales_order_items_quantity_positive"),
        CheckConstraint("unit_price > 0", name="ck_sales_order_items_unit_price_positive"),
    )

    sales_order_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("sales_orders.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    product_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("products.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    quantity: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )
    unit_price: Mapped[Decimal] = mapped_column(
        Numeric(precision=12, scale=2),
        nullable=False,
    )

# Relationships
    sales_order: Mapped["SalesOrder"] = relationship(  # noqa: F821
        "SalesOrder",
        back_populates="items",
    )
    product: Mapped["Product"] = relationship(  # noqa: F821
        "Product",
    )

    @property
    def line_total(self) -> Decimal:
        return self.unit_price * self.quantity

