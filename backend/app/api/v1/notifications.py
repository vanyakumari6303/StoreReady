import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database.session import get_db
from app.models.user import User
from app.models.tenant import Tenant
from app.models.notification import Notification
from app.api.v1.deps import get_admin_user, get_current_tenant
from app.schemas.notification import NotificationOut, NotificationRetryResponse
from app.services.notification_service import NotificationService

router = APIRouter()


class SendSmsRequest(BaseModel):
    phone: str = Field(..., description="Phone number in E.164 format (+1234567890)")
    message: str = Field(..., min_length=1, max_length=1600, description="SMS message content")


class SendSmsResponse(BaseModel):
    success: bool
    message: str
    provider: str | None = None
    message_id: str | None = None
    error: str | None = None


@router.get("/", response_model=List[NotificationOut])
async def list_notifications(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Notification)
        .where(Notification.tenant_id == tenant.id)
        .order_by(Notification.created_at.desc())
        .offset(skip)
        .limit(limit)
    )
    return result.scalars().all()

@router.get("/{id}", response_model=NotificationOut)
async def get_notification(
    id: uuid.UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Notification)
        .where(Notification.id == id, Notification.tenant_id == tenant.id)
    )
    notification = result.scalar_one_or_none()
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found"
        )
    return notification

@router.post("/retry-failed", response_model=NotificationRetryResponse)
async def retry_failed(
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    retried_count = await NotificationService.retry_failed_notifications(db, tenant.id)
    await db.commit()
    return {"retried_count": retried_count}


@router.post("/send-sms", response_model=SendSmsResponse)
async def send_sms(
    payload: SendSmsRequest,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    # Get the SMS provider for this tenant (uses Twilio credentials from integration settings)
    sms_provider = await NotificationService.get_sms_provider(db, tenant.id)
    
    try:
        resp = await sms_provider.send(payload.phone, payload.message)
        success = resp.get("status") == "success"
        return SendSmsResponse(
            success=success,
            message=resp.get("message_id") if success else resp.get("error", "Failed to send SMS"),
            provider=resp.get("provider"),
            message_id=resp.get("message_id") if success else None,
            error=None if success else resp.get("error")
        )
    except Exception as e:
        return SendSmsResponse(
            success=False,
            message=f"Failed to send SMS: {str(e)}",
            provider="twilio",
            error=str(e)
        )
