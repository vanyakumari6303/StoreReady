from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class TenantBase(BaseModel):
    name: str = Field(..., max_length=255)
    slug: str = Field(..., max_length=255)
    category: str | None = None

    model_config = ConfigDict(from_attributes=True)


class TenantCreate(TenantBase):
    pass


class TenantOut(TenantBase):
    id: UUID
    created_at: datetime
    updated_at: datetime
