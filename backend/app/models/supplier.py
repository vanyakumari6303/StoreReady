from __future__ import annotations
import uuid
from typing import TYPE_CHECKING
from sqlalchemy import Boolean, String, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base_class import BaseModel

if TYPE_CHECKING:
    from app.models.tenant import Tenant
    from app.models.product import Product
    from app.models.purchase_order import PurchaseOrder


class Supplier(BaseModel):
    """
    Supplier represents a product supplier on the platform.
    Suppliers are tenant-scoped and managed by tenant owners/managers.
    """
    tenant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("tenants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=True)
    contact_email: Mapped[str] = mapped_column(
        String(255), nullable=True, index=True
    )
    phone: Mapped[str] = mapped_column(String(50), nullable=True)
    is_verified: Mapped[bool] = mapped_column(
        Boolean, default=False, nullable=False
    )

    # Relationships
    tenant: Mapped["Tenant"] = relationship(  # noqa: F821
        "Tenant", back_populates="suppliers"
    )
    products: Mapped[list["Product"]] = relationship(  # noqa: F821
        "Product", back_populates="supplier", cascade="all, delete-orphan"
    )
    purchase_orders: Mapped[list["PurchaseOrder"]] = relationship(  # noqa: F821
        "PurchaseOrder", back_populates="supplier"
    )

