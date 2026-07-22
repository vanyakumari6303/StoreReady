from datetime import datetime
from decimal import Decimal
from typing import Optional, List
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field

class CustomerDashboardOut(BaseModel):
    total_orders: int
    pending_orders: int
    shipped_orders: int
    delivered_orders: int
    total_spend: Decimal

from app.schemas.shipment import ShipmentEventOut

class OrderTimelineEvent(BaseModel):
    status: str
    timestamp: datetime | None

class OrderTrackingTimeline(BaseModel):
    order_id: UUID
    order_number: str
    status: str
    events: List[OrderTimelineEvent]
    courier_provider: Optional[str] = None
    tracking_number: Optional[str] = None
    tracking_url: Optional[str] = None
    estimated_delivery_at: Optional[datetime] = None
    carrier_events: List[ShipmentEventOut] = Field(default_factory=list)


class CustomerPortalAccessRequest(BaseModel):
    email: str = Field(..., description="Email for the customer login")
    password: str = Field(..., description="Temporary password for the customer")

class CustomerProfileOut(BaseModel):
    id: UUID
    name: str
    email: Optional[str]
    phone: Optional[str]
    address: Optional[str]

    model_config = ConfigDict(from_attributes=True)
