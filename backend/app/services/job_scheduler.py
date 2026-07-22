import uuid
import logging
import asyncio
import traceback
from datetime import datetime, timezone, timedelta
from typing import Dict, Any, List

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database.session import AsyncSessionLocal
from app.models.job import JobExecution
from app.models.tenant import Tenant
from app.models.sales_order import SalesOrder
from app.models.enums import SalesOrderStatus

logger = logging.getLogger("app.services.job_scheduler")

# Try to import APScheduler
try:
    from apscheduler.schedulers.asyncio import AsyncIOScheduler
    HAS_APSCHEDULER = True
except ImportError:
    HAS_APSCHEDULER = False


class AsyncioFallbackScheduler:
    def __init__(self):
        self._tasks: List[asyncio.Task] = []
        self._running = False

    def add_job(self, func, trigger_type, minutes=None, hours=None, id=None):
        if trigger_type == 'interval':
            interval = timedelta(minutes=minutes or 0, hours=hours or 0)
            task = asyncio.create_task(self._job_loop(func, interval, id))
            self._tasks.append(task)

    async def _job_loop(self, func, interval: timedelta, job_id: str):
        while self._running:
            try:
                await asyncio.sleep(interval.total_seconds())
                if self._running:
                    await func()
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Error in fallback job loop {job_id}: {e}")

    def start(self):
        self._running = True

    def shutdown(self):
        self._running = False
        for task in self._tasks:
            task.cancel()
        self._tasks.clear()


async def execute_job_for_tenant(
    job_name: str,
    tenant_id: uuid.UUID,
    func_to_run,
    *args,
    **kwargs
) -> JobExecution:
    """
    Wraps execution of a job for a single tenant, recording stats to history.
    """
    started_at = datetime.now(timezone.utc)
    execution = JobExecution(
        id=uuid.uuid4(),
        job_name=job_name,
        tenant_id=tenant_id,
        status="running",
        started_at=started_at,
        metadata_json={}
    )
    
    async with AsyncSessionLocal() as db:
        db.add(execution)
        await db.commit()

    from app.services.audit_log_service import create_audit_log
    system_user_id = uuid.UUID(int=0)

    # Log job execution start
    async with AsyncSessionLocal() as db:
        await create_audit_log(
            db=db,
            tenant_id=tenant_id,
            user_id=system_user_id,
            action="job_execution_start",
            entity_type="job",
            entity_id=execution.id,
            details={"job_name": job_name}
        )
        await db.commit()

    error_msg = None
    status_str = "success"
    metadata = {}

    try:
        async with AsyncSessionLocal() as db:
            metadata = await func_to_run(db, tenant_id, *args, **kwargs)
            await db.commit()
    except Exception as e:
        status_str = "failed"
        error_msg = f"{str(e)}\n{traceback.format_exc()}"
        logger.error(f"Job {job_name} failed for tenant {tenant_id}: {error_msg}")
    
    completed_at = datetime.now(timezone.utc)
    
    # Update execution log and log completion/failure
    async with AsyncSessionLocal() as db:
        res = await db.execute(
            select(JobExecution).where(JobExecution.id == execution.id)
        )
        db_execution = res.scalar_one()
        db_execution.status = status_str
        db_execution.completed_at = completed_at
        db_execution.error_message = error_msg
        db_execution.metadata_json = metadata
        
        action = "job_execution_completion" if status_str == "success" else "job_execution_failure"
        details = {"job_name": job_name}
        if status_str == "failed":
            details["error"] = error_msg or "Unknown error"  # type: ignore[assignment]
            
        await create_audit_log(
            db=db,
            tenant_id=tenant_id,
            user_id=system_user_id,
            action=action,
            entity_type="job",
            entity_id=execution.id,
            details=details
        )
        await db.commit()
        
    return execution


# --- JOB IMPLEMENTATIONS ---

