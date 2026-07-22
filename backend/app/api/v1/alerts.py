import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database.session import get_db
from app.api.v1.deps import get_admin_user
from app.models.user import User
from app.models.alert import Alert
from app.schemas.alert import AlertOut
from app.services.alert_service import AlertService

router = APIRouter()

@router.post("/generate", status_code=status.HTTP_202_ACCEPTED)
async def generate_alerts(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    """
    Trigger manual alert generation for the tenant.
    """
    await AlertService.generate_alerts_for_tenant(db=db, tenant_id=current_user.tenant_id)
    return {"message": "Alerts generated successfully"}


@router.get("", response_model=List[AlertOut])
async def list_alerts(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    """
    List all alerts for the tenant, ordered by creation date descending.
    """
    res = await db.execute(
        select(Alert)
        .where(Alert.tenant_id == current_user.tenant_id)
        .order_by(Alert.created_at.desc())
    )
    alerts = res.scalars().all()
    return alerts


@router.patch("/{alert_id}/resolve", response_model=AlertOut)
async def resolve_alert(
    alert_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    """
    Mark an alert as resolved.
    """
    alert = await AlertService.resolve_alert(
        db=db, 
        alert_id=alert_id, 
        tenant_id=current_user.tenant_id, 
        user_id=current_user.id
    )
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, 
            detail="Alert not found"
        )
    return alert
