from __future__ import annotations
import uuid
from typing import TYPE_CHECKING
from sqlalchemy import Enum, ForeignKey, String, Text, JSON
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base_class import BaseModel
from app.models.enums import StoreStatus

if TYPE_CHECKING:
    from app.models.tenant import Tenant


class Store(BaseModel):
    """
    Store represents a shop created by a Tenant on StoreReady.
    Each tenant may have one or more stores.
    """
    tenant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("tenants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    store_name: Mapped[str] = mapped_column(String(255), nullable=False)
    store_slug: Mapped[str] = mapped_column(
        String(255), nullable=False, unique=True, index=True
    )
    category: Mapped[str] = mapped_column(String(100), nullable=True)
    logo_url: Mapped[str] = mapped_column(String(500), nullable=True)
    description: Mapped[str] = mapped_column(Text, nullable=True)
    whatsapp_number: Mapped[str] = mapped_column(String(30), nullable=True)
    
    # WhatsApp Cloud API Configuration
    whatsapp_cloud_api_token: Mapped[str | None] = mapped_column(String(500), nullable=True)
    whatsapp_cloud_phone_number_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    whatsapp_webhook_verify_token: Mapped[str | None] = mapped_column(String(255), nullable=True)
    whatsapp_business_account_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    whatsapp_config: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    
    # Marketplace Integration Configuration
    # FlavoursOfIndia
    foi_api_key: Mapped[str | None] = mapped_column(String(500), nullable=True)
    foi_merchant_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    foi_api_base_url: Mapped[str | None] = mapped_column(String(255), nullable=True)
    
    # UnityKart
    unitykart_api_token: Mapped[str | None] = mapped_column(String(500), nullable=True)
    unitykart_merchant_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    unitykart_api_base_url: Mapped[str | None] = mapped_column(String(255), nullable=True)
    
    # Generic marketplace config
    marketplace_config: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    
    status: Mapped[str] = mapped_column(
        Enum(StoreStatus, name="store_status"),
        nullable=False,
        default=StoreStatus.ACTIVE,
    )

    # Relationships
    tenant: Mapped["Tenant"] = relationship(  # noqa: F821
        "Tenant", back_populates="stores"
    )

