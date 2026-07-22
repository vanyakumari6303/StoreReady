from datetime import datetime
from decimal import Decimal
from typing import Optional, Any, Dict
from uuid import UUID
from pydantic import BaseModel, ConfigDict
from app.models.enums import PaymentStatus, PaymentProvider


class PaymentOut(BaseModel):
    id: UUID
    tenant_id: UUID
    sales_order_id: UUID
    provider: PaymentProvider
    provider_order_id: Optional[str] = None
    provider_payment_id: Optional[str] = None
    amount: Decimal
    currency: str
    status: PaymentStatus
    payment_method: Optional[str] = None
    metadata_json: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PaymentVerifyRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


class PaymentRefundRequest(BaseModel):
    provider_payment_id: str
    amount: Decimal
    reason: Optional[str] = None


class PaymentRefundResponse(BaseModel):
    provider_refund_id: Optional[str] = None
    status: Optional[str] = None
    raw_response: Optional[Dict[str, Any]] = None


class PaymentCreateOrderRequest(BaseModel):
    sales_order_id: Optional[UUID] = None
    amount: Decimal
    currency: str = "INR"
    reference: Optional[str] = None  # For POS reference
    provider: PaymentProvider = PaymentProvider.RAZORPAY


class PaymentCreateOrderResponse(BaseModel):
    provider_order_id: str
    amount: int
    currency: str
    receipt: str
    key_id: str
    raw_response: Dict[str, Any]
