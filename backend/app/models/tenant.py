import enum
from sqlalchemy import Boolean, Enum, String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base_class import BaseModel


class TenantCategory(str, enum.Enum):
    FASHION = "fashion"
    ELECTRONICS = "electronics"
    FOOD = "food"
    BEAUTY = "beauty"
    HOME = "home"
    SPORTS = "sports"
    OTHER = "other"


class Tenant(BaseModel):
    """
    Tenant represents a registered business on the StoreReady platform.
    Each tenant is isolated and owns its own users, stores, and products.
    """
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    slug: Mapped[str] = mapped_column(
        String(255), nullable=False, unique=True, index=True
    )
    category: Mapped[str] = mapped_column(
        Enum(TenantCategory, name="tenant_category"),
        nullable=False,
        default=TenantCategory.OTHER,
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, default=True, nullable=False
    )

    # Relationships
    users: Mapped[list["User"]] = relationship(  # noqa: F821
        "User", back_populates="tenant", cascade="all, delete-orphan"
    )
    stores: Mapped[list["Store"]] = relationship(  # noqa: F821
        "Store", back_populates="tenant", cascade="all, delete-orphan"
    )
    products: Mapped[list["Product"]] = relationship(  # noqa: F821
        "Product", back_populates="tenant", cascade="all, delete-orphan"
    )
    suppliers: Mapped[list["Supplier"]] = relationship(  # noqa: F821
        "Supplier", back_populates="tenant", cascade="all, delete-orphan"
    )
