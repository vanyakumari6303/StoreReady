from __future__ import annotations
import uuid
from typing import TYPE_CHECKING
from sqlalchemy import ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base_class import BaseModel

if TYPE_CHECKING:
    from app.models.cart_item import CartItem


class Cart(BaseModel):
    """
    Cart represents a user's active shopping cart in a specific tenant.
    """
    __tablename__ = "carts"
    __table_args__ = (
        UniqueConstraint("tenant_id", "user_id", name="uq_cart_tenant_user"),
    )

    tenant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("tenants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    customer_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("customers.id", ondelete="SET NULL"),
        nullable=True,
    )

    # Relationships
    items: Mapped[list["CartItem"]] = relationship(  # noqa: F821
        "CartItem", back_populates="cart", cascade="all, delete-orphan"
    )

