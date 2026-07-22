from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db
from app.models.tenant import Tenant
from app.models.user import User
from app.api.v1.deps import get_current_tenant, get_current_customer
from app.schemas.sales_order import SalesOrderOut
from app.schemas.notification import NotificationOut
from app.schemas.customer_portal import (
    CustomerDashboardOut,
    OrderTrackingTimeline,
    CustomerProfileOut
)
from app.services.customer_portal_service import (
    get_customer_dashboard,
    list_customer_orders,
    get_customer_order,
    get_order_tracking_timeline,
    get_customer_profile,
    get_customer_order_notifications
)
from app.services.audit_log_service import create_audit_log

router = APIRouter()
@router.get("/profile", response_model=CustomerProfileOut)
async def read_customer_profile(
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    if current_customer.customer_id is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Customer ID not found")
    return await get_customer_profile(db, tenant.id, current_customer.customer_id)


@router.get("/dashboard", response_model=CustomerDashboardOut)
async def read_customer_dashboard(
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    if current_customer.customer_id is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Customer ID not found")
    return await get_customer_dashboard(db, tenant.id, current_customer.customer_id)


@router.get("/orders", response_model=List[SalesOrderOut])
async def list_orders(
    order_status: Optional[str] = Query(None, description="Filter by order status"),
    start_date: Optional[datetime] = Query(None, description="Start date for filtering"),
    end_date: Optional[datetime] = Query(None, description="End date for filtering"),
    order_number: Optional[str] = Query(None, description="Filter by order number"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    if current_customer.customer_id is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Customer ID not found")
    return await list_customer_orders(
        db=db,
        tenant_id=tenant.id,
        customer_id=current_customer.customer_id,
        order_status=order_status,
        start_date=start_date,
        end_date=end_date,
        order_number=order_number,
        skip=skip,
        limit=limit
    )
@router.get("/orders/{order_id}", response_model=SalesOrderOut)
async def get_order(
    order_id: str,
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    import uuid
    if current_customer.customer_id is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Customer ID not found")
    try:
        order_uuid = uuid.UUID(order_id)
    except ValueError:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid order ID")

    order = await get_customer_order(db, tenant.id, current_customer.customer_id, order_uuid)
    
    await create_audit_log(
        db=db,
        tenant_id=tenant.id,
        user_id=current_customer.id,
        action="customer_order_viewed",
        entity_type="sales_order",
        entity_id=order_uuid,
        details={"order_number": order.order_number}
    )
    await db.commit()
    
    return order

@router.get("/orders/{order_id}/tracking", response_model=OrderTrackingTimeline)
async def get_order_tracking(
    order_id: str,
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    import uuid
    if current_customer.customer_id is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Customer ID not found")
    try:
        order_uuid = uuid.UUID(order_id)
    except ValueError:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid order ID")

    return await get_order_tracking_timeline(db, tenant.id, current_customer.customer_id, order_uuid)

@router.get("/orders/{order_id}/notifications", response_model=List[NotificationOut])
async def get_order_notifications(
    order_id: str,
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    import uuid
    if current_customer.customer_id is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Customer ID not found")
    try:
        order_uuid = uuid.UUID(order_id)
    except ValueError:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid order ID")

    return await get_customer_order_notifications(db, tenant.id, current_customer.customer_id, order_uuid)
