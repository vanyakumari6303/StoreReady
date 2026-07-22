import uuid
from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import select, text
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from app.models.purchase_order import PurchaseOrder
from app.models.purchase_order_item import PurchaseOrderItem
from app.models.supplier import Supplier
from app.models.product import Product
from app.models.inventory_transaction import InventoryTransaction
from app.models.enums import PurchaseOrderStatus, TransactionType
from app.schemas.purchase_order import PurchaseOrderCreate
from app.services.audit_log_service import create_audit_log


async def create_purchase_order(
    db: AsyncSession, tenant_id: uuid.UUID, data: PurchaseOrderCreate, user_id: uuid.UUID
) -> PurchaseOrder:
    # 1. Validate supplier belongs to tenant
    supplier_result = await db.execute(
        select(Supplier).where(
            Supplier.id == data.supplier_id, Supplier.tenant_id == tenant_id
        )
    )
    supplier = supplier_result.scalar_one_or_none()
    if not supplier:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Supplier not found or does not belong to this tenant",
        )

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

    # 3. Calculate total_amount automatically and verify subtotals
    total_amount = Decimal("0.00")
    po_items = []
    for item in data.items:
        # Validate values in service layer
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
        total_amount += subtotal

        po_items.append(
            PurchaseOrderItem(
                product_id=item.product_id,
                quantity=item.quantity,
                unit_price=item.unit_price,
            )
        )

    # 4. Generate unique sequential po_number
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
        # SQLite fallback: Parse the maximum number from existing po_numbers
        result = await db.execute(select(PurchaseOrder.po_number))
        po_numbers = result.scalars().all()
        next_id = 1
        for num in po_numbers:
            try:
                suffix = int(num.split("-")[-1])
                if suffix >= next_id:
                    next_id = suffix + 1
            except (ValueError, IndexError):
                pass
    else:
        seq_val = await db.execute(text("SELECT nextval('purchase_order_number_seq')"))
        next_id = seq_val.scalar()

    current_year = datetime.now(timezone.utc).year
    po_number = f"PO-{current_year}-{next_id:06d}"

    # 5. Save atomically
    po = PurchaseOrder(
        tenant_id=tenant_id,
        supplier_id=data.supplier_id,
        status=PurchaseOrderStatus.PENDING,
        total_amount=total_amount,
        po_number=po_number,
        items=po_items,
    )
    db.add(po)
    await db.flush()

    await create_audit_log(
        db=db,
        tenant_id=tenant_id,
        user_id=user_id,
        action="create",
        entity_type="purchase_order",
        entity_id=po.id,
        details={
            "po_number": po.po_number,
            "total_amount": str(po.total_amount),
        },
    )

    await db.commit()
    # Eager-load items before returning to prevent serialization issues
    po_result = await db.execute(
        select(PurchaseOrder)
        .where(PurchaseOrder.id == po.id)
        .options(selectinload(PurchaseOrder.items))
    )
    return po_result.scalar_one()


async def list_purchase_orders(
    db: AsyncSession, tenant_id: uuid.UUID
) -> list[PurchaseOrder]:
    result = await db.execute(
        select(PurchaseOrder)
        .where(PurchaseOrder.tenant_id == tenant_id)
        .options(selectinload(PurchaseOrder.items))
        .order_by(PurchaseOrder.created_at.desc())
    )
    return list(result.scalars().all())


async def get_purchase_order(
    db: AsyncSession, tenant_id: uuid.UUID, purchase_order_id: uuid.UUID
) -> PurchaseOrder:
    result = await db.execute(
        select(PurchaseOrder)
        .where(
            PurchaseOrder.id == purchase_order_id,
            PurchaseOrder.tenant_id == tenant_id,
        )
        .options(selectinload(PurchaseOrder.items))
    )
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Purchase order not found",
        )
    return po


async def receive_purchase_order(
    db: AsyncSession, tenant_id: uuid.UUID, purchase_order_id: uuid.UUID, user_id: uuid.UUID
) -> PurchaseOrder:
    # 1. Row-level locking to prevent concurrent receives
    result = await db.execute(
        select(PurchaseOrder)
        .where(
            PurchaseOrder.id == purchase_order_id,
            PurchaseOrder.tenant_id == tenant_id,
        )
        .options(selectinload(PurchaseOrder.items))
        .with_for_update()
    )
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Purchase order not found",
        )

    # 2. Reject if not PENDING (Double-Receive Protection)
    if po.status != PurchaseOrderStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Purchase order status must be PENDING to receive. Current: {po.status}",
        )

    # 3. Transition status and set received timestamp
    po.status = PurchaseOrderStatus.RECEIVED
    po.received_at = datetime.now(timezone.utc)

    # 4. Atomic execution: update stock levels and create linked inventory transactions
    for item in po.items:
        product_result = await db.execute(
            select(Product)
            .where(Product.id == item.product_id, Product.tenant_id == tenant_id)
            .with_for_update()
        )
        product = product_result.scalar_one_or_none()
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product with ID {item.product_id} not found",
            )

        # Increment stock
        product.stock_quantity += item.quantity

        # Create trace-linked inventory transaction
        transaction = InventoryTransaction(
            tenant_id=tenant_id,
            product_id=item.product_id,
            transaction_type=TransactionType.IN,
            quantity=item.quantity,
            notes=f"Received via Purchase Order {po.po_number}",
            purchase_order_id=po.id,
        )
        db.add(transaction)

    await create_audit_log(
        db=db,
        tenant_id=tenant_id,
        user_id=user_id,
        action="receive",
        entity_type="purchase_order",
        entity_id=po.id,
        details={
            "po_number": po.po_number,
            "total_amount": str(po.total_amount),
        },
    )

    from app.services.notification_service import NotificationService
    from app.models.enums import NotificationType

    placeholders = {
        "po_number": po.po_number,
        "amount": str(po.total_amount)
    }
    await NotificationService.trigger_staff_notification(
        db=db,
        tenant_id=tenant_id,
        notification_type=NotificationType.PURCHASE_ORDER_RECEIVED,
        placeholders=placeholders,
        related_entity_type="purchase_order",
        related_entity_id=po.id
    )

    await db.commit()
    # Eager-load items before returning to prevent serialization issues
    po_result = await db.execute(
        select(PurchaseOrder)
        .where(PurchaseOrder.id == po.id)
        .options(selectinload(PurchaseOrder.items))
    )
    return po_result.scalar_one()


async def cancel_purchase_order(
    db: AsyncSession, tenant_id: uuid.UUID, purchase_order_id: uuid.UUID, user_id: uuid.UUID
) -> PurchaseOrder:
    # Get purchase order
    po = await get_purchase_order(db, tenant_id, purchase_order_id)

    # Only allowed if status == PENDING
    if po.status != PurchaseOrderStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel purchase order with status: {po.status}",
        )

    po.status = PurchaseOrderStatus.CANCELLED

    await create_audit_log(
        db=db,
        tenant_id=tenant_id,
        user_id=user_id,
        action="cancel",
        entity_type="purchase_order",
        entity_id=po.id,
        details={
            "po_number": po.po_number,
        },
    )

    await db.commit()
    # Eager-load items before returning to prevent serialization issues
    po_result = await db.execute(
        select(PurchaseOrder)
        .where(PurchaseOrder.id == po.id)
        .options(selectinload(PurchaseOrder.items))
    )
    return po_result.scalar_one()
