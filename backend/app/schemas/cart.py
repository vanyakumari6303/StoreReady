from decimal import Decimal
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, computed_field


class CartItemCreate(BaseModel):
    product_id: UUID
    quantity: int = Field(gt=0, description="Quantity to add to the cart")


class CartItemUpdate(BaseModel):
    quantity: int = Field(gt=0, description="New quantity for the cart item")


class CartItemOut(BaseModel):
    id: UUID
    product_id: UUID
    product_name: str
    quantity: int
    unit_price: Decimal
    line_total: Decimal

    model_config = ConfigDict(from_attributes=True)


class CartOut(BaseModel):
    id: UUID
    items: list[CartItemOut]
    subtotal: Decimal
    tax_amount: Decimal
    discount_amount: Decimal
    grand_total: Decimal
    total_items: int

    model_config = ConfigDict(from_attributes=True)


from app.models.enums import PaymentProvider
from app.schemas.sales_order import SalesOrderOut
from app.schemas.payment import PaymentOut

class CheckoutRequest(BaseModel):
    customer_id: Optional[UUID] = None
    tax_amount: Decimal = Field(default=Decimal("0.00"), ge=0, description="Tax amount")
    discount_amount: Decimal = Field(default=Decimal("0.00"), ge=0, description="Discount amount")
    payment_provider: PaymentProvider = Field(default=PaymentProvider.COD, description="Payment provider")


class CheckoutResponse(BaseModel):
    sales_order: SalesOrderOut
    payment: Optional[PaymentOut] = None
    razorpay_order_id: Optional[str] = None
    razorpay_key: Optional[str] = None

    @computed_field
    def order(self) -> SalesOrderOut:
        return self.sales_order

