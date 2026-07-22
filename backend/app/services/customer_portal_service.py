import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import List, Optional
from sqlalchemy import select, func, case
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from sqlalchemy.orm import selectinload

from app.models.sales_order import SalesOrder
from app.models.customer import Customer
from app.models.enums import SalesOrderStatus
from app.models.shipment import Shipment
from app.models.notification import Notification
from app.schemas.sales_order import SalesOrderOut, SalesOrderItemOut
from app.schemas.shipment import ShipmentEventOut
from app.schemas.customer_portal import (
    CustomerDashboardOut,
    OrderTrackingTimeline,
    OrderTimelineEvent,
    CustomerProfileOut
)

async def get_customer_profile(db: AsyncSession, tenant_id: uuid.UUID, customer_id: uuid.UUID) -> CustomerProfileOut:
    result = await db.execute(
        select(Customer).where(Customer.tenant_id == tenant_id, Customer.id == customer_id)
    )
    customer = result.scalar_one_or_none()
    if not customer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
    
    return CustomerProfileOut.model_validate(customer)

async def get_customer_dashboard(db: AsyncSession, tenant_id: uuid.UUID, customer_id: uuid.UUID) -> CustomerDashboardOut:
    from app.models.payment import Payment
    from app.models.enums import PaymentStatus

    # Aggregates for dashboard
    stmt = select(
        func.count(SalesOrder.id).label("total_orders"),
        func.sum(
            case(
                (SalesOrder.status.in_([SalesOrderStatus.PENDING, SalesOrderStatus.PENDING_PAYMENT]), 1),
                else_=0
            )
        ).label("pending_orders"),
        func.sum(
            case(
                (SalesOrder.status == SalesOrderStatus.SHIPPED, 1),
                else_=0
            )
        ).label("shipped_orders"),
        func.sum(
            case(
                (SalesOrder.status == SalesOrderStatus.DELIVERED, 1),
                else_=0
            )
        ).label("delivered_orders"),
        func.coalesce(
            func.sum(
                case(
                    (SalesOrder.status.notin_([SalesOrderStatus.CANCELLED, SalesOrderStatus.REFUNDED]), SalesOrder.total_amount),
                    else_=0
                )
            ),
            Decimal("0.00")
        ).label("total_spend"),
    ).outerjoin(Payment, SalesOrder.id == Payment.sales_order_id).where(SalesOrder.tenant_id == tenant_id, SalesOrder.customer_id == customer_id)

    result = await db.execute(stmt)
    row = result.fetchone()

    if row is None:
        return CustomerDashboardOut(
            total_orders=0,
            pending_orders=0,
            shipped_orders=0,
            delivered_orders=0,
            total_spend=Decimal("0.00"),
        )

    return CustomerDashboardOut(
        total_orders=row.total_orders or 0,
        pending_orders=row.pending_orders or 0,
        shipped_orders=row.shipped_orders or 0,
        delivered_orders=row.delivered_orders or 0,
        total_spend=row.total_spend or Decimal("0.00"),
    )

async def list_customer_orders(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    customer_id: uuid.UUID,
    order_status: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    order_number: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
) -> List[SalesOrderOut]:
    stmt = select(SalesOrder).where(
        SalesOrder.tenant_id == tenant_id, 
        SalesOrder.customer_id == customer_id
    ).options(selectinload(SalesOrder.items))

    if order_status:
        try:
            enum_status = SalesOrderStatus(order_status.lower())
            stmt = stmt.where(SalesOrder.status == enum_status)
        except ValueError:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid order status")
    
    if start_date:
        stmt = stmt.where(SalesOrder.created_at >= start_date)
    
    if end_date:
        stmt = stmt.where(SalesOrder.created_at <= end_date)
        
    if order_number:
        stmt = stmt.where(SalesOrder.order_number.ilike(f"%{order_number}%"))

    stmt = stmt.order_by(SalesOrder.created_at.desc()).offset(skip).limit(limit)

    result = await db.execute(stmt)
    orders = result.scalars().all()
    
    # We map them to out models
    out = []
    for order in orders:
        items_out = [
            SalesOrderItemOut(
                id=item.id,
                sales_order_id=item.sales_order_id,
                product_id=item.product_id,
                quantity=item.quantity,
                unit_price=item.unit_price,
                line_total=item.line_total,
            )
            for item in order.items
        ]
        order_out = SalesOrderOut(
            id=order.id,
            tenant_id=order.tenant_id,
            customer_id=order.customer_id,
            status=order.status,
            order_number=order.order_number,
            subtotal_amount=order.subtotal_amount,
            tax_amount=order.tax_amount,
            discount_amount=order.discount_amount,
            total_amount=order.total_amount,
            created_at=order.created_at,
            updated_at=order.updated_at,
            completed_at=order.completed_at,
            processing_at=order.processing_at,
            packed_at=order.packed_at,
            shipped_at=order.shipped_at,
            delivered_at=order.delivered_at,
            items=items_out
        )
        out.append(order_out)
        
    return out

