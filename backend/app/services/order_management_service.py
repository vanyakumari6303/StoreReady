import uuid
from datetime import datetime, timezone
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from app.models.sales_order import SalesOrder
from app.models.product import Product
from app.models.inventory_transaction import InventoryTransaction
from app.models.enums import SalesOrderStatus, TransactionType
from app.services.audit_log_service import create_audit_log
from app.services.alert_service import AlertService


async def list_orders(
    db: AsyncSession, tenant_id: uuid.UUID, 
    order_status: SalesOrderStatus | None = None,
    customer_id: uuid.UUID | None = None,
    skip: int = 0, limit: int = 100
) -> list[SalesOrder]:
    query = select(SalesOrder).where(SalesOrder.tenant_id == tenant_id)
    if order_status:
        query = query.where(SalesOrder.status == order_status)
    if customer_id:
        query = query.where(SalesOrder.customer_id == customer_id)
    
    query = query.order_by(SalesOrder.created_at.desc()).offset(skip).limit(limit)
    # Eager load items and customer for standard listing if needed, though schema handles it
    query = query.options(selectinload(SalesOrder.items))
    
    result = await db.execute(query)
    return list(result.scalars().all())


async def get_order(
    db: AsyncSession, tenant_id: uuid.UUID, order_id: uuid.UUID
) -> SalesOrder:
    result = await db.execute(
        select(SalesOrder)
        .where(SalesOrder.id == order_id, SalesOrder.tenant_id == tenant_id)
        .options(selectinload(SalesOrder.items))
    )
    so = result.scalar_one_or_none()
    if not so:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )
    return so


