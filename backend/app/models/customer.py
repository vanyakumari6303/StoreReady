from __future__ import annotations
import uuid
from typing import TYPE_CHECKING
from sqlalchemy import Boolean, ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base_class import BaseModel

if TYPE_CHECKING:
    from app.models.tenant import Tenant
    from app.models.sales_order import SalesOrder
    from app.models.user import User


class Customer(BaseModel):
    """
    Customer represents a business customer on the platform.
    Customers are tenant-scoped, support soft-delete via is_active,
    and have a tenant-unique email address constraint.
    """
    __table_args__ = (
        UniqueConstraint("tenant_id", "email", name="uq_customers_tenant_email"),
    )

    tenant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("tenants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=True, index=True)
    phone: Mapped[str] = mapped_column(String(50), nullable=True)
    address: Mapped[str] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Relationships
    tenant: Mapped["Tenant"] = relationship(  # noqa: F821
        "Tenant", back_populates="customers"
    )
    sales_orders: Mapped[list["SalesOrder"]] = relationship(  # noqa: F821
        "SalesOrder", back_populates="customer"
    )
    users: Mapped[list["User"]] = relationship(  # noqa: F821
        "User", back_populates="customer"
    )

