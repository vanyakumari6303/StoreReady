import uuid
import json
from datetime import datetime, timezone
from typing import Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.orm.attributes import flag_modified

from app.database.session import get_db
from app.models.tenant import Tenant
from app.models.user import User
from app.models.payment import Payment
from app.models.settlement import Settlement
from app.models.sales_order import SalesOrder
from app.models.enums import PaymentStatus, SalesOrderStatus, PaymentProvider
from app.api.v1.deps import get_current_tenant, get_current_user, rate_limit
from app.schemas.payment import PaymentOut, PaymentVerifyRequest, PaymentRefundRequest, PaymentRefundResponse, PaymentCreateOrderResponse, PaymentCreateOrderRequest
from app.services.payment_provider import get_payment_provider
from app.services.audit_log_service import create_audit_log
from app.core.config import settings

router = APIRouter()


@router.post(
    "/create-order",
    response_model=PaymentCreateOrderResponse,
    summary="Create Razorpay payment order",
    description="Creates a Razorpay order for a sales order. Returns order details including Razorpay order ID and key for frontend integration.",
    dependencies=[Depends(rate_limit(settings.RATE_LIMIT_VERIFY_MAX, settings.RATE_LIMIT_VERIFY_WINDOW))]
)
async def create_payment_order(
    sales_order_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    # Find the sales order
    result = await db.execute(
        select(SalesOrder)
        .where(
            SalesOrder.tenant_id == tenant.id,
            SalesOrder.id == sales_order_id
        )
        .options(selectinload(SalesOrder.customer))
    )
    sales_order = result.scalar_one_or_none()
    if not sales_order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sales order not found"
        )

    # Check if payment already exists for this order
    payment_result = await db.execute(
        select(Payment)
        .where(Payment.sales_order_id == sales_order_id)
        .with_for_update()
    )
    payment = payment_result.scalar_one_or_none()

    if payment:
        # Payment record exists - check if we can reuse the Razorpay order
        if payment.provider == PaymentProvider.RAZORPAY and payment.provider_order_id:
            # Verify the order still exists in Razorpay
            provider_service = get_payment_provider(PaymentProvider.RAZORPAY)
            try:
                order_status = await provider_service.check_order_status(tenant.id, payment.provider_order_id)
                if order_status.get("status") == "pending":
                    # Return existing order details
                    from app.core.config import settings
                    key_id = settings.RAZORPAY_KEY_ID
                    return PaymentCreateOrderResponse(
                        provider_order_id=payment.provider_order_id,
                        amount=payment.amount,
                        currency=payment.currency,
                        receipt=payment.metadata_json.get("order_create_response", {}).get("receipt", "") if payment.metadata_json else "",
                        key_id=key_id,
                        raw_response=payment.metadata_json or {}
                    )
            except Exception:
                pass  # Fall through to create new order

    # Create new payment record if doesn't exist
    if not payment:
        payment = Payment(
            tenant_id=tenant.id,
            sales_order_id=sales_order_id,
            provider=PaymentProvider.RAZORPAY,
            amount=sales_order.total_amount,
            currency="INR",
            status=PaymentStatus.PENDING,
        )
        db.add(payment)
        await db.flush()

    # Create Razorpay order
    provider_service = get_payment_provider(PaymentProvider.RAZORPAY)
    order_res = await provider_service.create_order(tenant.id, sales_order.total_amount, "INR")

    # Update payment record with provider order ID
    payment.provider_order_id = order_res.get("provider_order_id")
    payment.metadata_json = {
        "order_create_response": order_res.get("raw_response"),
        "verification_response": None,
        "refund_response": None,
        "webhook_events": [],
    }
    from sqlalchemy.orm.attributes import flag_modified
    flag_modified(payment, "metadata_json")

    await db.commit()
    await db.refresh(payment)

    # Get Razorpay key for frontend
    from app.core.config import settings
    key_id = settings.RAZORPAY_KEY_ID

    return PaymentCreateOrderResponse(
        provider_order_id=order_res.get("provider_order_id"),
        amount=order_res.get("amount"),
        currency=order_res.get("currency"),
        receipt=order_res.get("receipt"),
        key_id=key_id,
        raw_response=order_res.get("raw_response", {})
    )


