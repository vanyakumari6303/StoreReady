import uuid
from datetime import datetime, timedelta, timezone
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session
from sqlalchemy.dialects.postgresql import insert as pg_insert

from app.models.alert import Alert
from app.models.product import Product
from app.models.purchase_order import PurchaseOrder
from app.models.inventory_transaction import InventoryTransaction
from app.models.enums import AlertType, AlertSeverity, AlertStatus, PurchaseOrderStatus


from sqlalchemy.ext.asyncio import AsyncSession

class AlertService:
    @staticmethod
    async def generate_alerts_for_tenant(db: AsyncSession, tenant_id: uuid.UUID):
        now = datetime.now(timezone.utc)
        
        # We will collect all generated alerts here
        new_alerts = []

        # 1. Product Alerts: NEGATIVE_STOCK, OUT_OF_STOCK, LOW_STOCK
        res_products = await db.execute(
            select(Product).where(Product.tenant_id == tenant_id, Product.is_active == True)
        )
        products = res_products.scalars().all()

        for product in products:
            if product.stock_quantity < 0:
                new_alerts.append({
                    "tenant_id": tenant_id,
                    "entity_id": product.id,
                    "entity_type": "product",
                    "alert_type": AlertType.NEGATIVE_STOCK,
                    "severity": AlertSeverity.CRITICAL,
                    "message": f"Product '{product.name}' has negative stock ({product.stock_quantity}).",
                })
            elif product.stock_quantity == 0:
                new_alerts.append({
                    "tenant_id": tenant_id,
                    "entity_id": product.id,
                    "entity_type": "product",
                    "alert_type": AlertType.OUT_OF_STOCK,
                    "severity": AlertSeverity.HIGH,
                    "message": f"Product '{product.name}' is out of stock.",
                })
            elif product.stock_quantity <= product.reorder_level:
                new_alerts.append({
                    "tenant_id": tenant_id,
                    "entity_id": product.id,
                    "entity_type": "product",
                    "alert_type": AlertType.LOW_STOCK,
                    "severity": AlertSeverity.MEDIUM,
                    "message": f"Product '{product.name}' stock ({product.stock_quantity}) is at or below reorder level ({product.reorder_level}).",
                })

        # 2. STALE_PRODUCT
        stale_threshold = now - timedelta(days=90)
        
        stale_query = (
            select(
                Product.id, 
                Product.name,
                func.coalesce(
                    func.max(InventoryTransaction.created_at),
                    Product.created_at
                ).label("last_activity")
            )
            .outerjoin(InventoryTransaction, InventoryTransaction.product_id == Product.id)
            .where(Product.tenant_id == tenant_id, Product.is_active == True)
            .group_by(Product.id, Product.name, Product.created_at)
            .having(
                func.coalesce(
                    func.max(InventoryTransaction.created_at),
                    Product.created_at
                ) < stale_threshold
            )
        )
        
        stale_products_res = await db.execute(stale_query)
        stale_products = stale_products_res.all()
        for sp in stale_products:
            new_alerts.append({
                "tenant_id": tenant_id,
                "entity_id": sp.id,
                "entity_type": "product",
                "alert_type": AlertType.STALE_PRODUCT,
                "severity": AlertSeverity.LOW,
                "message": f"Product '{sp.name}' has had no activity since {sp.last_activity.strftime('%Y-%m-%d')}.",
            })

        # 3. PENDING_PO_OVERDUE
        po_overdue_threshold = now - timedelta(days=7) # Assume 7 days overdue
        po_res = await db.execute(
            select(PurchaseOrder).where(
                PurchaseOrder.tenant_id == tenant_id,
                PurchaseOrder.status == PurchaseOrderStatus.PENDING,
                PurchaseOrder.created_at < po_overdue_threshold
            )
        )
        overdue_pos = po_res.scalars().all()

        for po in overdue_pos:
            new_alerts.append({
                "tenant_id": tenant_id,
                "entity_id": po.id,
                "entity_type": "purchase_order",
                "alert_type": AlertType.PENDING_PO_OVERDUE,
                "severity": AlertSeverity.HIGH,
                "message": f"Purchase Order '{po.po_number}' is pending for more than 7 days.",
            })

        # Fetch existing OPEN alerts to identify new ones
        existing_res = await db.execute(
            select(Alert.alert_type, Alert.entity_id).where(
                Alert.tenant_id == tenant_id,
                Alert.status == AlertStatus.OPEN
            )
        )
        existing_open = {(r[0], r[1]) for r in existing_res.all()}

        # Insert alerts using idempotent upsert (ON CONFLICT DO NOTHING)
        if new_alerts:
            stmt = pg_insert(Alert).values(new_alerts)
            stmt = stmt.on_conflict_do_nothing(
                index_elements=['tenant_id', 'alert_type', 'entity_id'],
                index_where=text("status = 'OPEN'")
            )
            await db.execute(stmt)

            # Trigger notifications for new alerts
            from app.services.notification_service import NotificationService
            from app.models.enums import NotificationType

            for alert in new_alerts:
                if (alert["alert_type"], alert["entity_id"]) not in existing_open:
                    notif_type = None
                    if alert["alert_type"] == AlertType.OUT_OF_STOCK:
                        notif_type = NotificationType.OUT_OF_STOCK
                    elif alert["alert_type"] == AlertType.LOW_STOCK:
                        notif_type = NotificationType.LOW_STOCK

                    if notif_type:
                        prod = next((p for p in products if p.id == alert["entity_id"]), None)
                        if prod:
                            placeholders = {
                                "product_name": prod.name,
                                "product_id": str(prod.id),
                                "stock_quantity": str(prod.stock_quantity),
                                "reorder_level": str(prod.reorder_level)
                            }
                            await NotificationService.trigger_staff_notification(
                                db=db,
                                tenant_id=tenant_id,
                                notification_type=notif_type,
                                placeholders=placeholders,
                                related_entity_type="product",
                                related_entity_id=prod.id
                            )

            await db.commit()

    @staticmethod
    async def resolve_alert(db: AsyncSession, alert_id: uuid.UUID, tenant_id: uuid.UUID, user_id: uuid.UUID) -> Alert | None:
        res = await db.execute(
            select(Alert).where(Alert.id == alert_id, Alert.tenant_id == tenant_id)
        )
        alert = res.scalar_one_or_none()

        if not alert:
            return None

        if alert.status == AlertStatus.OPEN:
            alert.status = AlertStatus.RESOLVED
            alert.resolved_at = datetime.now(timezone.utc)  # type: ignore[assignment]
            await db.commit()
            await db.refresh(alert)

            # audit logging should also be awaited if it's async! Let's assume create_audit_log needs an await.
            # audit logging should also be awaited if it's async!
            from app.services.audit_log_service import create_audit_log
            await create_audit_log(
                db=db,
                tenant_id=tenant_id,
                user_id=user_id,
                action="alert_resolved",
                entity_type="alert",
                entity_id=alert.id,
                details={"alert_type": alert.alert_type.value, "severity": alert.severity.value}
            )

        return alert
