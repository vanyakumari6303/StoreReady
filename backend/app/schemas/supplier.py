from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, EmailStr


class SupplierBase(BaseModel):
    name: str
    category: Optional[str] = None
    contact_email: Optional[EmailStr] = None
    phone: Optional[str] = None


class SupplierCreate(SupplierBase):
    pass


class SupplierUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    contact_email: Optional[EmailStr] = None
    phone: Optional[str] = None
    is_verified: Optional[bool] = None


class SupplierOut(SupplierBase):
    id: UUID
    tenant_id: UUID
    is_verified: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
