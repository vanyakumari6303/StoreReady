from uuid import UUID
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.api.v1.deps import get_admin_user, get_current_tenant
from app.schemas.supplier import SupplierCreate, SupplierUpdate, SupplierOut
from app.services.supplier_service import (
    create_supplier,
    get_supplier,
    list_suppliers,
    update_supplier,
    delete_supplier,
)
from app.models.user import User
from app.models.tenant import Tenant

router = APIRouter()


@router.post("/", response_model=SupplierOut)
async def create_new_supplier(
    data: SupplierCreate,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    supplier = await create_supplier(db, tenant.id, data, current_user.id)
    return supplier


@router.get("/", response_model=list[SupplierOut])
async def list_tenant_suppliers(
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    suppliers = await list_suppliers(db, tenant.id)
    return suppliers


@router.get("/{supplier_id}", response_model=SupplierOut)
async def get_single_supplier(
    supplier_id: UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    supplier = await get_supplier(db, tenant.id, supplier_id)
    return supplier


@router.put("/{supplier_id}", response_model=SupplierOut)
async def update_existing_supplier(
    supplier_id: UUID,
    data: SupplierUpdate,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    supplier = await update_supplier(db, tenant.id, supplier_id, data, current_user.id)
    return supplier


@router.delete("/{supplier_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_existing_supplier(
    supplier_id: UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    await delete_supplier(db, tenant.id, supplier_id, current_user.id)
