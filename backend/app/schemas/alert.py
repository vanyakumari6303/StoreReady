import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict
from app.models.enums import AlertSeverity, AlertType, AlertStatus


class AlertBase(BaseModel):
    entity_id: Optional[uuid.UUID] = None
    entity_type: Optional[str] = None
    alert_type: AlertType
    severity: AlertSeverity
    status: AlertStatus = AlertStatus.OPEN
    message: str


class AlertCreate(AlertBase):
    pass


class AlertUpdate(BaseModel):
    status: Optional[AlertStatus] = None


class AlertOut(AlertBase):
    id: uuid.UUID
    tenant_id: uuid.UUID
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