@router.post(
    "/create-order-pos",
    response_model=PaymentCreateOrderResponse,
    summary="Create Razorpay payment order for POS",
    description="Creates a Razorpay order for POS checkout without a sales order ID. Used for real-time POS payments.",
    dependencies=[Depends(rate_limit(settings.RATE_LIMIT_VERIFY_MAX, settings.RATE_LIMIT_VERIFY_WINDOW))]
)
async def create_payment_order_pos(
    data: PaymentCreateOrderRequest,
    current_user: User = Depends(get_current_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    # For POS, we don't have a sales_order_id - create a payment record with a reference
    # Create payment record with transaction reference
    payment = Payment(
        tenant_id=tenant.id,
        sales_order_id=None,  # Will be linked after checkout
        provider=PaymentProvider.RAZORPAY,
        amount=data.amount,
        currency=data.currency,
        status=PaymentStatus.PENDING,
    )
    db.add(payment)
    await db.flush()

    # Create Razorpay order
    provider_service = get_payment_provider(PaymentProvider.RAZORPAY)
    order_res = await provider_service.create_order(tenant.id, data.amount, data.currency)

    # Update payment record with provider order ID
    payment.provider_order_id = order_res.get("provider_order_id")
    payment.metadata_json = {
        "order_create_response": order_res.get("raw_response"),
        "verification_response": None,
        "refund_response": None,
        "webhook_events": [],
        "pos_reference": data.reference,  # Store POS reference for later linking
    }
    from sqlalchemy.orm.attributes import flag_modified
    flag_modified(payment, "metadata_json")

    await db.commit()
    await db.refresh(payment)

    # Get Razorpay key for frontend
    from app.core.config import settings
    key_id = settings.RAZORPAY_KEY_ID

    return PaymentCreateOrderResponse(
        provider_order_id=order_res.get("provider_order_id"),
        amount=order_res.get("amount"),
        currency=order_res.get("currency"),
        receipt=order_res.get("receipt"),
        key_id=key_id,
        raw_response=order_res.get("raw_response", {})
    )


@router.post(
    "/verify", 
    response_model=PaymentOut,
    summary="Verify payment signature",
    description="Verifies the Razorpay digital signature for a payment order to transition its status to COMPLETED.",
    dependencies=[Depends(rate_limit(settings.RATE_LIMIT_VERIFY_MAX, settings.RATE_LIMIT_VERIFY_WINDOW))]
)
async def verify_payment(
    data: PaymentVerifyRequest,
    current_user: User = Depends(get_current_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    # Lock/find the payment record inside transaction using with_for_update()
    result = await db.execute(
        select(Payment)
        .where(
            Payment.tenant_id == tenant.id,
            Payment.provider_order_id == data.razorpay_order_id
        )
        .options(selectinload(Payment.sales_order).selectinload(SalesOrder.customer))
        .with_for_update()
    )
    payment = result.scalar_one_or_none()
    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment record not found for the provided order ID"
        )

    # Double verification protection (Idempotency)
    if payment.status == PaymentStatus.COMPLETED:
        return payment

    # Build verification payload
    verify_payload = {
        "razorpay_order_id": data.razorpay_order_id,
        "razorpay_payment_id": data.razorpay_payment_id,
        "razorpay_signature": data.razorpay_signature,
    }

    provider_service = get_payment_provider(PaymentProvider.RAZORPAY)
    verified = await provider_service.verify_payment(tenant.id, verify_payload)

    # Prepare metadata
    current_meta = payment.metadata_json or {}
    if "order_create_response" not in current_meta:
        current_meta["order_create_response"] = current_meta.get("raw_response")
    if "verification_response" not in current_meta:
        current_meta["verification_response"] = None
    if "refund_response" not in current_meta:
        current_meta["refund_response"] = None
    if "webhook_events" not in current_meta:
        current_meta["webhook_events"] = []

    if verified:
        payment.status = PaymentStatus.COMPLETED
        payment.provider_payment_id = data.razorpay_payment_id
        payment.payment_method = "verified_digital"
        payment.updated_at = datetime.now(timezone.utc)

        current_meta["verification_response"] = verify_payload
        payment.metadata_json = current_meta
        flag_modified(payment, "metadata_json")

        # Update SalesOrder status to PROCESSING
        so = payment.sales_order
        so.status = SalesOrderStatus.PROCESSING
        so.processing_at = datetime.now(timezone.utc)
        so.updated_at = datetime.now(timezone.utc)

        await create_audit_log(
            db=db,
            tenant_id=tenant.id,
            user_id=current_user.id,
            action="payment_verified",
            entity_type="payment",
            entity_id=payment.id,
            details={
                "order_number": so.order_number,
                "provider_order_id": payment.provider_order_id,
                "provider_payment_id": payment.provider_payment_id,
            }
        )
        from app.services.notification_service import NotificationService
        from app.models.enums import NotificationType
        await NotificationService.trigger_order_notification(db, tenant.id, so, NotificationType.PAYMENT_COMPLETED)
        await db.commit()
        await db.refresh(payment)
        return payment
    else:
        payment.status = PaymentStatus.FAILED
        payment.updated_at = datetime.now(timezone.utc)

        current_meta["verification_response"] = {
            "error": "Signature verification failed",
            "payload": verify_payload
        }
        payment.metadata_json = current_meta
        flag_modified(payment, "metadata_json")

        so = payment.sales_order
        so.updated_at = datetime.now(timezone.utc)

        await create_audit_log(
            db=db,
            tenant_id=tenant.id,
            user_id=current_user.id,
            action="payment_failed",
            entity_type="payment",
            entity_id=payment.id,
            details={
                "order_number": so.order_number,
                "provider_order_id": payment.provider_order_id,
            }
        )
        from app.services.notification_service import NotificationService
        from app.models.enums import NotificationType
        await NotificationService.trigger_order_notification(db, tenant.id, so, NotificationType.PAYMENT_FAILED)
        await db.commit()
        await db.refresh(payment)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payment verification failed"
        )


@router.post(
    "/refund",
    response_model=PaymentRefundResponse,
    summary="Refund a payment",
    description="Initiates a refund for a completed Razorpay payment. Supports full or partial refunds.",
    dependencies=[Depends(rate_limit(settings.RATE_LIMIT_VERIFY_MAX, settings.RATE_LIMIT_VERIFY_WINDOW))]
)
async def refund_payment(
    data: PaymentRefundRequest,
    current_user: User = Depends(get_current_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    # Find payment record
    result = await db.execute(
        select(Payment)
        .where(
            Payment.tenant_id == tenant.id,
            Payment.provider_payment_id == data.provider_payment_id
        )
        .options(selectinload(Payment.sales_order).selectinload(SalesOrder.customer))
        .with_for_update()
    )
    payment = result.scalar_one_or_none()
    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment record not found for the provided payment ID"
        )

    # Verify payment is completed and belongs to Razorpay
    if payment.provider != PaymentProvider.RAZORPAY:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Refunds are only supported for Razorpay payments"
        )
    if payment.status != PaymentStatus.COMPLETED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot refund payment with status: {payment.status.value}"
        )

    # Verify amount
    if data.amount > payment.amount:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Refund amount cannot exceed payment amount"
        )

    # Process refund via provider
    provider_service = get_payment_provider(PaymentProvider.RAZORPAY)
    refund_res = await provider_service.refund_payment(tenant.id, payment.provider_payment_id, data.amount)

    # Update payment record
    current_meta = payment.metadata_json or {}
    if "order_create_response" not in current_meta:
        current_meta["order_create_response"] = current_meta.get("raw_response")
    if "verification_response" not in current_meta:
        current_meta["verification_response"] = None
    if "refund_response" not in current_meta:
        current_meta["refund_response"] = None
    if "webhook_events" not in current_meta:
        current_meta["webhook_events"] = []

    if data.amount >= payment.amount:
        # Full refund
        payment.status = PaymentStatus.REFUNDED
    # Partial refund - keep as COMPLETED but track in metadata

    payment.updated_at = datetime.now(timezone.utc)
    current_meta["refund_response"] = refund_res.get("raw_response")
    payment.metadata_json = current_meta
    flag_modified(payment, "metadata_json")

    so = payment.sales_order
    if so and data.amount >= payment.amount:
        # Full refund - update order status
        from app.services.order_management_service import update_order_status
        await update_order_status(
            db=db,
            tenant_id=tenant.id,
            order_id=payment.sales_order_id,
            new_status=SalesOrderStatus.REFUNDED,
            user_id=current_user.id
        )
    else:
        so.updated_at = datetime.now(timezone.utc)

    await create_audit_log(
        db=db,
        tenant_id=tenant.id,
        user_id=current_user.id,
        action="payment_refunded",
        entity_type="payment",
        entity_id=payment.id,
        details={
            "order_number": so.order_number if so else None,
            "provider_payment_id": payment.provider_payment_id,
            "refund_amount": str(data.amount),
            "refund_id": refund_res.get("provider_refund_id"),
            "full_refund": data.amount >= payment.amount,
        }
    )

    if so:
        from app.services.notification_service import NotificationService
        from app.models.enums import NotificationType
        await NotificationService.trigger_order_notification(db, tenant.id, so, NotificationType.ORDER_REFUNDED)

    await db.commit()
    await db.refresh(payment)

    return PaymentRefundResponse(
        provider_refund_id=refund_res.get("provider_refund_id"),
        status=refund_res.get("status"),
        raw_response=refund_res.get("raw_response"),
    )


