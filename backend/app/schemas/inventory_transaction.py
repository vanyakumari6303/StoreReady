from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field
from app.models.enums import TransactionType


class InventoryTransactionCreate(BaseModel):
    product_id: UUID
    transaction_type: TransactionType
    quantity: int = Field(gt=0, description="Must be greater than zero")
    notes: Optional[str] = None


class InventoryTransactionOut(BaseModel):
    id: UUID
    tenant_id: UUID
    product_id: UUID
    transaction_type: TransactionType
    quantity: int
    notes: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
