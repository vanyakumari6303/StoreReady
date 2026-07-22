from uuid import UUID
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.api.v1.deps import get_admin_user, get_current_tenant
from app.schemas.product import ProductCreate, ProductUpdate, ProductOut
from app.services.product_service import (
    create_product,
    get_product,
    list_products,
    update_product,
    delete_product,
)
from app.models.user import User
from app.models.tenant import Tenant

router = APIRouter()


@router.post("/", response_model=ProductOut)
async def create_new_product(
    data: ProductCreate,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    product = await create_product(db, tenant.id, data, current_user.id)
    return product


@router.get("/", response_model=list[ProductOut])
async def list_tenant_products(
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    products = await list_products(db, tenant.id)
    return products


@router.get("/{product_id}", response_model=ProductOut)
async def get_single_product(
    product_id: UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    product = await get_product(db, tenant.id, product_id)
    return product


@router.put("/{product_id}", response_model=ProductOut)
async def update_existing_product(
    product_id: UUID,
    data: ProductUpdate,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    product = await update_product(db, tenant.id, product_id, data, current_user.id)
    return product


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_existing_product(
    product_id: UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    await delete_product(db, tenant.id, product_id, current_user.id)
