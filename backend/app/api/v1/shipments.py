import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Header, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.database.session import get_db
from app.core.config import settings
from app.models.user import User
from app.models.tenant import Tenant
from app.models.shipment import Shipment, ShipmentEvent
from app.models.sales_order import SalesOrder
from app.models.enums import CourierProvider, ShipmentStatus, SalesOrderStatus, UserRole
from app.api.v1.deps import get_admin_user, get_current_user, get_current_tenant, rate_limit
from app.schemas.shipment import ShipmentOut, ShipmentCreate, ShipmentEventCreate, WebhookPayload
from app.services.shipping_provider import get_shipping_provider
from app.services.order_management_service import update_order_status
from app.services.audit_log_service import create_audit_log

router = APIRouter()


@router.post("/", response_model=ShipmentOut)
async def create_shipment_api(
    data: ShipmentCreate,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    # Lock the SalesOrder
    order_res = await db.execute(
        select(SalesOrder)
        .where(SalesOrder.id == data.sales_order_id, SalesOrder.tenant_id == tenant.id)
        .options(selectinload(SalesOrder.customer))
        .with_for_update()
    )
    so = order_res.scalar_one_or_none()
    if not so:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sales order not found"
        )

    # Check if shipment already exists
    exist_res = await db.execute(
        select(Shipment).where(Shipment.sales_order_id == data.sales_order_id)
    )
    if exist_res.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Shipment already exists for this order"
        )

    # Validate state progression
    if so.status not in [SalesOrderStatus.PACKED, SalesOrderStatus.PROCESSING]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot create shipment for order in {so.status.value} status"
        )

    now = datetime.now(timezone.utc)
    recipient_name = so.customer.name if so.customer else "Valued Customer"
    shipping_address = so.customer.address if so.customer and so.customer.address else "No Address Provided"

    tracking_num = data.tracking_number
    tracking_url = data.tracking_url
    est_delivery = data.estimated_delivery_at
    carrier_serv = data.carrier_service

    # Auto-generate if courier is standard and details are omitted
    if not tracking_num:
        provider_service = get_shipping_provider(data.provider)
        shipping_info = await provider_service.create_shipment(
            tenant_id=tenant.id,
            recipient_name=recipient_name,
            shipping_address=shipping_address,
            order_number=so.order_number
        )
        tracking_num = shipping_info["tracking_number"]
        tracking_url = shipping_info["tracking_url"]
        est_delivery = shipping_info["estimated_delivery_at"]
        carrier_serv = shipping_info["carrier_service"]

    # Create shipment record
    shipment = Shipment(
        id=uuid.uuid4(),
        tenant_id=tenant.id,
        sales_order_id=so.id,
        provider=data.provider,
        tracking_number=tracking_num,
        tracking_url=tracking_url,
        carrier_service=carrier_serv,
        status=ShipmentStatus.LABEL_CREATED,
        estimated_delivery_at=est_delivery,
        shipped_at=now,
        recipient_name=recipient_name,
        shipping_address=shipping_address,
        metadata_json={
            "created_by": str(current_user.id),
            "manual_entry": True
        }
    )
    db.add(shipment)
    await db.flush()

    # Create initial shipment event
    event = ShipmentEvent(
        id=uuid.uuid4(),
        shipment_id=shipment.id,
        status=ShipmentStatus.LABEL_CREATED,
        location="Store Facility",
        description="Shipment registered and label created.",
        timestamp=now
    )
    db.add(event)
    await db.flush()

    # Automatically transition order to SHIPPED if it is not already
    if so.status != SalesOrderStatus.SHIPPED:
        await update_order_status(db, tenant.id, so.id, SalesOrderStatus.SHIPPED, current_user.id)

    # Log action
    await create_audit_log(
        db=db,
        tenant_id=tenant.id,
        user_id=current_user.id,
        action="shipment_created",
        entity_type="shipment",
        entity_id=shipment.id,
        details={
            "order_number": so.order_number,
            "provider": shipment.provider.value,
            "tracking_number": shipment.tracking_number,
        }
    )

    await db.commit()
    # Refresh to load relationships
    shipment_refresh = await db.execute(
        select(Shipment)
        .where(Shipment.id == shipment.id)
        .options(selectinload(Shipment.events))
    )
    return shipment_refresh.scalar_one()


