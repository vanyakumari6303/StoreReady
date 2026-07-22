import uuid
from datetime import datetime
from typing import Optional, Dict, Any
from pydantic import BaseModel, ConfigDict
from app.models.enums import NotificationChannel, NotificationStatus, NotificationType

class NotificationOut(BaseModel):
    id: uuid.UUID
    tenant_id: uuid.UUID
    recipient: str
    subject: Optional[str] = None
    message: str
    channel: NotificationChannel
    notification_type: NotificationType
    status: NotificationStatus
    related_entity_type: Optional[str] = None
    related_entity_id: Optional[uuid.UUID] = None
    provider_response: Optional[Dict[str, Any]] = None
    sent_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class NotificationRetryResponse(BaseModel):
    retried_count: int
