from pydantic import BaseModel, Field, ConfigDict
from uuid import UUID
from datetime import datetime

class HealthResponse(BaseModel):
    status: str = Field(..., json_schema_extra={"example": "healthy"})

class ReadinessResponse(BaseModel):
    database: str = Field(..., json_schema_extra={"example": "ok"})
    scheduler: str = Field(..., json_schema_extra={"example": "ok"})
    notifications: str = Field(..., json_schema_extra={"example": "ok"})
    status: str = Field(..., json_schema_extra={"example": "ready"})

class MetricsResponse(BaseModel):
    total_users: int
    total_products: int
    total_orders: int
    total_payments: int
    total_shipments: int
    total_notifications: int
    active_jobs: int

class BackupHistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    tenant_id: UUID
    backup_type: str
    file_name: str
    status: str
    created_at: datetime