@router.post(
    "/webhook",
    summary="Razorpay payment webhook",
    description="Processes Razorpay payment captured, failed, and refund events in an idempotent manner.",
    dependencies=[Depends(rate_limit(settings.RATE_LIMIT_WEBHOOK_MAX, settings.RATE_LIMIT_WEBHOOK_WINDOW))]
)
async def process_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    # Read raw body bytes
    body_bytes = await request.body()
    try:
        body = json.loads(body_bytes)
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid JSON body")

    # Step 1: Webhook Signature Verification
    if settings.RAZORPAY_ENABLED:
        signature = request.headers.get("X-Razorpay-Signature")
        if not signature:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Missing X-Razorpay-Signature header"
            )
        provider_service = get_payment_provider(PaymentProvider.RAZORPAY)
        is_valid = await provider_service.verify_webhook_signature(body_bytes, signature)
        if not is_valid:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid webhook signature"
            )

    event_id = body.get("id") or body.get("event_id")
    event_type = body.get("event")
    payload = body.get("payload", {})
    
    # Extract entities
    payment_entity = payload.get("payment", {}).get("entity", {})
    order_id = payment_entity.get("order_id")
    payment_id = payment_entity.get("id")
    method = payment_entity.get("method")

    refund_entity = payload.get("refund", {}).get("entity", {})
    refund_payment_id = refund_entity.get("payment_id")
    refund_id = refund_entity.get("id")

    # Step 2 & 3: Locate payment globally and lock row inside transaction
    payment = None
    settlement_entity = payload.get("settlement", {}).get("entity", {})
    settlement_id = settlement_entity.get("id")
    
    if order_id:
        result = await db.execute(
            select(Payment)
            .where(Payment.provider_order_id == order_id)
            .options(selectinload(Payment.sales_order).selectinload(SalesOrder.customer))
            .with_for_update()
        )
        payment = result.scalar_one_or_none()

    if not payment and (payment_id or refund_payment_id):
        search_pay_id = payment_id or refund_payment_id
        result = await db.execute(
            select(Payment)
            .where(Payment.provider_payment_id == search_pay_id)
            .options(selectinload(Payment.sales_order).selectinload(SalesOrder.customer))
            .with_for_update()
        )
        payment = result.scalar_one_or_none()

    # For settlement events, we may not have a direct payment reference
    if not payment and settlement_id:
        # Try to find payment by provider_payment_id in settlement metadata
        # Razorpay settlement entity contains payments array
        settlement_payments = settlement_entity.get("payments", [])
        for sp in settlement_payments:
            if sp.get("payment_id"):
                result = await db.execute(
                    select(Payment)
                    .where(Payment.provider_payment_id == sp.get("payment_id"))
                    .options(selectinload(Payment.sales_order).selectinload(SalesOrder.customer))
                    .with_for_update()
                )
                payment = result.scalar_one_or_none()
                if payment:
                    break

    if payment:
        # Step 4: Webhook Idempotency Check using event_id
        current_meta = payment.metadata_json or {}
        if "order_create_response" not in current_meta:
            current_meta["order_create_response"] = current_meta.get("raw_response")
        if "verification_response" not in current_meta:
            current_meta["verification_response"] = None
        if "refund_response" not in current_meta:
            current_meta["refund_response"] = None
        if "webhook_events" not in current_meta:
            current_meta["webhook_events"] = []

        webhook_events = current_meta["webhook_events"]
        if not isinstance(webhook_events, list):
            webhook_events = []

        # Check if already processed
        if event_id and any(evt.get("event_id") == event_id for evt in webhook_events if isinstance(evt, dict)):
            return JSONResponse({"status": "ok"})

        # Record webhook event
        event_log = {
            "event_id": event_id or f"evt_fallback_{uuid.uuid4().hex[:12]}",
            "event_type": event_type or "unknown",
            "received_at": datetime.now(timezone.utc).isoformat(),
            "payload": body
        }
        webhook_events.append(event_log)
        current_meta["webhook_events"] = webhook_events
        payment.metadata_json = current_meta
        flag_modified(payment, "metadata_json")

        # Track webhook received in audit logs
        await create_audit_log(
            db=db,
            tenant_id=payment.tenant_id,
            user_id=uuid.UUID(int=0),  # System user
            action="webhook_received",
            entity_type="payment",
            entity_id=payment.id,
            details={"event_id": event_id, "event_type": event_type, "provider": "razorpay"}
        )

        # Apply state transitions
        if event_type in ["payment.captured", "order.paid"]:
            if payment.status != PaymentStatus.COMPLETED:
                payment.status = PaymentStatus.COMPLETED
                if payment_id:
                    payment.provider_payment_id = payment_id
                if method:
                    payment.payment_method = method
                payment.updated_at = datetime.now(timezone.utc)

                so = payment.sales_order
                if so and so.status != SalesOrderStatus.PROCESSING:
                    so.status = SalesOrderStatus.PROCESSING
                    so.processing_at = datetime.now(timezone.utc)
                    so.updated_at = datetime.now(timezone.utc)

                await create_audit_log(
                    db=db,
                    tenant_id=payment.tenant_id,
                    user_id=uuid.UUID(int=0), # System log
                    action="payment_webhook_received",
                    entity_type="payment",
                    entity_id=payment.id,
                    details={
                        "event": event_type,
                        "order_number": so.order_number if so else None,
                        "provider_order_id": order_id,
                        "provider_payment_id": payment_id,
                    }
                )
                if so:
                    from app.services.notification_service import NotificationService
                    from app.models.enums import NotificationType
                    await NotificationService.trigger_order_notification(db, payment.tenant_id, so, NotificationType.PAYMENT_COMPLETED)
                await db.commit()
            else:
                await db.commit()

        elif event_type == "payment.failed":
            if payment.status not in [PaymentStatus.COMPLETED, PaymentStatus.FAILED, PaymentStatus.REFUNDED]:
                payment.status = PaymentStatus.FAILED
                payment.updated_at = datetime.now(timezone.utc)

                so = payment.sales_order
                if so:
                    so.updated_at = datetime.now(timezone.utc)

                await create_audit_log(
                    db=db,
                    tenant_id=payment.tenant_id,
                    user_id=uuid.UUID(int=0), # System log
                    action="payment_webhook_received",
                    entity_type="payment",
                    entity_id=payment.id,
                    details={
                        "event": event_type,
                        "order_number": so.order_number if so else None,
                        "provider_order_id": order_id,
                    }
                )
                if so:
                    from app.services.notification_service import NotificationService
                    from app.models.enums import NotificationType
                    await NotificationService.trigger_order_notification(db, payment.tenant_id, so, NotificationType.PAYMENT_FAILED)
                await db.commit()
            else:
                await db.commit()

        elif event_type == "refund.processed":
            if payment.status != PaymentStatus.REFUNDED:
                payment.status = PaymentStatus.REFUNDED
                payment.updated_at = datetime.now(timezone.utc)
                
                current_meta["refund_response"] = refund_entity
                payment.metadata_json = current_meta
                flag_modified(payment, "metadata_json")

                so = payment.sales_order
                if so and so.status not in [SalesOrderStatus.REFUNDED, SalesOrderStatus.CANCELLED]:
                    from app.services.order_management_service import update_order_status
                    await update_order_status(
                        db=db,
                        tenant_id=payment.tenant_id,
                        order_id=payment.sales_order_id,
                        new_status=SalesOrderStatus.REFUNDED,
                        user_id=uuid.UUID(int=0)
                    )
                else:
                    await db.commit()
            else:
                await db.commit()

        elif event_type in ["settlement.processed", "settlement.failed"]:
            # Handle settlement webhook events
            from app.models.settlement import Settlement as SettlementModel
            from app.models.enums import SettlementStatus
            
            settlement_obj = None
            if settlement_id:
                result = await db.execute(
                    select(SettlementModel)
                    .where(SettlementModel.razorpay_settlement_id == settlement_id)
                    .with_for_update()
                )
                settlement_obj = result.scalar_one_or_none()
            
            if not settlement_obj and payment:
                # Try to create or find settlement for this payment
                result = await db.execute(
                    select(SettlementModel)
                    .where(SettlementModel.payment_id == payment.id)
                    .where(SettlementModel.razorpay_settlement_id == settlement_id)
                    .with_for_update()
                )
                settlement_obj = result.scalar_one_or_none()
            
            if settlement_obj:
                if event_type == "settlement.processed":
                    if settlement_obj.status != SettlementStatus.SETTLED:
                        settlement_obj.status = SettlementStatus.SETTLED
                        settlement_obj.settled_at = datetime.now(timezone.utc)
                        settlement_obj.utr = settlement_entity.get("utr")
                        settlement_obj.bank_reference = settlement_entity.get("bank_reference")
                        settlement_obj.metadata_json = settlement_entity
                        flag_modified(settlement_obj, "metadata_json")
                        
                        await create_audit_log(
                            db=db,
                            tenant_id=payment.tenant_id,
                            user_id=uuid.UUID(int=0),
                            action="settlement_processed",
                            entity_type="settlement",
                            entity_id=settlement_obj.id,
                            details={
                                "settlement_id": settlement_id,
                                "amount": str(settlement_obj.amount),
                                "utr": settlement_obj.utr,
                            }
                        )
                elif event_type == "settlement.failed":
                    if settlement_obj.status != SettlementStatus.FAILED:
                        settlement_obj.status = SettlementStatus.FAILED
                        settlement_obj.metadata_json = settlement_entity
                        flag_modified(settlement_obj, "metadata_json")
                        
                        await create_audit_log(
                            db=db,
                            tenant_id=payment.tenant_id,
                            user_id=uuid.UUID(int=0),
                            action="settlement_failed",
                            entity_type="settlement",
                            entity_id=settlement_obj.id,
                            details={
                                "settlement_id": settlement_id,
                                "amount": str(settlement_obj.amount),
                                "error": settlement_entity.get("error"),
                            }
                        )
                await db.commit()
            else:
                # Create settlement record if not exists
                amount = Decimal(str(settlement_entity.get("amount", 0))) / 100  # Razorpay returns paise
                fees = Decimal(str(settlement_entity.get("fees", 0))) / 100
                tax = Decimal(str(settlement_entity.get("tax", 0))) / 100
                
                settlement_obj = SettlementModel(
                    tenant_id=payment.tenant_id,
                    payment_id=payment.id,
                    razorpay_settlement_id=settlement_id,
                    razorpay_payment_id=payment.provider_payment_id,
                    amount=amount,
                    fees=fees,
                    tax=tax,
                    currency="INR",
                    status=SettlementStatus.SETTLED if event_type == "settlement.processed" else SettlementStatus.FAILED,
                    utr=settlement_entity.get("utr"),
                    bank_reference=settlement_entity.get("bank_reference"),
                    initiated_at=datetime.fromisoformat(settlement_entity.get("initiated_at")) if settlement_entity.get("initiated_at") else None,
                    settled_at=datetime.now(timezone.utc) if event_type == "settlement.processed" else None,
                    metadata_json=settlement_entity,
                )
                db.add(settlement_obj)
                await db.commit()

    return JSONResponse({"status": "ok"})