# 1. Payment Expiration Job
async def _payment_expiration_logic(db: AsyncSession, tenant_id: uuid.UUID) -> dict:
    from app.core.config import settings
    from app.models.user import User
    from app.services.order_management_service import update_order_status

    threshold_minutes = getattr(settings, "PAYMENT_EXPIRATION_THRESHOLD_MINUTES", 15)
    cutoff_time = datetime.now(timezone.utc) - timedelta(minutes=threshold_minutes)

    res = await db.execute(
        select(SalesOrder).where(
            SalesOrder.tenant_id == tenant_id,
            SalesOrder.status == SalesOrderStatus.PENDING_PAYMENT,
            SalesOrder.created_at < cutoff_time
        )
    )
    orders_to_expire = res.scalars().all()
    expired_count = 0

    if orders_to_expire:
        # Fetch an admin/staff user_id to authorize update_order_status
        user_res = await db.execute(
            select(User.id).where(User.tenant_id == tenant_id).limit(1)
        )
        user_id = user_res.scalar_one_or_none()
        if not user_id:
            user_id = uuid.UUID(int=0)

        for order in orders_to_expire:
            await update_order_status(
                db=db,
                tenant_id=tenant_id,
                order_id=order.id,
                new_status=SalesOrderStatus.CANCELLED,
                user_id=user_id
            )
            expired_count += 1
            
    return {"expired_orders_count": expired_count}


async def run_payment_expiration_job(tenant_id: uuid.UUID | None = None):
    async with AsyncSessionLocal() as db:
        if tenant_id:
            tenant_ids = [tenant_id]
        else:
            res = await db.execute(select(Tenant.id))
            tenant_ids = res.scalars().all()

    for t_id in tenant_ids:
        await execute_job_for_tenant("payment_expiration", t_id, _payment_expiration_logic)


# 2. Notification Retry Job
async def _notification_retry_logic(db: AsyncSession, tenant_id: uuid.UUID) -> dict:
    from app.models.notification import Notification
    from app.models.enums import NotificationStatus, NotificationChannel
    from app.services.notification_service import email_provider, sms_provider, whatsapp_provider, NotificationService

    res = await db.execute(
        select(Notification).where(
            Notification.tenant_id == tenant_id,
            Notification.status == NotificationStatus.FAILED
        )
    )
    failed_notifs = res.scalars().all()
    
    retried_count = 0
    success_count = 0
    failure_count = 0

    for notif in failed_notifs:
        metadata = notif.provider_response or {}
        retry_count = metadata.get("retry_count", 0)
        
        if retry_count >= 3:
            continue
            
        if not await NotificationService.is_channel_enabled(db, tenant_id, notif.channel):
            continue

        retried_count += 1
        new_retry_count = retry_count + 1
        
        resp = {}
        try:
            if notif.channel == NotificationChannel.EMAIL:
                resp = await email_provider.send(notif.recipient, notif.subject or "", notif.message)
            elif notif.channel == NotificationChannel.SMS:
                resp = await sms_provider.send(notif.recipient, notif.message)
            elif notif.channel == NotificationChannel.WHATSAPP:
                resp = await whatsapp_provider.send(notif.recipient, notif.message)
        except Exception as e:
            resp = {"status": "failed", "error": str(e)}

        resp["retry_count"] = new_retry_count
        notif.provider_response = resp
        notif.updated_at = datetime.now(timezone.utc)

        if resp.get("status") == "success":
            notif.status = NotificationStatus.SENT
            notif.sent_at = datetime.now(timezone.utc)
            success_count += 1
        else:
            failure_count += 1
            
        db.add(notif)
        await db.flush()

    return {
        "notifications_processed": retried_count,
        "success_count": success_count,
        "failure_count": failure_count
    }


async def run_notification_retry_job(tenant_id: uuid.UUID | None = None):
    async with AsyncSessionLocal() as db:
        if tenant_id:
            tenant_ids = [tenant_id]
        else:
            res = await db.execute(select(Tenant.id))
            tenant_ids = res.scalars().all()

    for t_id in tenant_ids:
        await execute_job_for_tenant("notification_retry", t_id, _notification_retry_logic)