@router.get("/{id}", response_model=ShipmentOut)
async def get_shipment_details(
    id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Shipment)
        .where(Shipment.id == id, Shipment.tenant_id == tenant.id)
        .options(selectinload(Shipment.events), selectinload(Shipment.sales_order))
    )
    shipment = result.scalar_one_or_none()
    if not shipment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shipment record not found"
        )

    # RBAC Enforcement: Customer can only access their own order's shipment
    if current_user.role == UserRole.CUSTOMER:
        if not shipment.sales_order or shipment.sales_order.customer_id != current_user.customer_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to access this shipment's details"
            )

    return shipment


@router.post("/{id}/events", response_model=ShipmentOut)
async def add_shipment_event(
    id: uuid.UUID,
    data: ShipmentEventCreate,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Shipment)
        .where(Shipment.id == id, Shipment.tenant_id == tenant.id)
        .options(
            selectinload(Shipment.events),
            selectinload(Shipment.sales_order).selectinload(SalesOrder.customer)
        )
        .with_for_update()
    )
    shipment = result.scalar_one_or_none()
    if not shipment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shipment record not found"
        )

    now = data.timestamp or datetime.now(timezone.utc)
    shipment.status = data.status
    shipment.updated_at = datetime.now(timezone.utc)
    
    if data.status == ShipmentStatus.DELIVERED:
        shipment.delivered_at = now
    elif data.status == ShipmentStatus.IN_TRANSIT and not shipment.shipped_at:
        shipment.shipped_at = now

    event = ShipmentEvent(
        id=uuid.uuid4(),
        shipment_id=shipment.id,
        status=data.status,
        location=data.location,
        description=data.description,
        timestamp=now
    )
    db.add(event)
    await db.flush()

    # Audit log categorization
    audit_action = f"shipment_{data.status.value}"
    if data.status == ShipmentStatus.IN_TRANSIT:
        audit_action = "shipment_dispatched"
    elif data.status == ShipmentStatus.LABEL_CREATED:
        audit_action = "tracking_assigned"

    await create_audit_log(
        db=db,
        tenant_id=tenant.id,
        user_id=current_user.id,
        action=audit_action,
        entity_type="shipment",
        entity_id=shipment.id,
        details={
            "order_number": shipment.sales_order.order_number,
            "tracking_number": shipment.tracking_number,
            "description": data.description,
        }
    )

    # Sync linked order if delivered
    if data.status == ShipmentStatus.DELIVERED:
        await update_order_status(db, tenant.id, shipment.sales_order_id, SalesOrderStatus.DELIVERED, current_user.id)

    # Trigger Shipment Notification
    from app.services.notification_service import NotificationService
    from app.models.enums import NotificationType
    
    notif_type = None
    if shipment.status == ShipmentStatus.IN_TRANSIT:
        notif_type = NotificationType.SHIPMENT_DISPATCHED
    elif shipment.status == ShipmentStatus.OUT_FOR_DELIVERY:
        notif_type = NotificationType.OUT_FOR_DELIVERY
    elif shipment.status == ShipmentStatus.DELIVERED:
        notif_type = NotificationType.ORDER_DELIVERED

    if notif_type and shipment.sales_order:
        await NotificationService.trigger_order_notification(
            db, shipment.tenant_id, shipment.sales_order, notif_type,
            tracking_number=shipment.tracking_number,
            courier_provider=shipment.provider.value
        )

    await db.commit()

    # Return refreshed record
    shipment_refresh = await db.execute(
        select(Shipment)
        .where(Shipment.id == id)
        .options(selectinload(Shipment.events), selectinload(Shipment.sales_order))
    )
    return shipment_refresh.scalar_one()


