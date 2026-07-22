import pytest
import pytest_asyncio
import uuid
from httpx import AsyncClient
from datetime import datetime, timedelta, timezone
from sqlalchemy import insert, select
from app.models.tenant import Tenant
from app.models.product import Product
from app.models.alert import Alert
from app.models.purchase_order import PurchaseOrder
from app.models.audit_log import AuditLog
from app.models.enums import AlertType, AlertSeverity, AlertStatus, PurchaseOrderStatus

@pytest_asyncio.fixture
async def setup_tenant(db_session) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"Test Business {unique_id}",
        slug=f"test-business-{unique_id}",
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant

@pytest_asyncio.fixture
async def auth_headers(client: AsyncClient, setup_tenant: Tenant) -> dict:
    unique_id = uuid.uuid4().hex[:6]
    headers = {"X-Tenant-ID": str(setup_tenant.id)}
    payload = {
        "email": f"owner_{unique_id}@example.com",
        "password": "StrongPassword123",
        "full_name": "Dashboard Owner",
    }
    await client.post("/api/v1/auth/register", json=payload, headers=headers)
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
        headers=headers,
    )
    token = login_res.json()["access_token"]
    return {
        "X-Tenant-ID": str(setup_tenant.id),
        "Authorization": f"Bearer {token}",
    }