async def update_order_status(
    db: AsyncSession, tenant_id: uuid.UUID, order_id: uuid.UUID, 
    new_status: SalesOrderStatus, user_id: uuid.UUID
) -> SalesOrder:
    # 1. Lock the order
    result = await db.execute(
        select(SalesOrder)
        .where(SalesOrder.id == order_id, SalesOrder.tenant_id == tenant_id)
        .options(
            selectinload(SalesOrder.items),
            selectinload(SalesOrder.customer),
            selectinload(SalesOrder.shipment)
        )
        .with_for_update()
    )
    so = result.scalar_one_or_none()
    if not so:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )

    current_status = so.status

    # If same status, do nothing
    if current_status == new_status:
        return so

    # 2. Cancellation and Refund rules
    if new_status in [SalesOrderStatus.CANCELLED, SalesOrderStatus.REFUNDED]:
        if new_status == SalesOrderStatus.CANCELLED:
            if current_status not in [SalesOrderStatus.PENDING, SalesOrderStatus.PENDING_PAYMENT, SalesOrderStatus.PROCESSING]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Cannot cancel order in {current_status} status"
                )
        elif new_status == SalesOrderStatus.REFUNDED:
            if current_status not in [SalesOrderStatus.DELIVERED, SalesOrderStatus.PROCESSING]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Cannot refund order in {current_status} status"
                )

        # Trigger Refund to Provider if prepaid (Razorpay) and has a COMPLETED payment
        from app.models.payment import Payment
        from app.models.enums import PaymentStatus, PaymentProvider
        from app.services.payment_provider import get_payment_provider

        payment_res = await db.execute(
            select(Payment)
            .where(Payment.sales_order_id == order_id)
            .with_for_update()
        )
        payment = payment_res.scalar_one_or_none()
        if payment:
            if payment.status == PaymentStatus.COMPLETED:
                if payment.provider == PaymentProvider.RAZORPAY:
                    provider_service = get_payment_provider(PaymentProvider.RAZORPAY)
                    if payment.provider_payment_id is None:
                        raise ValueError("Provider payment ID is missing for refund")
                    refund_res = await provider_service.refund_payment(tenant_id, payment.provider_payment_id, payment.amount)
                    
                    # Update metadata_json["refund_response"]
                    current_meta = payment.metadata_json or {}
                    if "order_create_response" not in current_meta:
                        current_meta["order_create_response"] = current_meta.get("raw_response")
                    if "verification_response" not in current_meta:
                        current_meta["verification_response"] = None
                    if "webhook_events" not in current_meta:
                        current_meta["webhook_events"] = []
                    current_meta["refund_response"] = refund_res
                    payment.metadata_json = current_meta
                    
                    from sqlalchemy.orm.attributes import flag_modified
                    flag_modified(payment, "metadata_json")
                payment.status = PaymentStatus.REFUNDED
                payment.updated_at = datetime.now(timezone.utc)
            elif payment.status == PaymentStatus.PENDING:
                payment.status = PaymentStatus.FAILED
                payment.updated_at = datetime.now(timezone.utc)

        # Restore inventory based on previous deductions (if any)
        # Check if there are OUT transactions for this order
        transactions_res = await db.execute(
            select(InventoryTransaction).where(
                InventoryTransaction.sales_order_id == order_id,
                InventoryTransaction.transaction_type == TransactionType.OUT
            )
        )
        out_txs = transactions_res.scalars().all()

        # We group by product in case of multiple transactions
        restores: dict[uuid.UUID, int] = {}
        for tx in out_txs:
            restores[tx.product_id] = restores.get(tx.product_id, 0) + tx.quantity
            
        for p_id, qty_to_restore in restores.items():
            prod_result = await db.execute(
                select(Product)
                .where(Product.id == p_id, Product.tenant_id == tenant_id)
                .with_for_update()
            )
            product = prod_result.scalar_one_or_none()
            if product:
                product.stock_quantity += qty_to_restore
                # Create IN transaction
                action_text = "refunded" if new_status == SalesOrderStatus.REFUNDED else "cancelled"
                transaction = InventoryTransaction(
                    tenant_id=tenant_id,
                    product_id=p_id,
                    transaction_type=TransactionType.IN,
                    quantity=qty_to_restore,
                    notes=f"Inventory restored from {action_text} order {so.order_number}",
                    sales_order_id=so.id,
                )
                db.add(transaction)
                await db.flush()
                # Trigger alerts for tenant since inventory changed
                await AlertService.generate_alerts_for_tenant(db, tenant_id)
        
    else:
        # 3. Standard state machine rules (forward progression only)
        # Expected lifecycle: PENDING_PAYMENT → PROCESSING → PACKED → SHIPPED → DELIVERED
        # Support legacy PENDING as well
        valid_transitions = {
            SalesOrderStatus.PENDING: [SalesOrderStatus.PROCESSING, SalesOrderStatus.COMPLETED, SalesOrderStatus.CANCELLED],
            SalesOrderStatus.PENDING_PAYMENT: [SalesOrderStatus.PROCESSING, SalesOrderStatus.CANCELLED],
            SalesOrderStatus.PROCESSING: [SalesOrderStatus.PACKED, SalesOrderStatus.CANCELLED],
            SalesOrderStatus.PACKED: [SalesOrderStatus.SHIPPED],
            SalesOrderStatus.SHIPPED: [SalesOrderStatus.DELIVERED],
            SalesOrderStatus.DELIVERED: [SalesOrderStatus.REFUNDED],
            SalesOrderStatus.COMPLETED: [],
            SalesOrderStatus.CANCELLED: [],
            SalesOrderStatus.REFUNDED: []
        }

        if new_status not in valid_transitions.get(current_status, []):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid transition from {current_status} to {new_status}"
            )

    # 4. Update status and timestamps
    so.status = new_status
    now = datetime.now(timezone.utc)
    
    if new_status == SalesOrderStatus.PROCESSING:
        so.processing_at = now
    elif new_status == SalesOrderStatus.PACKED:
        so.packed_at = now
    elif new_status == SalesOrderStatus.SHIPPED:
        so.shipped_at = now
        # Auto-create Shipment if it does not exist
        from app.models.shipment import Shipment, ShipmentEvent
        from app.models.enums import CourierProvider, ShipmentStatus
        from app.services.shipping_provider import get_shipping_provider

        # Check if shipment already exists
        shipment_res = await db.execute(
            select(Shipment).where(Shipment.sales_order_id == order_id)
        )
        shipment = shipment_res.scalar_one_or_none()
        if not shipment:
            provider = CourierProvider.CUSTOM
            provider_service = get_shipping_provider(provider)
            recipient_name = so.customer.name if so.customer else "Valued Customer"
            shipping_address = so.customer.address if so.customer and so.customer.address else "No Address Provided"
            
            shipping_info = await provider_service.create_shipment(
                tenant_id=tenant_id,
                recipient_name=recipient_name,
                shipping_address=shipping_address,
                order_number=so.order_number
            )
            
            shipment = Shipment(
                id=uuid.uuid4(),
                tenant_id=tenant_id,
                sales_order_id=order_id,
                provider=provider,
                tracking_number=shipping_info["tracking_number"],
                tracking_url=shipping_info["tracking_url"],
                carrier_service=shipping_info["carrier_service"],
                status=ShipmentStatus.LABEL_CREATED,
                estimated_delivery_at=shipping_info["estimated_delivery_at"],
                shipped_at=now,
                recipient_name=recipient_name,
                shipping_address=shipping_address,
                metadata_json={
                    "creation_response": {
                        "tracking_number": shipping_info["tracking_number"],
                        "estimated_delivery_at": shipping_info["estimated_delivery_at"].isoformat() if shipping_info["estimated_delivery_at"] else None
                    }
                }
            )
            db.add(shipment)
            await db.flush()

            # Create shipment event
            event = ShipmentEvent(
                id=uuid.uuid4(),
                shipment_id=shipment.id,
                status=ShipmentStatus.LABEL_CREATED,
                location="Store Facility",
                description="Shipping label created and package packed.",
                timestamp=now
            )
            db.add(event)
            await db.flush()

            # Create Audit Log for shipment created
            await create_audit_log(
                db=db,
                tenant_id=tenant_id,
                user_id=user_id,
                action="shipment_created",
                entity_type="shipment",
                entity_id=shipment.id,
                details={
                    "order_number": so.order_number,
                    "provider": provider.value,
                    "tracking_number": shipment.tracking_number,
                }
            )
    elif new_status == SalesOrderStatus.DELIVERED:
        so.delivered_at = now
        # Update shipment status if it exists and is not already delivered
        from app.models.shipment import Shipment, ShipmentEvent
        from app.models.enums import ShipmentStatus
        shipment_res = await db.execute(
            select(Shipment).where(Shipment.sales_order_id == order_id)
        )
        shipment = shipment_res.scalar_one_or_none()
        if shipment and shipment.status != ShipmentStatus.DELIVERED:
            shipment.status = ShipmentStatus.DELIVERED
            shipment.delivered_at = now
            shipment.updated_at = now
            
            event = ShipmentEvent(
                id=uuid.uuid4(),
                shipment_id=shipment.id,
                status=ShipmentStatus.DELIVERED,
                location="Destination Address",
                description="Package successfully delivered to recipient.",
                timestamp=now
            )
            db.add(event)
            await db.flush()

            await create_audit_log(
                db=db,
                tenant_id=tenant_id,
                user_id=user_id,
                action="shipment_delivered",
                entity_type="shipment",
                entity_id=shipment.id,
                details={
                    "order_number": so.order_number,
                    "tracking_number": shipment.tracking_number,
                }
            )

        # Auto-complete COD payment
        from app.models.payment import Payment
        from app.models.enums import PaymentStatus, PaymentProvider
        payment_res = await db.execute(
            select(Payment).where(Payment.sales_order_id == order_id)
        )
        payment = payment_res.scalar_one_or_none()
        if payment and payment.provider == PaymentProvider.COD and payment.status == PaymentStatus.PENDING:
            payment.status = PaymentStatus.COMPLETED
            payment.payment_method = "cash"
            payment.updated_at = now
    elif new_status == SalesOrderStatus.COMPLETED:
        so.completed_at = now

    # 5. Audit Logging
    await create_audit_log(
        db=db,
        tenant_id=tenant_id,
        user_id=user_id,
        action="order_status_changed",
        entity_type="sales_order",
        entity_id=so.id,
        details={
            "before_status": current_status,
            "after_status": new_status,
        },
    )

    # 6. Trigger Notifications
    from app.services.notification_service import NotificationService
    from app.models.enums import NotificationType

    if new_status == SalesOrderStatus.PROCESSING:
        await NotificationService.trigger_order_notification(db, tenant_id, so, NotificationType.ORDER_PROCESSING)
    elif new_status == SalesOrderStatus.SHIPPED:
        shipment_obj = None
        if 'shipment' in locals() and shipment:
            shipment_obj = shipment
        else:
            from app.models.shipment import Shipment
            shipment_res = await db.execute(select(Shipment).where(Shipment.sales_order_id == order_id))
            shipment_obj = shipment_res.scalar_one_or_none()
        
        tracking_number = shipment_obj.tracking_number if shipment_obj else None
        courier_provider = shipment_obj.provider.value if shipment_obj else None
        await NotificationService.trigger_order_notification(
            db, tenant_id, so, NotificationType.ORDER_SHIPPED,
            tracking_number=tracking_number, courier_provider=courier_provider
        )
    elif new_status == SalesOrderStatus.DELIVERED:
        await NotificationService.trigger_order_notification(db, tenant_id, so, NotificationType.ORDER_DELIVERED)
    elif new_status == SalesOrderStatus.CANCELLED:
        await NotificationService.trigger_order_notification(db, tenant_id, so, NotificationType.ORDER_CANCELLED)
    elif new_status == SalesOrderStatus.REFUNDED:
        await NotificationService.trigger_order_notification(db, tenant_id, so, NotificationType.ORDER_REFUNDED)

    await db.commit()

    # Eager load items again
    so_result = await db.execute(
        select(SalesOrder)
        .where(SalesOrder.id == so.id)
        .options(selectinload(SalesOrder.items))
    )
    return so_result.scalar_one()


async def get_customer_order_history(
    db: AsyncSession, tenant_id: uuid.UUID, customer_id: uuid.UUID
) -> list[SalesOrder]:
    result = await db.execute(
        select(SalesOrder)
        .where(SalesOrder.tenant_id == tenant_id, SalesOrder.customer_id == customer_id)
        .options(selectinload(SalesOrder.items))
        .order_by(SalesOrder.created_at.desc())
    )
    return list(result.scalars().all())
