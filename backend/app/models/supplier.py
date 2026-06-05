from sqlalchemy import Boolean, String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base_class import BaseModel


class Supplier(BaseModel):
    """
    Supplier represents a product supplier on the platform.
    Suppliers are global (not tenant-scoped) and can be verified by admins.
    """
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
    products: Mapped[list["Product"]] = relationship(  # noqa: F821
        "Product", back_populates="supplier", cascade="all, delete-orphan"
    )