# 3. Shipment Monitoring Job
async def _shipment_monitoring_logic(db: AsyncSession, tenant_id: uuid.UUID) -> dict:
    from app.models.shipment import Shipment, ShipmentEvent
    from app.models.enums import ShipmentStatus
    from app.services.order_management_service import update_order_status
    from app.services.audit_log_service import create_audit_log

    res = await db.execute(
        select(Shipment)
        .where(
            Shipment.tenant_id == tenant_id,
            Shipment.status.notin_([
                ShipmentStatus.DELIVERED,
                ShipmentStatus.FAILED_DELIVERY,
                ShipmentStatus.RETURNED
            ])
        )
        .options(
            selectinload(Shipment.sales_order).selectinload(SalesOrder.customer)
        )
    )
    active_shipments = res.scalars().all()
    processed_count = 0
    updated_statuses = {}

    now = datetime.now(timezone.utc)
    system_user_id = uuid.UUID(int=0)

    for shipment in active_shipments:
        current_status = shipment.status
        if current_status == ShipmentStatus.LABEL_CREATED:
            next_status = ShipmentStatus.IN_TRANSIT
            location = "Sorting Facility"
            description = "Shipment in transit to sorting facility."
        elif current_status == ShipmentStatus.IN_TRANSIT:
            next_status = ShipmentStatus.OUT_FOR_DELIVERY
            location = "Local Delivery Hub"
            description = "Out for delivery with courier."
        elif current_status == ShipmentStatus.OUT_FOR_DELIVERY:
            next_status = ShipmentStatus.DELIVERED
            location = "Customer Doorstep"
            description = "Delivered successfully to recipient."
        else:
            continue

        shipment.status = next_status
        shipment.updated_at = now
        if next_status == ShipmentStatus.DELIVERED:
            shipment.delivered_at = now

        event = ShipmentEvent(
            id=uuid.uuid4(),
            shipment_id=shipment.id,
            status=next_status,
            location=location,
            description=description,
            timestamp=now
        )
        db.add(event)
        await db.flush()

        await create_audit_log(
            db=db,
            tenant_id=tenant_id,
            user_id=system_user_id,
            action="shipment_status_updated",
            entity_type="shipment",
            entity_id=shipment.id,
            details={
                "order_number": shipment.sales_order.order_number if shipment.sales_order else None,
                "tracking_number": shipment.tracking_number,
                "before_status": current_status.value,
                "after_status": next_status.value
            }
        )

        if next_status == ShipmentStatus.DELIVERED:
            await update_order_status(
                db=db,
                tenant_id=tenant_id,
                order_id=shipment.sales_order_id,
                new_status=SalesOrderStatus.DELIVERED,
                user_id=system_user_id
            )

        # Trigger Notifications
        from app.services.notification_service import NotificationService
        from app.models.enums import NotificationType
        
        notif_type = None
        if next_status == ShipmentStatus.IN_TRANSIT:
            notif_type = NotificationType.SHIPMENT_DISPATCHED
        elif next_status == ShipmentStatus.OUT_FOR_DELIVERY:
            notif_type = NotificationType.OUT_FOR_DELIVERY
        elif next_status == ShipmentStatus.DELIVERED:
            notif_type = NotificationType.ORDER_DELIVERED

        if notif_type and shipment.sales_order:
            await NotificationService.trigger_order_notification(
                db=db,
                tenant_id=tenant_id,
                order=shipment.sales_order,
                notification_type=notif_type,
                tracking_number=shipment.tracking_number,
                courier_provider=shipment.provider.value
            )

        processed_count += 1
        updated_statuses[str(shipment.id)] = next_status.value

    return {
        "shipments_processed": processed_count,
        "shipment_updates": updated_statuses
    }


async def run_shipment_monitoring_job(tenant_id: uuid.UUID | None = None):
    async with AsyncSessionLocal() as db:
        if tenant_id:
            tenant_ids = [tenant_id]
        else:
            res = await db.execute(select(Tenant.id))
            tenant_ids = res.scalars().all()

    for t_id in tenant_ids:
        await execute_job_for_tenant("shipment_monitoring", t_id, _shipment_monitoring_logic)


# 4. Inventory Health Job
async def _inventory_health_logic(db: AsyncSession, tenant_id: uuid.UUID) -> dict:
    from app.services.alert_service import AlertService
    await AlertService.generate_alerts_for_tenant(db, tenant_id)
    return {"status": "alerts_checked"}


async def run_inventory_health_job(tenant_id: uuid.UUID | None = None):
    async with AsyncSessionLocal() as db:
        if tenant_id:
            tenant_ids = [tenant_id]
        else:
            res = await db.execute(select(Tenant.id))
            tenant_ids = res.scalars().all()

    for t_id in tenant_ids:
        await execute_job_for_tenant("inventory_health", t_id, _inventory_health_logic)