@router.post(
    "/webhook",
    summary="Courier shipment webhook",
    description="Processes tracking events received from external shipping providers. Limited to 60 requests per minute.",
    dependencies=[Depends(rate_limit(settings.RATE_LIMIT_WEBHOOK_MAX, settings.RATE_LIMIT_WEBHOOK_WINDOW))]
)
async def process_courier_webhook(
    payload: WebhookPayload,
    x_webhook_signature: str = Header(..., alias="X-Webhook-Signature"),
    db: AsyncSession = Depends(get_db),
):
    # Authenticate webhook signature
    if x_webhook_signature != settings.SHIPPING_WEBHOOK_SECRET:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid signature"
        )

    # Resolve shipment by tracking number and provider
    result = await db.execute(
        select(Shipment)
        .where(
            Shipment.provider == payload.provider,
            Shipment.tracking_number == payload.tracking_number
        )
        .options(
            selectinload(Shipment.events),
            selectinload(Shipment.sales_order).selectinload(SalesOrder.customer)
        )
        .with_for_update()
    )
    shipment = result.scalar_one_or_none()
    if not shipment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shipment not found for tracking number"
        )

    now = payload.timestamp or datetime.now(timezone.utc)
    shipment.status = payload.status
    shipment.updated_at = datetime.now(timezone.utc)
    
    if payload.status == ShipmentStatus.DELIVERED:
        shipment.delivered_at = now
    elif payload.status == ShipmentStatus.IN_TRANSIT and not shipment.shipped_at:
        shipment.shipped_at = now

    event = ShipmentEvent(
        id=uuid.uuid4(),
        shipment_id=shipment.id,
        status=payload.status,
        location=payload.location,
        description=payload.description,
        timestamp=now
    )
    db.add(event)
    await db.flush()

    # Log webhook event
    system_user_id = uuid.UUID(int=0)
    await create_audit_log(
        db=db,
        tenant_id=shipment.tenant_id,
        user_id=system_user_id,
        action="webhook_received",
        entity_type="shipment",
        entity_id=shipment.id,
        details={
            "tracking_number": payload.tracking_number,
            "status": payload.status.value,
            "event": payload.event,
            "provider": payload.provider.value,
        }
    )
    await create_audit_log(
        db=db,
        tenant_id=shipment.tenant_id,
        user_id=system_user_id,
        action="shipment_event_received",
        entity_type="shipment",
        entity_id=shipment.id,
        details={
            "order_number": shipment.sales_order.order_number,
            "tracking_number": shipment.tracking_number,
            "status": payload.status.value,
            "event": payload.event,
        }
    )

    # Sync linked order if delivered
    if payload.status == ShipmentStatus.DELIVERED:
        await update_order_status(db, shipment.tenant_id, shipment.sales_order_id, SalesOrderStatus.DELIVERED, system_user_id)
    elif payload.status == ShipmentStatus.RETURNED:
        await create_audit_log(
            db=db,
            tenant_id=shipment.tenant_id,
            user_id=system_user_id,
            action="shipment_returned",
            entity_type="shipment",
            entity_id=shipment.id,
            details={
                "order_number": shipment.sales_order.order_number,
                "tracking_number": shipment.tracking_number,
            }
        )
    elif payload.status == ShipmentStatus.FAILED_DELIVERY:
        await create_audit_log(
            db=db,
            tenant_id=shipment.tenant_id,
            user_id=system_user_id,
            action="shipment_failed_delivery",
            entity_type="shipment",
            entity_id=shipment.id,
            details={
                "order_number": shipment.sales_order.order_number,
                "tracking_number": shipment.tracking_number,
            }
        )

    # Trigger Shipment Webhook Notification
    from app.services.notification_service import NotificationService
    from app.models.enums import NotificationType
    
    notif_type = None
    if shipment.status == ShipmentStatus.IN_TRANSIT:
        notif_type = NotificationType.SHIPMENT_DISPATCHED
    elif shipment.status == ShipmentStatus.OUT_FOR_DELIVERY:
        notif_type = NotificationType.OUT_FOR_DELIVERY
    elif shipment.status == ShipmentStatus.DELIVERED:
        notif_type = NotificationType.ORDER_DELIVERED

    if notif_type and shipment.sales_order:
        await NotificationService.trigger_order_notification(
            db, shipment.tenant_id, shipment.sales_order, notif_type,
            tracking_number=shipment.tracking_number,
            courier_provider=shipment.provider.value
        )

    await db.commit()
    return {"status": "ok"}
