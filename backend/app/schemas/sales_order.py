from datetime import datetime
from decimal import Decimal
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field
from app.models.enums import SalesOrderStatus


class SalesOrderItemCreate(BaseModel):
    product_id: UUID
    quantity: int = Field(gt=0, description="Quantity sold, must be greater than zero")
    unit_price: Decimal = Field(gt=0, decimal_places=2, description="Unit price, must be greater than zero")


class SalesOrderCreate(BaseModel):
    customer_id: UUID
    tax_amount: Decimal = Field(default=Decimal("0.00"), ge=0, description="Tax amount, must be non-negative")
    discount_amount: Decimal = Field(default=Decimal("0.00"), ge=0, description="Discount amount, must be non-negative")
    items: list[SalesOrderItemCreate] = Field(
        ..., min_length=1, description="Sales order line items"
    )


class SalesOrderItemOut(BaseModel):
    id: UUID
    sales_order_id: UUID
    product_id: UUID
    quantity: int
    unit_price: Decimal
    line_total: Decimal

    model_config = ConfigDict(from_attributes=True)


class SalesOrderOut(BaseModel):
    id: UUID
    tenant_id: UUID
    customer_id: UUID
    status: SalesOrderStatus
    subtotal_amount: Decimal
    tax_amount: Decimal
    discount_amount: Decimal
    total_amount: Decimal
    order_number: str
    completed_at: Optional[datetime]
    processing_at: Optional[datetime]
    packed_at: Optional[datetime]
    shipped_at: Optional[datetime]
    delivered_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime
    items: list[SalesOrderItemOut]

    model_config = ConfigDict(from_attributes=True)


class OrderStatusUpdate(BaseModel):
    status: SalesOrderStatus

    model_config = ConfigDict(from_attributes=True)