# 5. Payment Reconciliation Job
async def _payment_reconciliation_logic(db: AsyncSession, tenant_id: uuid.UUID) -> dict:
    from app.models.payment import Payment
    from app.models.enums import PaymentStatus, PaymentProvider
    from app.services.payment_provider import get_payment_provider
    from app.services.audit_log_service import create_audit_log
    from app.services.order_management_service import update_order_status
    from sqlalchemy.orm.attributes import flag_modified

    # Look up only Razorpay payments created in the last 30 days
    cutoff_time = datetime.now(timezone.utc) - timedelta(days=30)
    
    # Query pending Razorpay payments for the tenant
    result = await db.execute(
        select(Payment)
        .where(
            Payment.tenant_id == tenant_id,
            Payment.provider == PaymentProvider.RAZORPAY,
            Payment.created_at >= cutoff_time,
            Payment.status.notin_([PaymentStatus.COMPLETED, PaymentStatus.REFUNDED]),
            Payment.provider_order_id.isnot(None)
        )
        .options(selectinload(Payment.sales_order).selectinload(SalesOrder.customer))
        .with_for_update()
    )
    pending_payments = result.scalars().all()
    
    reconciled_details = []
    
    if pending_payments:
        provider_service = get_payment_provider(PaymentProvider.RAZORPAY)
        
        for payment in pending_payments:
            so = payment.sales_order
            # Skip if linked order is already cancelled
            if so and so.status == SalesOrderStatus.CANCELLED:
                continue

            try:
                if payment.provider_order_id is None:
                    continue
                status_res = await provider_service.check_order_status(tenant_id, payment.provider_order_id)  # type: ignore[arg-type]
            except Exception as e:
                logger.error(f"Reconciliation error checking status for payment {payment.id}: {e}")
                continue
                
            gateway_status = status_res.get("status")
            previous_status = payment.status.value
            
            if gateway_status == "completed":
                provider_pay_id = status_res.get("provider_payment_id") or "pay_reconciled"
                method = status_res.get("payment_method") or "digital"
                
                # Double check status (idempotency check)
                if payment.status == PaymentStatus.COMPLETED:
                    continue
                    
                payment.status = PaymentStatus.COMPLETED
                payment.provider_payment_id = provider_pay_id
                payment.payment_method = method
                payment.updated_at = datetime.now(timezone.utc)
                
                current_meta = payment.metadata_json or {}
                if "order_create_response" not in current_meta:
                    current_meta["order_create_response"] = current_meta.get("raw_response")
                if "verification_response" not in current_meta:
                    current_meta["verification_response"] = None
                if "refund_response" not in current_meta:
                    current_meta["refund_response"] = None
                if "webhook_events" not in current_meta:
                    current_meta["webhook_events"] = []
                current_meta["reconciliation_response"] = status_res.get("raw_response")
                payment.metadata_json = current_meta
                flag_modified(payment, "metadata_json")
                
                if so and so.status != SalesOrderStatus.PROCESSING:
                    so.status = SalesOrderStatus.PROCESSING
                    so.processing_at = datetime.now(timezone.utc)
                    so.updated_at = datetime.now(timezone.utc)
                    
                await create_audit_log(
                    db=db,
                    tenant_id=tenant_id,
                    user_id=uuid.UUID(int=0), # System log
                    action="payment_reconciled",
                    entity_type="payment",
                    entity_id=payment.id,
                    details={
                        "order_number": so.order_number if so else None,
                        "provider_order_id": payment.provider_order_id,
                        "provider_payment_id": provider_pay_id,
                    }
                )
                
                if so:
                    from app.services.notification_service import NotificationService
                    from app.models.enums import NotificationType
                    await NotificationService.trigger_order_notification(
                        db, tenant_id, so, NotificationType.PAYMENT_COMPLETED
                    )
                
                reconciled_details.append({
                    "payment_id": str(payment.id),
                    "provider_order_id": payment.provider_order_id,
                    "previous_status": previous_status,
                    "new_status": PaymentStatus.COMPLETED.value,
                    "reconciliation_reason": "Payment captured on gateway."
                })
                
            elif gateway_status == "failed":
                if payment.status == PaymentStatus.FAILED:
                    continue
                    
                payment.status = PaymentStatus.FAILED
                payment.updated_at = datetime.now(timezone.utc)
                
                current_meta = payment.metadata_json or {}
                if "order_create_response" not in current_meta:
                    current_meta["order_create_response"] = current_meta.get("raw_response")
                if "verification_response" not in current_meta:
                    current_meta["verification_response"] = None
                if "refund_response" not in current_meta:
                    current_meta["refund_response"] = None
                if "webhook_events" not in current_meta:
                    current_meta["webhook_events"] = []
                current_meta["reconciliation_response"] = status_res.get("raw_response")
                payment.metadata_json = current_meta
                flag_modified(payment, "metadata_json")
                
                await create_audit_log(
                    db=db,
                    tenant_id=tenant_id,
                    user_id=uuid.UUID(int=0), # System log
                    action="payment_reconciliation_failed",
                    entity_type="payment",
                    entity_id=payment.id,
                    details={
                        "order_number": so.order_number if so else None,
                        "provider_order_id": payment.provider_order_id,
                    }
                )
                
                if so:
                    from app.services.notification_service import NotificationService
                    from app.models.enums import NotificationType
                    await NotificationService.trigger_order_notification(
                        db, tenant_id, so, NotificationType.PAYMENT_FAILED
                    )
                    
                reconciled_details.append({
                    "payment_id": str(payment.id),
                    "provider_order_id": payment.provider_order_id,
                    "previous_status": previous_status,
                    "new_status": PaymentStatus.FAILED.value,
                    "reconciliation_reason": "Payment failed on gateway."
                })
                
    return {"reconciled_payments": reconciled_details}


