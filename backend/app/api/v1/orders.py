from uuid import UUID
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.api.v1.deps import get_admin_user, get_current_tenant
from app.schemas.sales_order import SalesOrderOut, OrderStatusUpdate
from app.services.order_management_service import (
    list_orders,
    get_order,
    update_order_status,
)
from app.models.user import User
from app.models.tenant import Tenant
from app.models.enums import SalesOrderStatus

router = APIRouter()


@router.get("/", response_model=list[SalesOrderOut])
async def get_orders(
    status: Optional[SalesOrderStatus] = None,
    customer_id: Optional[UUID] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    orders = await list_orders(
        db=db, 
        tenant_id=tenant.id, 
        order_status=status,
        customer_id=customer_id,
        skip=skip,
        limit=limit
    )
    return orders


@router.get("/{order_id}", response_model=SalesOrderOut)
async def get_order_details(
    order_id: UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    order = await get_order(db, tenant.id, order_id)
    return order


@router.patch("/{order_id}/status", response_model=SalesOrderOut)
async def update_status(
    order_id: UUID,
    data: OrderStatusUpdate,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    order = await update_order_status(db, tenant.id, order_id, data.status, current_user.id)
    return order
