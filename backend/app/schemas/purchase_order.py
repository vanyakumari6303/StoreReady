from datetime import datetime
from decimal import Decimal
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field
from app.models.enums import PurchaseOrderStatus


class PurchaseOrderItemCreate(BaseModel):
    product_id: UUID
    quantity: int = Field(gt=0, description="Quantity ordered, must be greater than zero")
    unit_price: Decimal = Field(gt=0, decimal_places=2, description="Unit price, must be greater than zero")


class PurchaseOrderCreate(BaseModel):
    supplier_id: UUID
    items: list[PurchaseOrderItemCreate] = Field(
        ..., min_length=1, description="Purchase order line items"
    )


class PurchaseOrderItemOut(BaseModel):
    id: UUID
    purchase_order_id: UUID
    product_id: UUID
    quantity: int
    unit_price: Decimal

    model_config = ConfigDict(from_attributes=True)


class PurchaseOrderOut(BaseModel):
    id: UUID
    tenant_id: UUID
    supplier_id: UUID
    status: PurchaseOrderStatus
    total_amount: Decimal
    po_number: str
    received_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime
    items: list[PurchaseOrderItemOut]

    model_config = ConfigDict(from_attributes=True)
