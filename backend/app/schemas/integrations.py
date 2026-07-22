from pydantic import BaseModel, HttpUrl
from typing import Optional, Dict, Any

class IntegrationUpdate(BaseModel):
    credentials: Dict[str, Any]
    webhook_secret: Optional[str] = None
    is_active: bool = True

class IntegrationOut(BaseModel):
    provider: str
    is_active: bool
    credentials_configured: bool
    webhook_configured: bool
    masked_credentials: Dict[str, str]

class RazorpayWebhookRegisterRequest(BaseModel):
    webhook_url: HttpUrl
    events: Optional[list[str]] = None

class RazorpayWebhookRegisterResponse(BaseModel):
    webhook_id: str
    webhook_url: str
    events: list[str]
    secret: str

class RazorpayWebhookRotateSecretRequest(BaseModel):
    webhook_id: str

class RazorpayWebhookRotateSecretResponse(BaseModel):
    webhook_id: str
    new_secret: str
