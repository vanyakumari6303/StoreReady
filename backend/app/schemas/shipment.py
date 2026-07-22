import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict
from app.models.enums import CourierProvider, ShipmentStatus

class ShipmentEventOut(BaseModel):
    id: uuid.UUID
    shipment_id: uuid.UUID
    status: ShipmentStatus
    location: str | None
    description: str
    timestamp: datetime
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ShipmentEventCreate(BaseModel):
    status: ShipmentStatus
    location: str | None = None
    description: str
    timestamp: datetime | None = None


class ShipmentOut(BaseModel):
    id: uuid.UUID
    tenant_id: uuid.UUID
    sales_order_id: uuid.UUID
    provider: CourierProvider
    tracking_number: str | None
    tracking_url: str | None
    carrier_service: str | None
    status: ShipmentStatus
    estimated_delivery_at: datetime | None
    shipped_at: datetime | None
    delivered_at: datetime | None
    recipient_name: str
    shipping_address: str
    metadata_json: dict | None
    created_at: datetime
    updated_at: datetime
    events: list[ShipmentEventOut] = []

    model_config = ConfigDict(from_attributes=True)


class ShipmentCreate(BaseModel):
    sales_order_id: uuid.UUID
    provider: CourierProvider = CourierProvider.CUSTOM
    tracking_number: str | None = None
    tracking_url: str | None = None
    carrier_service: str | None = None
    estimated_delivery_at: datetime | None = None


class WebhookPayload(BaseModel):
    event: str
    provider: CourierProvider
    tracking_number: str
    status: ShipmentStatus
    location: str | None = None
    description: str
    timestamp: datetime | None = None