@pytest.mark.asyncio
async def test_low_stock_detection(client: AsyncClient, auth_headers: dict, setup_tenant: Tenant, db_session):
    tenant_id = setup_tenant.id
    product_uuid = uuid.uuid4()
    await db_session.execute(
        insert(Product).values(
            id=product_uuid, tenant_id=tenant_id, name='Low Product', price=10.0,
            stock_quantity=5, reorder_level=10, is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    await client.post("/api/v1/alerts/generate", headers=auth_headers)
    
    res = await client.get("/api/v1/alerts", headers=auth_headers)
    data = res.json()
    alerts = [a for a in data if a["alert_type"] == "low_stock" and a["entity_id"] == str(product_uuid)]
    assert len(alerts) == 1
    assert alerts[0]["severity"] == "medium"


@pytest.mark.asyncio
async def test_out_of_stock_detection(client: AsyncClient, auth_headers: dict, setup_tenant: Tenant, db_session):
    tenant_id = setup_tenant.id
    product_uuid = uuid.uuid4()
    await db_session.execute(
        insert(Product).values(
            id=product_uuid, tenant_id=tenant_id, name='Zero Product', price=10.0,
            stock_quantity=0, reorder_level=10, is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    await client.post("/api/v1/alerts/generate", headers=auth_headers)
    
    res = await client.get("/api/v1/alerts", headers=auth_headers)
    data = res.json()
    alerts = [a for a in data if a["alert_type"] == "out_of_stock" and a["entity_id"] == str(product_uuid)]
    assert len(alerts) == 1
    assert alerts[0]["severity"] == "high"


@pytest.mark.asyncio
async def test_negative_stock_detection(client: AsyncClient, auth_headers: dict, setup_tenant: Tenant, db_session):
    tenant_id = setup_tenant.id
    product_uuid = uuid.uuid4()
    await db_session.execute(
        insert(Product).values(
            id=product_uuid, tenant_id=tenant_id, name='Negative Product', price=10.0,
            stock_quantity=-5, reorder_level=10, is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    await client.post("/api/v1/alerts/generate", headers=auth_headers)
    
    res = await client.get("/api/v1/alerts", headers=auth_headers)
    data = res.json()
    alerts = [a for a in data if a["alert_type"] == "negative_stock" and a["entity_id"] == str(product_uuid)]
    assert len(alerts) == 1
    assert alerts[0]["severity"] == "critical"


@pytest.mark.asyncio
async def test_pending_po_overdue_detection(client: AsyncClient, auth_headers: dict, setup_tenant: Tenant, db_session):
    tenant_id = setup_tenant.id
    po_uuid = uuid.uuid4()
    old_date = datetime.now(timezone.utc) - timedelta(days=10)
    supplier_id = uuid.uuid4()
    from app.models.supplier import Supplier
    await db_session.execute(insert(Supplier).values(id=supplier_id, tenant_id=tenant_id, name='Test Supplier', created_at=old_date, updated_at=old_date))
    await db_session.execute(
        insert(PurchaseOrder).values(
            id=po_uuid, tenant_id=tenant_id, po_number='PO-123', supplier_id=supplier_id,
            status=PurchaseOrderStatus.PENDING, total_amount=100.0,
            created_at=old_date, updated_at=old_date
        )
    )
    await db_session.commit()

    await client.post("/api/v1/alerts/generate", headers=auth_headers)
    
    res = await client.get("/api/v1/alerts", headers=auth_headers)
    data = res.json()
    alerts = [a for a in data if a["alert_type"] == "pending_po_overdue" and a["entity_id"] == str(po_uuid)]
    assert len(alerts) == 1
    assert alerts[0]["severity"] == "high"


@pytest.mark.asyncio
async def test_duplicate_prevention_across_all_types(client: AsyncClient, auth_headers: dict, setup_tenant: Tenant, db_session):
    tenant_id = setup_tenant.id
    
    # Insert one of each to trigger all types of alerts
    # Negative stock
    p1 = uuid.uuid4()
    await db_session.execute(insert(Product).values(id=p1, tenant_id=tenant_id, name='N', price=10, stock_quantity=-1, reorder_level=10, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)))
    # Out of stock
    p2 = uuid.uuid4()
    await db_session.execute(insert(Product).values(id=p2, tenant_id=tenant_id, name='O', price=10, stock_quantity=0, reorder_level=10, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)))
    # Low stock
    p3 = uuid.uuid4()
    await db_session.execute(insert(Product).values(id=p3, tenant_id=tenant_id, name='L', price=10, stock_quantity=5, reorder_level=10, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)))
    # Stale product
    p4 = uuid.uuid4()
    await db_session.execute(insert(Product).values(id=p4, tenant_id=tenant_id, name='S', price=10, stock_quantity=15, reorder_level=10, is_active=True, created_at=datetime.now(timezone.utc) - timedelta(days=100), updated_at=datetime.now(timezone.utc)))
    # Overdue PO
    supplier_id = uuid.uuid4()
    from app.models.supplier import Supplier
    await db_session.execute(insert(Supplier).values(id=supplier_id, tenant_id=tenant_id, name='Test Supplier 2', created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)))
    po = uuid.uuid4()
    await db_session.execute(insert(PurchaseOrder).values(id=po, tenant_id=tenant_id, po_number='PO-124', supplier_id=supplier_id, status=PurchaseOrderStatus.PENDING, total_amount=100.0, created_at=datetime.now(timezone.utc) - timedelta(days=10), updated_at=datetime.now(timezone.utc)))

    await db_session.commit()

    # First generation
    await client.post("/api/v1/alerts/generate", headers=auth_headers)
    res = await client.get("/api/v1/alerts", headers=auth_headers)
    data1 = res.json()
    assert len(data1) == 5

    # Second generation (duplicate attempt)
    await client.post("/api/v1/alerts/generate", headers=auth_headers)
    res2 = await client.get("/api/v1/alerts", headers=auth_headers)
    data2 = res2.json()
    assert len(data2) == 5  # No new duplicates were created


@pytest.mark.asyncio
async def test_resolve_alert_audit_log(client: AsyncClient, auth_headers: dict, setup_tenant: Tenant, db_session):
    tenant_id = setup_tenant.id
    alert_uuid = uuid.uuid4()
    await db_session.execute(
        insert(Alert).values(
            id=alert_uuid, tenant_id=tenant_id, alert_type=AlertType.OUT_OF_STOCK,
            severity=AlertSeverity.HIGH, status=AlertStatus.OPEN, message='Test',
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    # Resolve it
    response = await client.patch(f"/api/v1/alerts/{alert_uuid}/resolve", headers=auth_headers)
    assert response.status_code == 200
    
    # Check AuditLog
    res = await db_session.execute(select(AuditLog).where(AuditLog.entity_id == alert_uuid))
    audit = res.scalar_one_or_none()
    assert audit is not None
    assert audit.action == "alert_resolved"


@pytest.mark.asyncio
async def test_tenant_isolation(
    client: AsyncClient,
    auth_headers: dict,
    setup_tenant: Tenant,
    db_session
):
    other_tenant_id = uuid.uuid4()
    # create other tenant
    await db_session.execute(
        insert(Tenant).values(
            id=other_tenant_id,
            name='Other Tenant',
            slug='other-tenant-x',
            category='other',
            is_active=True,
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
    )
    
    # Insert an alert for other_tenant
    alert_uuid = uuid.uuid4()
    await db_session.execute(
        insert(Alert).values(
            id=alert_uuid,
            tenant_id=other_tenant_id,
            alert_type=AlertType.OUT_OF_STOCK,
            severity=AlertSeverity.HIGH,
            status=AlertStatus.OPEN,
            message='Test Alert',
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    # Try to resolve it from the first tenant
    response = await client.patch(
        f"/api/v1/alerts/{alert_uuid}/resolve",
        headers=auth_headers
    )
    assert response.status_code == 404

@pytest.mark.asyncio
async def test_dashboard_kpi_aggregation(client: AsyncClient, auth_headers: dict, setup_tenant: Tenant, db_session):
    tenant_id = setup_tenant.id
    
    # Insert 2 OPEN OUT_OF_STOCK alerts (high severity)
    # Insert 1 OPEN NEGATIVE_STOCK alert (critical severity)
    # Insert 1 RESOLVED LOW_STOCK alert (medium severity)
    await db_session.execute(insert(Alert).values([
        {"id": uuid.uuid4(), "tenant_id": tenant_id, "alert_type": AlertType.OUT_OF_STOCK, "severity": AlertSeverity.HIGH, "status": AlertStatus.OPEN, "message": "1", "created_at": datetime.now(timezone.utc), "updated_at": datetime.now(timezone.utc)},
        {"id": uuid.uuid4(), "tenant_id": tenant_id, "alert_type": AlertType.OUT_OF_STOCK, "severity": AlertSeverity.HIGH, "status": AlertStatus.OPEN, "message": "2", "created_at": datetime.now(timezone.utc), "updated_at": datetime.now(timezone.utc)},
        {"id": uuid.uuid4(), "tenant_id": tenant_id, "alert_type": AlertType.NEGATIVE_STOCK, "severity": AlertSeverity.CRITICAL, "status": AlertStatus.OPEN, "message": "3", "created_at": datetime.now(timezone.utc), "updated_at": datetime.now(timezone.utc)},
        {"id": uuid.uuid4(), "tenant_id": tenant_id, "alert_type": AlertType.LOW_STOCK, "severity": AlertSeverity.MEDIUM, "status": AlertStatus.RESOLVED, "message": "4", "created_at": datetime.now(timezone.utc), "updated_at": datetime.now(timezone.utc)},
    ]))
    await db_session.commit()

    res = await client.get("/api/v1/dashboard/", headers=auth_headers)
    assert res.status_code == 200
    data = res.json()
    kpis = data["kpis"]
    
    # Total open alerts = 3 (2 OOS + 1 NEG)
    assert kpis["open_alert_count"] == 3
    # Critical open alerts = 1 (NEG)
    assert kpis["critical_alert_count"] == 1
    # Out of stock open alerts = 2
    assert kpis["out_of_stock_count"] == 2
