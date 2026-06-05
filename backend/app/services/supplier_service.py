import uuid
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from app.models.supplier import Supplier
from app.schemas.supplier import SupplierCreate, SupplierUpdate


async def create_supplier(
    db: AsyncSession, tenant_id: uuid.UUID, data: SupplierCreate
) -> Supplier:
    supplier = Supplier(
        tenant_id=tenant_id,
        name=data.name,
        category=data.category,
        contact_email=data.contact_email,
        phone=data.phone,
    )
    db.add(supplier)
    await db.commit()
    await db.refresh(supplier)
    return supplier


async def get_supplier(
    db: AsyncSession, tenant_id: uuid.UUID, supplier_id: uuid.UUID
) -> Supplier:
    result = await db.execute(
        select(Supplier).where(
            Supplier.id == supplier_id, Supplier.tenant_id == tenant_id
        )
    )
    supplier = result.scalar_one_or_none()
    if not supplier:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found"
        )
    return supplier


async def list_suppliers(
    db: AsyncSession, tenant_id: uuid.UUID
) -> list[Supplier]:
    result = await db.execute(
        select(Supplier)
        .where(Supplier.tenant_id == tenant_id)
        .order_by(Supplier.created_at.desc())
    )
    return list(result.scalars().all())


async def update_supplier(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    supplier_id: uuid.UUID,
    data: SupplierUpdate,
) -> Supplier:
    supplier = await get_supplier(db, tenant_id, supplier_id)
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(supplier, field, value)
    await db.commit()
    await db.refresh(supplier)
    return supplier


async def delete_supplier(
    db: AsyncSession, tenant_id: uuid.UUID, supplier_id: uuid.UUID
) -> None:
    supplier = await get_supplier(db, tenant_id, supplier_id)
    await db.delete(supplier)
    await db.commit()