async def get_customer_order(db: AsyncSession, tenant_id: uuid.UUID, customer_id: uuid.UUID, order_id: uuid.UUID) -> SalesOrderOut:
    stmt = select(SalesOrder).where(
        SalesOrder.id == order_id,
        SalesOrder.tenant_id == tenant_id,
        SalesOrder.customer_id == customer_id
    ).options(selectinload(SalesOrder.items))
    
    result = await db.execute(stmt)
    order = result.scalar_one_or_none()
    
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
        
    items_out = [
        SalesOrderItemOut(
            id=item.id,
            sales_order_id=item.sales_order_id,
            product_id=item.product_id,
            quantity=item.quantity,
            unit_price=item.unit_price,
            line_total=item.line_total,
        )
        for item in order.items
    ]
    return SalesOrderOut(
        id=order.id,
        tenant_id=order.tenant_id,
        customer_id=order.customer_id,
        status=order.status,
        order_number=order.order_number,
        subtotal_amount=order.subtotal_amount,
        tax_amount=order.tax_amount,
        discount_amount=order.discount_amount,
        total_amount=order.total_amount,
        created_at=order.created_at,
        updated_at=order.updated_at,
        completed_at=order.completed_at,
        processing_at=order.processing_at,
        packed_at=order.packed_at,
        shipped_at=order.shipped_at,
        delivered_at=order.delivered_at,
        items=items_out
    )

async def get_order_tracking_timeline(db: AsyncSession, tenant_id: uuid.UUID, customer_id: uuid.UUID, order_id: uuid.UUID) -> OrderTrackingTimeline:
    stmt = select(SalesOrder).where(
        SalesOrder.id == order_id,
        SalesOrder.tenant_id == tenant_id,
        SalesOrder.customer_id == customer_id
    ).options(
        selectinload(SalesOrder.shipment).selectinload(Shipment.events)
    )
    result = await db.execute(stmt)
    order = result.scalar_one_or_none()
    
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
        
    first_step_status = SalesOrderStatus.PENDING_PAYMENT.value if order.status == SalesOrderStatus.PENDING_PAYMENT else SalesOrderStatus.PENDING.value
    events = [
        OrderTimelineEvent(status=first_step_status, timestamp=order.created_at),
        OrderTimelineEvent(status=SalesOrderStatus.PROCESSING.value, timestamp=order.processing_at),
        OrderTimelineEvent(status=SalesOrderStatus.PACKED.value, timestamp=order.packed_at),
        OrderTimelineEvent(status=SalesOrderStatus.SHIPPED.value, timestamp=order.shipped_at),
        OrderTimelineEvent(status=SalesOrderStatus.DELIVERED.value, timestamp=order.delivered_at),
    ]
    
    if order.status == SalesOrderStatus.CANCELLED:
        events.append(OrderTimelineEvent(status=SalesOrderStatus.CANCELLED.value, timestamp=order.updated_at))
    elif order.status == SalesOrderStatus.REFUNDED:
        events.append(OrderTimelineEvent(status=SalesOrderStatus.REFUNDED.value, timestamp=order.updated_at))
        
    courier_provider = None
    tracking_number = None
    tracking_url = None
    estimated_delivery_at = None
    carrier_events = []
    
    if order.shipment:
        courier_provider = order.shipment.provider.value
        tracking_number = order.shipment.tracking_number
        tracking_url = order.shipment.tracking_url
        estimated_delivery_at = order.shipment.estimated_delivery_at
        carrier_events = [
            ShipmentEventOut.model_validate(evt)
            for evt in order.shipment.events
        ]
        
    return OrderTrackingTimeline(
        order_id=order.id,
        order_number=order.order_number,
        status=order.status.value,
        events=events,
        courier_provider=courier_provider,
        tracking_number=tracking_number,
        tracking_url=tracking_url,
        estimated_delivery_at=estimated_delivery_at,
        carrier_events=carrier_events
    )

async def get_customer_order_notifications(
    db: AsyncSession, tenant_id: uuid.UUID, customer_id: uuid.UUID, order_id: uuid.UUID
) -> List[Notification]:
    # 1. Fetch order and check ownership
    stmt = select(SalesOrder).where(
        SalesOrder.id == order_id,
        SalesOrder.tenant_id == tenant_id
    )
    result = await db.execute(stmt)
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )
    
    if order.customer_id != customer_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: You do not own this order"
        )

    # 2. Fetch notifications linked to this order
    notif_stmt = select(Notification).where(
        Notification.tenant_id == tenant_id,
        Notification.related_entity_type == "sales_order",
        Notification.related_entity_id == order_id
    ).order_by(Notification.created_at.desc())
    
    notif_res = await db.execute(notif_stmt)
    return list(notif_res.scalars().all())
