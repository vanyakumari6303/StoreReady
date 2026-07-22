import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict

class JobOut(BaseModel):
    name: str
    schedule: str
    description: str

class JobExecutionOut(BaseModel):
    id: uuid.UUID
    job_name: str
    tenant_id: uuid.UUID | None
    status: str
    started_at: datetime
    completed_at: datetime | None
    error_message: str | None
    metadata_json: dict | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
