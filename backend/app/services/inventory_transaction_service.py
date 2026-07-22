import uuid
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from app.models.inventory_transaction import InventoryTransaction
from app.models.product import Product
from app.models.enums import TransactionType
from app.schemas.inventory_transaction import InventoryTransactionCreate
from app.services.audit_log_service import create_audit_log


async def create_transaction(
    db: AsyncSession, tenant_id: uuid.UUID, data: InventoryTransactionCreate, user_id: uuid.UUID
) -> InventoryTransaction:
    # Tenant-scoped product lookup
    result = await db.execute(
        select(Product).where(
            Product.id == data.product_id, Product.tenant_id == tenant_id
        )
    )
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Product not found"
        )

    # Apply stock adjustment
    if data.transaction_type == TransactionType.IN:
        product.stock_quantity += data.quantity
    else:
        if product.stock_quantity < data.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient stock. Available: {product.stock_quantity}, requested: {data.quantity}",
            )
        product.stock_quantity -= data.quantity

    # Create transaction record
    transaction = InventoryTransaction(
        tenant_id=tenant_id,
        product_id=data.product_id,
        transaction_type=data.transaction_type,
        quantity=data.quantity,
        notes=data.notes,
    )
    db.add(transaction)
    await db.flush()

    await create_audit_log(
        db=db,
        tenant_id=tenant_id,
        user_id=user_id,
        action="create",
        entity_type="inventory_transaction",
        entity_id=transaction.id,
        details={
            "product_id": str(transaction.product_id),
            "transaction_type": transaction.transaction_type,
            "quantity": transaction.quantity,
        },
    )

    # Single commit: stock update + transaction creation are atomic
    await db.commit()
    await db.refresh(transaction)
    await db.refresh(product)
    return transaction


async def list_transactions(
    db: AsyncSession, tenant_id: uuid.UUID
) -> list[InventoryTransaction]:
    result = await db.execute(
        select(InventoryTransaction)
        .where(InventoryTransaction.tenant_id == tenant_id)
        .order_by(InventoryTransaction.created_at.desc())
    )
    return list(result.scalars().all())


async def get_transaction(
    db: AsyncSession, tenant_id: uuid.UUID, transaction_id: uuid.UUID
) -> InventoryTransaction:
    result = await db.execute(
        select(InventoryTransaction).where(
            InventoryTransaction.id == transaction_id,
            InventoryTransaction.tenant_id == tenant_id,
        )
    )
    transaction = result.scalar_one_or_none()
    if not transaction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inventory transaction not found",
        )
    return transaction