@router.get(
    "/{payment_id}",
    response_model=PaymentOut,
    summary="Get payment details",
    description="Retrieves full payment record by ID.",
    dependencies=[Depends(rate_limit(settings.RATE_LIMIT_VERIFY_MAX, settings.RATE_LIMIT_VERIFY_WINDOW))]
)
async def get_payment(
    payment_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Payment)
        .where(
            Payment.tenant_id == tenant.id,
            Payment.id == payment_id
        )
        .options(selectinload(Payment.sales_order).selectinload(SalesOrder.customer))
    )
    payment = result.scalar_one_or_none()
    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment not found"
        )
    return payment


@router.get(
    "/{payment_id}/status",
    summary="Get payment status",
    description="Returns the current status of a payment. Useful for polling.",
    dependencies=[Depends(rate_limit(settings.RATE_LIMIT_VERIFY_MAX, settings.RATE_LIMIT_VERIFY_WINDOW))]
)
async def get_payment_status(
    payment_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Payment.status, Payment.provider_payment_id, Payment.updated_at)
        .where(
            Payment.tenant_id == tenant.id,
            Payment.id == payment_id
        )
    )
    row = result.first()
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment not found"
        )
    return {
        "payment_id": str(payment_id),
        "status": row.status.value,
        "provider_payment_id": row.provider_payment_id,
        "updated_at": row.updated_at.isoformat() if row.updated_at else None,
    }