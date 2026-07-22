import uuid
from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import select, text
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from app.models.sales_order import SalesOrder
from app.models.sales_order_item import SalesOrderItem
from app.models.product import Product
from app.models.inventory_transaction import InventoryTransaction
from app.models.enums import SalesOrderStatus, TransactionType
from app.schemas.sales_order import SalesOrderCreate
from app.services.customer_service import get_customer
from app.services.audit_log_service import create_audit_log


async def create_sales_order(
    db: AsyncSession, tenant_id: uuid.UUID, data: SalesOrderCreate, user_id: uuid.UUID, commit: bool = True
) -> SalesOrder:
    # 1. Validate customer exists, is active, and belongs to tenant
    try:
        await get_customer(db, tenant_id, data.customer_id)
    except HTTPException as e:
        if e.status_code == 404:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Customer not found or does not belong to this tenant",
            )
        raise

    # 2. Validate products belong to tenant
    product_ids = [item.product_id for item in data.items]
    product_result = await db.execute(
        select(Product).where(
            Product.id.in_(product_ids), Product.tenant_id == tenant_id
        )
    )
    fetched_products = product_result.scalars().all()
    fetched_product_ids = {p.id for p in fetched_products}

    for p_id in product_ids:
        if p_id not in fetched_product_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Product with ID {p_id} not found or does not belong to this tenant",
            )

    # 3. Calculate subtotal and total amount using Decimal arithmetic
    subtotal_amount = Decimal("0.00")
    order_items = []
    for item in data.items:
        if item.quantity <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Quantity must be greater than zero",
            )
        if item.unit_price <= Decimal("0.00"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unit price must be greater than zero",
            )

        subtotal = Decimal(str(item.quantity)) * item.unit_price
        subtotal_amount += subtotal

        order_items.append(
            SalesOrderItem(
                product_id=item.product_id,
                quantity=item.quantity,
                unit_price=item.unit_price,
            )
        )

    total_amount = subtotal_amount + data.tax_amount - data.discount_amount
    if total_amount < Decimal("0.00"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Total amount cannot be negative",
        )

    # 4. Generate unique sequential order_number
    is_sqlite = False
    if db.bind is not None:
        is_sqlite = db.bind.dialect.name == "sqlite"
    else:
        try:
            bind = db.get_bind()
            if bind is not None:
                is_sqlite = bind.dialect.name == "sqlite"
        except Exception:
            from app.core.config import settings
            if settings.TESTING or "sqlite" in settings.DATABASE_URL:
                is_sqlite = True

    if is_sqlite:
        # SQLite fallback: Parse the maximum number from existing order_numbers
        result = await db.execute(select(SalesOrder.order_number))
        order_numbers = result.scalars().all()
        next_id = 1
        for num in order_numbers:
            try:
                suffix = int(num.split("-")[-1])
                if suffix >= next_id:
                    next_id = suffix + 1
            except (ValueError, IndexError):
                pass
    else:
        seq_val = await db.execute(text("SELECT nextval('sales_order_number_seq')"))
        next_id = seq_val.scalar()

    current_year = datetime.now(timezone.utc).year
    order_number = f"SO-{current_year}-{next_id:06d}"

    # 5. Save order and items atomically in transaction
    so = SalesOrder(
        tenant_id=tenant_id,
        customer_id=data.customer_id,
        status=SalesOrderStatus.PENDING,
        subtotal_amount=subtotal_amount,
        tax_amount=data.tax_amount,
        discount_amount=data.discount_amount,
        total_amount=total_amount,
        order_number=order_number,
        items=order_items,
    )
    db.add(so)
    await db.flush()

    await create_audit_log(
        db=db,
        tenant_id=tenant_id,
        user_id=user_id,
        action="create",
        entity_type="sales_order",
        entity_id=so.id,
        details={
            "order_number": so.order_number,
            "total_amount": str(so.total_amount),
        },
    )

    if commit:
        await db.commit()

    # Eager-load items before returning to prevent serialization issues
    so_result = await db.execute(
        select(SalesOrder)
        .where(SalesOrder.id == so.id)
        .options(selectinload(SalesOrder.items))
    )
    return so_result.scalar_one()


