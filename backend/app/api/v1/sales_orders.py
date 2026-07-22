from uuid import UUID
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.api.v1.deps import get_admin_user, get_current_tenant
from app.schemas.sales_order import SalesOrderCreate, SalesOrderOut
from app.services.sales_order_service import (
    create_sales_order,
    get_sales_order,
    list_sales_orders,
    complete_sales_order,
    cancel_sales_order,
)
from app.models.user import User
from app.models.tenant import Tenant

router = APIRouter()


@router.post("/", response_model=SalesOrderOut, status_code=status.HTTP_201_CREATED)
async def create_new_sales_order(
    data: SalesOrderCreate,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    so = await create_sales_order(db, tenant.id, data, current_user.id)
    return so


@router.get("/", response_model=list[SalesOrderOut])
async def list_tenant_sales_orders(
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    sos = await list_sales_orders(db, tenant.id)
    return sos


@router.get("/{sales_order_id}", response_model=SalesOrderOut)
async def get_single_sales_order(
    sales_order_id: UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    so = await get_sales_order(db, tenant.id, sales_order_id)
    return so


@router.post("/{sales_order_id}/complete", response_model=SalesOrderOut)
async def complete_existing_sales_order(
    sales_order_id: UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    so = await complete_sales_order(db, tenant.id, sales_order_id, current_user.id)
    return so


@router.post("/{sales_order_id}/cancel", response_model=SalesOrderOut)
async def cancel_existing_sales_order(
    sales_order_id: UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    so = await cancel_sales_order(db, tenant.id, sales_order_id, current_user.id)
    return so
