from __future__ import annotations
import uuid
from datetime import datetime
from typing import TYPE_CHECKING
from sqlalchemy import DateTime, Enum, ForeignKey, String, JSON, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base_class import BaseModel
from app.models.enums import CourierProvider, ShipmentStatus

if TYPE_CHECKING:
    from app.models.sales_order import SalesOrder

class Shipment(BaseModel):
    """
    Shipment represents a delivery dispatch record associated with a SalesOrder.
    """
    __tablename__ = "shipments"

    tenant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("tenants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    sales_order_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("sales_orders.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    provider: Mapped[CourierProvider] = mapped_column(
        Enum(CourierProvider, name="courier_provider", native_enum=False),
        nullable=False,
        default=CourierProvider.CUSTOM,
    )
    tracking_number: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )
    tracking_url: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )
    carrier_service: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )
    status: Mapped[ShipmentStatus] = mapped_column(
        Enum(ShipmentStatus, name="shipment_status", native_enum=False),
        nullable=False,
        default=ShipmentStatus.PENDING,
    )
    estimated_delivery_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    shipped_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    delivered_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    recipient_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )
    shipping_address: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )
    metadata_json: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True,
    )

    # Relationships
    sales_order: Mapped["SalesOrder"] = relationship(  # noqa: F821
        "SalesOrder", back_populates="shipment"
    )
    events: Mapped[list["ShipmentEvent"]] = relationship(
        "ShipmentEvent",
        back_populates="shipment",
        cascade="all, delete-orphan",
        order_by="ShipmentEvent.timestamp.asc()",
    )


class ShipmentEvent(BaseModel):
    """
    ShipmentEvent represents a single tracking checkpoint event in a Shipment's lifecycle.
    """
    __tablename__ = "shipment_events"

    shipment_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("shipments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    status: Mapped[ShipmentStatus] = mapped_column(
        Enum(ShipmentStatus, name="shipment_status", native_enum=False),
        nullable=False,
    )
    location: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True,
    )
    description: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=datetime.utcnow,
    )

    # Relationships
    shipment: Mapped["Shipment"] = relationship(
        "Shipment", back_populates="events"
    )

