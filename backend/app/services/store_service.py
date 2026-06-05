import uuid
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from app.models.store import Store
from app.schemas.store import StoreCreate

async def create_store(db: AsyncSession, tenant_id: uuid.UUID, data: StoreCreate) -> Store:
    result = await db.execute(select(Store).where(Store.store_slug == data.store_slug))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Store slug already exists")

    store = Store(
        tenant_id=tenant_id,
        store_name=data.store_name,
        store_slug=data.store_slug,
    )
    db.add(store)
    await db.commit()
    await db.refresh(store)
    return store