async def run_payment_reconciliation_job(tenant_id: uuid.UUID | None = None):
    async with AsyncSessionLocal() as db:
        if tenant_id:
            tenant_ids = [tenant_id]
        else:
            res = await db.execute(select(Tenant.id))
            tenant_ids = res.scalars().all()

    for t_id in tenant_ids:
        await execute_job_for_tenant("payment_reconciliation", t_id, _payment_reconciliation_logic)


# Mapping of job name to its logic function for manual execution
JOB_LOGIC_MAPPING = {
    "payment_expiration": _payment_expiration_logic,
    "notification_retry": _notification_retry_logic,
    "shipment_monitoring": _shipment_monitoring_logic,
    "inventory_health": _inventory_health_logic,
    "payment_reconciliation": _payment_reconciliation_logic,
}


async def run_job_manually(job_name: str, tenant_id: uuid.UUID) -> JobExecution:
    """
    Executes the specified job manually for a given tenant.
    """
    if job_name not in JOB_LOGIC_MAPPING:
        raise ValueError(f"Job {job_name} not found")
        
    logic_func = JOB_LOGIC_MAPPING[job_name]
    return await execute_job_for_tenant(job_name, tenant_id, logic_func)




class JobSchedulerWrapper:
    def __init__(self):
        if HAS_APSCHEDULER:
            self._scheduler = AsyncIOScheduler()
        else:
            self._scheduler = AsyncioFallbackScheduler()
        self._is_started = False

    async def start(self):
        if self._is_started:
            return
        import sys
        if "pytest" in sys.modules:
            logger.info("Skipping JobScheduler start in testing environment (pytest detected).")
            self._is_started = True
            return
        logger.info(f"Starting JobScheduler (APScheduler={HAS_APSCHEDULER})...")
        
        # Register periodic scheduled jobs
        self.add_job(
            run_payment_expiration_job,
            "interval",
            minutes=15,
            id="payment_expiration"
        )
        self.add_job(
            run_notification_retry_job,
            "interval",
            minutes=5,
            id="notification_retry"
        )
        self.add_job(
            run_shipment_monitoring_job,
            "interval",
            minutes=30,
            id="shipment_monitoring"
        )
        self.add_job(
            run_inventory_health_job,
            "interval",
            hours=24,
            id="inventory_health"
        )
        self.add_job(
            run_payment_reconciliation_job,
            "interval",
            hours=24,
            id="payment_reconciliation"
        )

        self._scheduler.start()
        self._is_started = True

    def add_job(self, func, trigger, minutes=None, hours=None, id=None):
        if HAS_APSCHEDULER:
            self._scheduler.add_job(
                func,
                trigger,
                minutes=minutes,
                hours=hours,
                id=id,
                replace_existing=True
            )
        else:
            self._scheduler.add_job(
                func,
                trigger,
                minutes=minutes,
                hours=hours,
                id=id
            )

    async def shutdown(self):
        if not self._is_started:
            return
        import sys
        if "pytest" in sys.modules:
            self._is_started = False
            return
        logger.info("Stopping JobScheduler...")
        self._scheduler.shutdown()
        self._is_started = False


# Global Scheduler Instance
scheduler = JobSchedulerWrapper()
