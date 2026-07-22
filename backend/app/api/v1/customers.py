from uuid import UUID
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.api.v1.deps import get_admin_user, get_current_tenant
from app.schemas.customer import CustomerCreate, CustomerUpdate, CustomerOut
from app.schemas.sales_order import SalesOrderOut
from app.services.order_management_service import get_customer_order_history
from app.services.customer_service import (
    create_customer,
    get_customer,
    list_customers,
    update_customer,
    delete_customer,
)
from app.models.user import User
from app.models.tenant import Tenant

router = APIRouter()


@router.post("/", response_model=CustomerOut, status_code=status.HTTP_201_CREATED)
async def create_new_customer(
    data: CustomerCreate,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    customer = await create_customer(db, tenant.id, data, current_user.id)
    return customer


@router.get("/", response_model=list[CustomerOut])
async def list_tenant_customers(
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    customers = await list_customers(db, tenant.id)
    return customers


@router.get("/{customer_id}", response_model=CustomerOut)
async def get_single_customer(
    customer_id: UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    customer = await get_customer(db, tenant.id, customer_id)
    return customer


@router.put("/{customer_id}", response_model=CustomerOut)
async def update_existing_customer(
    customer_id: UUID,
    data: CustomerUpdate,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    customer = await update_customer(db, tenant.id, customer_id, data, current_user.id)
    return customer


@router.delete("/{customer_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_existing_customer(
    customer_id: UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    await delete_customer(db, tenant.id, customer_id, current_user.id)


@router.get("/{customer_id}/orders", response_model=list[SalesOrderOut])
async def get_customer_orders(
    customer_id: UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    orders = await get_customer_order_history(db, tenant.id, customer_id)
    return orders

from app.schemas.customer_portal import CustomerPortalAccessRequest

@router.post("/{customer_id}/portal-access")
async def grant_customer_portal_access(
    customer_id: UUID,
    data: CustomerPortalAccessRequest,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    from app.services.customer_service import grant_portal_access
    return await grant_portal_access(
        db=db,
        tenant_id=tenant.id,
        customer_id=customer_id,
        email=data.email,
        password=data.password,
        admin_id=current_user.id
    )