async def list_sales_orders(
    db: AsyncSession, tenant_id: uuid.UUID
) -> list[SalesOrder]:
    result = await db.execute(
        select(SalesOrder)
        .where(SalesOrder.tenant_id == tenant_id)
        .options(selectinload(SalesOrder.items))
        .order_by(SalesOrder.created_at.desc())
    )
    return list(result.scalars().all())


async def get_sales_order(
    db: AsyncSession, tenant_id: uuid.UUID, sales_order_id: uuid.UUID
) -> SalesOrder:
    result = await db.execute(
        select(SalesOrder)
        .where(
            SalesOrder.id == sales_order_id,
            SalesOrder.tenant_id == tenant_id,
        )
        .options(selectinload(SalesOrder.items))
    )
    so = result.scalar_one_or_none()
    if not so:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sales order not found",
        )
    return so


async def complete_sales_order(
    db: AsyncSession, tenant_id: uuid.UUID, sales_order_id: uuid.UUID, user_id: uuid.UUID, commit: bool = True,
    set_status: SalesOrderStatus = SalesOrderStatus.COMPLETED
) -> SalesOrder:
    # 1. Lock sales order row
    result = await db.execute(
        select(SalesOrder)
        .where(
            SalesOrder.id == sales_order_id,
            SalesOrder.tenant_id == tenant_id,
        )
        .options(selectinload(SalesOrder.items))
        .with_for_update()
    )
    so = result.scalar_one_or_none()
    if not so:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sales order not found",
        )

    # 2. Reject if not PENDING (Double-Complete Protection)
    if so.status != SalesOrderStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Sales order status must be PENDING to complete. Current: {so.status}",
        )

    # 3. Transition status and set completed timestamp
    so.status = set_status
    if set_status == SalesOrderStatus.COMPLETED:
        so.completed_at = datetime.now(timezone.utc)

    # 4. Atomic execution: lock and decrement stock for each item, create transaction per item
    for item in so.items:
        prod_result = await db.execute(
            select(Product)
            .where(
                Product.id == item.product_id,
                Product.tenant_id == tenant_id,
            )
            .with_for_update()
        )
        product = prod_result.scalar_one_or_none()
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product with ID {item.product_id} not found",
            )

        # Prevent stock from going negative
        if product.stock_quantity < item.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient stock for product '{product.name}'. Available: {product.stock_quantity}, requested: {item.quantity}",
            )

        # Decrement stock
        product.stock_quantity -= item.quantity

        # Create one trace-linked inventory transaction per SalesOrderItem
        transaction = InventoryTransaction(
            tenant_id=tenant_id,
            product_id=item.product_id,
            transaction_type=TransactionType.OUT,
            quantity=item.quantity,
            notes=f"Completed via Sales Order {so.order_number}",
            sales_order_id=so.id,
        )
        db.add(transaction)

    await create_audit_log(
        db=db,
        tenant_id=tenant_id,
        user_id=user_id,
        action="complete",
        entity_type="sales_order",
        entity_id=so.id,
        details={
            "order_number": so.order_number,
            "total_amount": str(so.total_amount),
        },
    )

    if commit:
        await db.commit()

    # Eager-load items before returning to prevent serialization issues
    so_result = await db.execute(
        select(SalesOrder)
        .where(SalesOrder.id == so.id)
        .options(selectinload(SalesOrder.items))
    )
    return so_result.scalar_one()


async def cancel_sales_order(
    db: AsyncSession, tenant_id: uuid.UUID, sales_order_id: uuid.UUID, user_id: uuid.UUID
) -> SalesOrder:
    # 1. Lock sales order row
    result = await db.execute(
        select(SalesOrder)
        .where(
            SalesOrder.id == sales_order_id,
            SalesOrder.tenant_id == tenant_id,
        )
        .options(selectinload(SalesOrder.items))
        .with_for_update()
    )
    so = result.scalar_one_or_none()
    if not so:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sales order not found",
        )

    # 2. Only allowed if status in PENDING, PENDING_PAYMENT, or PROCESSING
    if so.status not in [SalesOrderStatus.PENDING, SalesOrderStatus.PENDING_PAYMENT, SalesOrderStatus.PROCESSING]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel sales order with status: {so.status}",
        )

    from app.services.order_management_service import update_order_status
    return await update_order_status(db, tenant_id, sales_order_id, SalesOrderStatus.CANCELLED, user_id)
