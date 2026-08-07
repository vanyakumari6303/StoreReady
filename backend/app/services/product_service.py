import uuid
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from app.models.product import Product
from app.schemas.product import ProductCreate, ProductUpdate
from app.services.audit_log_service import create_audit_log
from app.services.image_search_service import search_product_image


async def create_product(
    db: AsyncSession, tenant_id: uuid.UUID, data: ProductCreate, user_id: uuid.UUID
) -> Product:
    image_url = data.image_url
    if not image_url or not str(image_url).strip():
        image_url = await search_product_image(
            name=data.name, category=data.category, description=data.description
        )

    product = Product(
        tenant_id=tenant_id,
        name=data.name,
        description=data.description,
        price=data.price,
        stock_quantity=data.stock_quantity,
        image_url=image_url,
        category=data.category,
        supplier_id=data.supplier_id,
    )
    db.add(product)
    await db.flush()

    await create_audit_log(
        db=db,
        tenant_id=tenant_id,
        user_id=user_id,
        action="create",
        entity_type="product",
        entity_id=product.id,
        details={
            "name": product.name,
            "price": str(product.price),
            "stock_quantity": product.stock_quantity,
        },
    )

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
    user_id: uuid.UUID,
) -> Product:
    product = await get_product(db, tenant_id, product_id)
    
    before_data = {
        "name": product.name,
        "price": str(product.price) if product.price is not None else None,
        "stock_quantity": product.stock_quantity,
    }

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(product, field, value)

    if not product.image_url or not str(product.image_url).strip():
        product.image_url = await search_product_image(
            name=product.name, category=product.category, description=product.description
        )
        
    await db.flush()

    after_data = {
        "name": product.name,
        "price": str(product.price) if product.price is not None else None,
        "stock_quantity": product.stock_quantity,
    }

    await create_audit_log(
        db=db,
        tenant_id=tenant_id,
        user_id=user_id,
        action="update",
        entity_type="product",
        entity_id=product.id,
        details={
            "before": before_data,
            "after": after_data,
        },
    )

    await db.commit()
    await db.refresh(product)
    return product


async def delete_product(
    db: AsyncSession, tenant_id: uuid.UUID, product_id: uuid.UUID, user_id: uuid.UUID
) -> None:
    product = await get_product(db, tenant_id, product_id)

    await create_audit_log(
        db=db,
        tenant_id=tenant_id,
        user_id=user_id,
        action="delete",
        entity_type="product",
        entity_id=product.id,
        details={
            "name": product.name,
        },
    )

    await db.delete(product)
    await db.commit()
