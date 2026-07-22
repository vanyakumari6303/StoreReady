from __future__ import annotations
import enum
from typing import TYPE_CHECKING
from sqlalchemy import Boolean, Enum, String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base_class import BaseModel

if TYPE_CHECKING:
    from app.models.user import User
    from app.models.store import Store
    from app.models.product import Product
    from app.models.supplier import Supplier
    from app.models.purchase_order import PurchaseOrder
    from app.models.customer import Customer
    from app.models.sales_order import SalesOrder
    from app.models.audit_log import AuditLog
    from app.models.alert import Alert
    from app.models.integration_settings import IntegrationSettings
    from app.models.settlement import Settlement


class TenantCategory(str, enum.Enum):
    FASHION = "FASHION"
    ELECTRONICS = "ELECTRONICS"
    FOOD = "FOOD"
    BEAUTY = "BEAUTY"
    HOME = "HOME"
    SPORTS = "SPORTS"
    OTHER = "OTHER"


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
    purchase_orders: Mapped[list["PurchaseOrder"]] = relationship(  # noqa: F821
        "PurchaseOrder", back_populates="tenant", cascade="all, delete-orphan"
    )
    customers: Mapped[list["Customer"]] = relationship(  # noqa: F821
        "Customer", back_populates="tenant", cascade="all, delete-orphan"
    )
    sales_orders: Mapped[list["SalesOrder"]] = relationship(  # noqa: F821
        "SalesOrder", back_populates="tenant", cascade="all, delete-orphan"
    )
    audit_logs: Mapped[list["AuditLog"]] = relationship(  # noqa: F821
        "AuditLog", back_populates="tenant", cascade="all, delete-orphan"
    )
    alerts: Mapped[list["Alert"]] = relationship(  # noqa: F821
        "Alert", back_populates="tenant", cascade="all, delete-orphan"
    )
    integration_settings: Mapped[list["IntegrationSettings"]] = relationship(  # noqa: F821
        "IntegrationSettings", back_populates="tenant", cascade="all, delete-orphan"
    )
    settlements: Mapped[list["Settlement"]] = relationship(  # noqa: F821
        "Settlement", back_populates="tenant", cascade="all, delete-orphan"
    )

