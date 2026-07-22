from __future__ import annotations
import uuid
from decimal import Decimal
from sqlalchemy import ForeignKey, Numeric, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base_class import BaseModel
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.models.product import Product
    from app.models.tenant import Tenant


class ProductAnalytics(BaseModel):
    """
    ProductAnalytics acts as a cached aggregation table for product performance metrics.
    Avoids expensive real-time calculations for catalog search sorting, bestsellers,
    featured lists, and conversion analytics.
    """
    __tablename__ = "product_analytics"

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
        unique=True,
        index=True,
    )
    sales_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    wishlist_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    average_rating: Mapped[Decimal] = mapped_column(Numeric(precision=3, scale=2), default=Decimal("0.00"), nullable=False)
    rating_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    views: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    conversion_rate: Mapped[Decimal] = mapped_column(Numeric(precision=5, scale=2), default=Decimal("0.00"), nullable=False)

    # Relationships
    product: Mapped["Product"] = relationship("Product")
    tenant: Mapped["Tenant"] = relationship("Tenant")
