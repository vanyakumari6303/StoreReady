import uuid
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from app.models.product import Product
from app.schemas.product import ProductCreate, ProductUpdate


async def create_product(
    db: AsyncSession, tenant_id: uuid.UUID, data: ProductCreate
) -> Product:
    product = Product(
        tenant_id=tenant_id,
        name=data.name,
        description=data.description,
        price=data.price,
        stock_quantity=data.stock_quantity,
        image_url=data.image_url,
        category=data.category,
        supplier_id=data.supplier_id,
    )
    db.add(product)
    await db.commit()
    await db.refresh(product)
    return product


async def get_product(
    db: AsyncSession, tenant_id: uuid.UUID, product_id: uuid.UUID
) -> Product:
    result = await db.execute(
        select(Product).where(
            Product.id == product_id, Product.tenant_id == tenant_id
        )
    )
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Product not found"
        )
    return product


async def list_products(
    db: AsyncSession, tenant_id: uuid.UUID
) -> list[Product]:
    result = await db.execute(
        select(Product)
        .where(Product.tenant_id == tenant_id)
        .order_by(Product.created_at.desc())
    )
    return list(result.scalars().all())


async def update_product(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    product_id: uuid.UUID,
    data: ProductUpdate,
) -> Product:
    product = await get_product(db, tenant_id, product_id)
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(product, field, value)
    await db.commit()
    await db.refresh(product)
    return product


async def delete_product(
    db: AsyncSession, tenant_id: uuid.UUID, product_id: uuid.UUID
) -> None:
    product = await get_product(db, tenant_id, product_id)
    await db.delete(product)
    await db.commit()
