from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class StorefrontInfo(BaseModel):
    tenant_id: UUID
    store_name: str
    store_slug: str
    logo_url: Optional[str] = None
    description: Optional[str] = None
    whatsapp_number: Optional[str] = None
    currency: str = "INR"
    theme_primary_color: str = "#4f46e5"
    theme_secondary_color: str = "#06b6d4"
    theme_font: str = "Inter"
    banner_url: Optional[str] = None


class StorefrontProductOut(BaseModel):
    id: UUID
    name: str
    description: Optional[str] = None
    price: Decimal
    compare_at_price: Optional[Decimal] = None
    stock_quantity: int
    image_url: Optional[str] = None
    category: Optional[str] = None
    brand: Optional[str] = None
    sku: Optional[str] = None
    average_rating: Decimal = Decimal("0.00")
    rating_count: int = 0
    sales_count: int = 0
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StorefrontProductPage(BaseModel):
    items: List[StorefrontProductOut]
    total: int
    page: int
    limit: int
    pages: int


class StorefrontCustomerRegister(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6)
    full_name: str = Field(..., min_length=1, max_length=255)
    phone: Optional[str] = None


class StorefrontCustomerLogin(BaseModel):
    email: EmailStr
    password: str


class StorefrontGoogleLoginRequest(BaseModel):
    credential: str  # Google ID token or OAuth2 access token


class StorefrontToken(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    tenant_id: UUID
    customer_id: UUID


class StorefrontAddressCreate(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=255)
    phone: str = Field(..., min_length=5, max_length=50)
    line1: str = Field(..., min_length=1, max_length=255)
    line2: Optional[str] = None
    city: str = Field(..., min_length=1, max_length=100)
    state: str = Field(..., min_length=1, max_length=100)
    country: str = Field("India", min_length=1, max_length=100)
    postal_code: str = Field(..., min_length=3, max_length=20)
    is_default: bool = False


class StorefrontAddressUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    line1: Optional[str] = None
    line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    postal_code: Optional[str] = None
    is_default: Optional[bool] = None


class StorefrontAddressOut(BaseModel):
    id: UUID
    customer_id: UUID
    full_name: str
    phone: str
    line1: str
    line2: Optional[str] = None
    city: str
    state: str
    country: str
    postal_code: str
    is_default: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StorefrontReviewCreate(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    review_text: Optional[str] = None


class StorefrontReviewOut(BaseModel):
    id: UUID
    product_id: UUID
    display_name: str
    rating: int
    review_text: Optional[str] = None
    verified_purchase: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StorefrontCartItemCreate(BaseModel):
    product_id: UUID
    quantity: int = Field(..., ge=1)


class StorefrontCartItemUpdate(BaseModel):
    quantity: int = Field(..., ge=1)


class StorefrontCartItemOut(BaseModel):
    id: UUID
    product_id: UUID
    product_name: str
    quantity: int
    unit_price: Decimal
    line_total: Decimal
    image_url: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class StorefrontCartOut(BaseModel):
    id: UUID
    items: List[StorefrontCartItemOut]
    subtotal: Decimal
    tax_amount: Decimal
    discount_amount: Decimal
    grand_total: Decimal
    total_items: int

    model_config = ConfigDict(from_attributes=True)


class StorefrontCheckoutRequest(BaseModel):
    # Shipping details
    full_name: str
    phone: str
    line1: str
    line2: Optional[str] = None
    city: str
    state: str
    country: str = "India"
    postal_code: str

    coupon_code: Optional[str] = None
    payment_provider: str = "razorpay" # "razorpay" or "cod"
    items: Optional[List[StorefrontCartItemCreate]] = None


class StorefrontCustomerProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=1, max_length=255)

