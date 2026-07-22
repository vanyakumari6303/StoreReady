import uuid
import pytest
import pytest_asyncio
from datetime import datetime, timezone, timedelta
from httpx import AsyncClient
from sqlalchemy import select, insert, update

from app.models.tenant import Tenant
from app.models.customer import Customer
from app.models.product import Product
from app.models.sales_order import SalesOrder
from app.models.payment import Payment
from app.models.shipment import Shipment, ShipmentEvent
from app.models.notification import Notification
from app.models.alert import Alert
from app.models.user import User
from app.models.job import JobExecution
from app.models.enums import (
    SalesOrderStatus,
    PaymentStatus,
    PaymentProvider,
    ShipmentStatus,
    CourierProvider,
    NotificationStatus,
    NotificationChannel,
    NotificationType,
    UserRole,
    AlertType
)
from app.core.security import get_password_hash

pytestmark = pytest.mark.asyncio


class MockSessionContext:
    def __init__(self, session):
        self.session = session
    async def __aenter__(self):
        return self.session
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        # Do not close or commit the shared session, as conftest/API handles it
        pass


@pytest.fixture(autouse=True)
def mock_session_local(monkeypatch, db_session):
    import app.services.job_scheduler
    monkeypatch.setattr(
        app.services.job_scheduler,
        "AsyncSessionLocal",
        lambda: MockSessionContext(db_session)
    )


@pytest_asyncio.fixture
async def setup_tenant(db_session) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"Job Business {unique_id}",
        slug=f"job-business-{unique_id}",
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant


@pytest_asyncio.fixture
async def role_tokens(client: AsyncClient, setup_tenant: Tenant, db_session):
    tenant_id = setup_tenant.id
    tokens = {}
    
    unique_id = uuid.uuid4().hex[:6]
    owner_email = f"owner_{unique_id}@test.com"
    await client.post("/api/v1/auth/register", json={
        "full_name": "Owner", "email": owner_email, "password": "StrongPassword123!"
    }, headers={"X-Tenant-ID": str(tenant_id)})
    res = await client.post("/api/v1/auth/login", json={
        "email": owner_email, "password": "StrongPassword123!"
    }, headers={"X-Tenant-ID": str(tenant_id)})
    tokens["owner"] = res.json()["access_token"]
    
    manager_id = uuid.uuid4()
    staff_id = uuid.uuid4()
    
    await db_session.execute(insert(User).values(
        id=manager_id, tenant_id=tenant_id, email=f"manager_{unique_id}@test.com",
        full_name="Manager", hashed_password=get_password_hash("StrongPassword123!"),
        role=UserRole.MANAGER, is_active=True,
        created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
    ))
    await db_session.execute(insert(User).values(
        id=staff_id, tenant_id=tenant_id, email=f"staff_{unique_id}@test.com",
        full_name="Staff", hashed_password=get_password_hash("StrongPassword123!"),
        role=UserRole.STAFF, is_active=True,
        created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
    ))
    await db_session.commit()
    
    res = await client.post("/api/v1/auth/login", json={"email": f"manager_{unique_id}@test.com", "password": "StrongPassword123!"}, headers={"X-Tenant-ID": str(tenant_id)})
    tokens["manager"] = res.json()["access_token"]
    
    res = await client.post("/api/v1/auth/login", json={"email": f"staff_{unique_id}@test.com", "password": "StrongPassword123!"}, headers={"X-Tenant-ID": str(tenant_id)})
    tokens["staff"] = res.json()["access_token"]
    
    customer_id = uuid.uuid4()
    await db_session.execute(insert(Customer).values(
        id=customer_id, tenant_id=tenant_id, name="Cust", email=f"cust_{unique_id}@test.com",
        is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
    ))
    await db_session.commit()
    
    await client.post(
        f"/api/v1/customers/{customer_id}/portal-access",
        json={"email": f"cust_{unique_id}@test.com", "password": "StrongPassword123!"},
        headers={"X-Tenant-ID": str(tenant_id), "Authorization": f"Bearer {tokens['owner']}"}
    )
    
    res = await client.post("/api/v1/auth/login", json={"email": f"cust_{unique_id}@test.com", "password": "StrongPassword123!"}, headers={"X-Tenant-ID": str(tenant_id)})
    tokens["customer"] = res.json()["access_token"]
    
    return tokens, str(tenant_id)


@pytest_asyncio.fixture
async def setup_another_tenant(db_session) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"Another Job Business {unique_id}",
        slug=f"another-job-business-{unique_id}",
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant


@pytest_asyncio.fixture
async def another_role_tokens(client: AsyncClient, setup_another_tenant: Tenant, db_session):
    tenant_id = setup_another_tenant.id
    tokens = {}
    unique_id = uuid.uuid4().hex[:6]
    owner_email = f"owner_{unique_id}@test.com"
    await client.post("/api/v1/auth/register", json={
        "full_name": "Owner", "email": owner_email, "password": "StrongPassword123!"
    }, headers={"X-Tenant-ID": str(tenant_id)})
    res = await client.post("/api/v1/auth/login", json={
        "email": owner_email, "password": "StrongPassword123!"
    }, headers={"X-Tenant-ID": str(tenant_id)})
    tokens["owner"] = res.json()["access_token"]
    return tokens, str(tenant_id)


async def test_payment_expiration(client: AsyncClient, role_tokens, db_session):
    tokens, tenant_id = role_tokens
    headers = {"X-Tenant-ID": tenant_id, "Authorization": f"Bearer {tokens['owner']}"}
    
    # Create Product
    product_id = uuid.uuid4()
    await db_session.execute(
        insert(Product).values(
            id=product_id, tenant_id=uuid.UUID(tenant_id), name="Exp Product", price=100.00,
            stock_quantity=10, reorder_level=2, is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    # Create Customer
    customer_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=customer_id, tenant_id=uuid.UUID(tenant_id), name="Exp Cust", email="expcust@test.com",
            is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()
    
    # Checkout using Razorpay to hold order in PENDING_PAYMENT
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 3}, headers=headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "razorpay"}, headers=headers)
    assert res.status_code == 200
    order_id = res.json()["sales_order"]["id"]
    
    # Assert stock reserved (10 - 3 = 7)
    res_p = await db_session.execute(select(Product).where(Product.id == product_id))
    product = res_p.scalar_one()
    assert product.stock_quantity == 7
    
    # Artificially age the order to 20 minutes ago
    twenty_mins_ago = datetime.now(timezone.utc) - timedelta(minutes=20)
    await db_session.execute(
        update(SalesOrder).where(SalesOrder.id == uuid.UUID(order_id)).values(created_at=twenty_mins_ago)
    )
    await db_session.commit()
    
    # Run manual job
    run_res = await client.post("/api/v1/jobs/run/payment_expiration", headers=headers)
    assert run_res.status_code == 200
    assert run_res.json()["status"] == "success"
    assert run_res.json()["metadata_json"]["expired_orders_count"] == 1
    
    # Verify order is cancelled and stock restored to 10
    o_res = await db_session.execute(select(SalesOrder).where(SalesOrder.id == uuid.UUID(order_id)))
    order = o_res.scalar_one()
    assert order.status == SalesOrderStatus.CANCELLED
    
    await db_session.refresh(product)
    assert product.stock_quantity == 10


async def test_notification_retry(client: AsyncClient, role_tokens, db_session):
    tokens, tenant_id = role_tokens
    headers = {"X-Tenant-ID": tenant_id, "Authorization": f"Bearer {tokens['owner']}"}
    
    # Create a notification in failed state with a "_fail" recipient so it continues failing
    notif_id = uuid.uuid4()
    await db_session.execute(
        insert(Notification).values(
            id=notif_id,
            tenant_id=uuid.UUID(tenant_id),
            recipient="test_retry_fail@example.com_fail",
            subject="Retry Fail Test",
            message="Test Msg",
            channel=NotificationChannel.EMAIL,
            notification_type=NotificationType.PORTAL_ACCESS_GRANTED,
            status=NotificationStatus.FAILED,
            provider_response={"status": "failed", "retry_count": 0},
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
    )
    
    # Create another notification in failed state but without "_fail" recipient (should succeed on retry)
    notif_success_id = uuid.uuid4()
    await db_session.execute(
        insert(Notification).values(
            id=notif_success_id,
            tenant_id=uuid.UUID(tenant_id),
            recipient="test_retry_success@example.com",
            subject="Retry Success Test",
            message="Test Msg 2",
            channel=NotificationChannel.EMAIL,
            notification_type=NotificationType.PORTAL_ACCESS_GRANTED,
            status=NotificationStatus.FAILED,
            provider_response={"status": "failed", "retry_count": 0},
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()
    
    # 1. Run notification retry job
    run_res = await client.post("/api/v1/jobs/run/notification_retry", headers=headers)
    assert run_res.status_code == 200
    assert run_res.json()["status"] == "success"
    
    # Verify success notif is now SENT
    res_s = await db_session.execute(select(Notification).where(Notification.id == notif_success_id))
    success_notif = res_s.scalar_one()
    assert success_notif.status == NotificationStatus.SENT
    assert success_notif.provider_response["retry_count"] == 1
    
    # Verify failing notif remains FAILED, retry count incremented to 1
    res_f = await db_session.execute(select(Notification).where(Notification.id == notif_id))
    fail_notif = res_f.scalar_one()
    assert fail_notif.status == NotificationStatus.FAILED
    assert fail_notif.provider_response["retry_count"] == 1
    
    # 2. Run again -> retry_count becomes 2
    await client.post("/api/v1/jobs/run/notification_retry", headers=headers)
    await db_session.refresh(fail_notif)
    assert fail_notif.provider_response["retry_count"] == 2
    
    # 3. Run again -> retry_count becomes 3
    await client.post("/api/v1/jobs/run/notification_retry", headers=headers)
    await db_session.refresh(fail_notif)
    assert fail_notif.provider_response["retry_count"] == 3
    
    # 4. Run again -> retry_count remains 3 (max retries exceeded, skipped)
    await client.post("/api/v1/jobs/run/notification_retry", headers=headers)
    await db_session.refresh(fail_notif)
    assert fail_notif.provider_response["retry_count"] == 3


async def test_shipment_monitoring(client: AsyncClient, role_tokens, db_session):
    tokens, tenant_id = role_tokens
    headers = {"X-Tenant-ID": tenant_id, "Authorization": f"Bearer {tokens['owner']}"}
    
    # Create Product & Customer
    product_id = uuid.uuid4()
    customer_id = uuid.uuid4()
    await db_session.execute(
        insert(Product).values(
            id=product_id, tenant_id=uuid.UUID(tenant_id), name="Ship Product", price=50.00,
            stock_quantity=10, reorder_level=2, is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Customer).values(
            id=customer_id, tenant_id=uuid.UUID(tenant_id), name="Ship Cust", email="ship@cust.com",
            address="456 Shipping Lane", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()
    
    # Checkout with COD
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "cod"}, headers=headers)
    assert res.status_code == 200
    order_id = res.json()["sales_order"]["id"]
    
    # Transition: PENDING_PAYMENT -> PROCESSING -> PACKED -> SHIPPED (triggers shipment auto-creation)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "processing"}, headers=headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "packed"}, headers=headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "shipped"}, headers=headers)
    
    # Verify shipment exists and status is LABEL_CREATED
    ship_res = await db_session.execute(select(Shipment).where(Shipment.sales_order_id == uuid.UUID(order_id)))
    shipment = ship_res.scalar_one()
    assert shipment.status == ShipmentStatus.LABEL_CREATED
    
    # Verify COD Payment is PENDING
    pay_res = await db_session.execute(select(Payment).where(Payment.sales_order_id == uuid.UUID(order_id)))
    payment = pay_res.scalar_one()
    assert payment.status == PaymentStatus.PENDING
    
    # Run shipment monitoring job 1: LABEL_CREATED -> IN_TRANSIT
    run_res = await client.post("/api/v1/jobs/run/shipment_monitoring", headers=headers)
    assert run_res.status_code == 200
    await db_session.refresh(shipment)
    assert shipment.status == ShipmentStatus.IN_TRANSIT
    
    # Run shipment monitoring job 2: IN_TRANSIT -> OUT_FOR_DELIVERY
    await client.post("/api/v1/jobs/run/shipment_monitoring", headers=headers)
    await db_session.refresh(shipment)
    assert shipment.status == ShipmentStatus.OUT_FOR_DELIVERY
    
    # Run shipment monitoring job 3: OUT_FOR_DELIVERY -> DELIVERED (also completes COD and transitions Order)
    await client.post("/api/v1/jobs/run/shipment_monitoring", headers=headers)
    await db_session.refresh(shipment)
    assert shipment.status == ShipmentStatus.DELIVERED
    
    # Verify order is DELIVERED
    o_res = await db_session.execute(select(SalesOrder).where(SalesOrder.id == uuid.UUID(order_id)))
    order = o_res.scalar_one()
    assert order.status == SalesOrderStatus.DELIVERED
    
    # Verify payment is COMPLETED
    await db_session.refresh(payment)
    assert payment.status == PaymentStatus.COMPLETED


async def test_inventory_health(client: AsyncClient, role_tokens, db_session):
    tokens, tenant_id = role_tokens
    headers = {"X-Tenant-ID": tenant_id, "Authorization": f"Bearer {tokens['owner']}"}
    
    # Create product with stock = 0 to trigger OUT_OF_STOCK alert
    product_id = uuid.uuid4()
    await db_session.execute(
        insert(Product).values(
            id=product_id, tenant_id=uuid.UUID(tenant_id), name="Alert Product", price=100.00,
            stock_quantity=0, reorder_level=2, is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()
    
    # Verify no open alerts currently exist
    alert_res = await db_session.execute(
        select(Alert).where(Alert.tenant_id == uuid.UUID(tenant_id), Alert.entity_id == product_id)
    )
    assert len(alert_res.scalars().all()) == 0
    
    # Run inventory health job
    run_res = await client.post("/api/v1/jobs/run/inventory_health", headers=headers)
    assert run_res.status_code == 200
    assert run_res.json()["status"] == "success"
    
    # Verify alert created
    alert_res2 = await db_session.execute(
        select(Alert).where(Alert.tenant_id == uuid.UUID(tenant_id), Alert.entity_id == product_id)
    )
    alerts = alert_res2.scalars().all()
    assert len(alerts) == 1
    assert alerts[0].alert_type == AlertType.OUT_OF_STOCK


async def test_jobs_rbac(client: AsyncClient, role_tokens):
    tokens, tenant_id = role_tokens
    
    # CUSTOMER role blocked (403)
    c_res = await client.get("/api/v1/jobs/", headers={"X-Tenant-ID": tenant_id, "Authorization": f"Bearer {tokens['customer']}"})
    assert c_res.status_code == 403
    
    # OWNER/MANAGER/STAFF allowed (200)
    for role in ["owner", "manager", "staff"]:
        res = await client.get("/api/v1/jobs/", headers={"X-Tenant-ID": tenant_id, "Authorization": f"Bearer {tokens[role]}"})
        assert res.status_code == 200
        assert len(res.json()) == 4


async def test_jobs_tenant_isolation(client: AsyncClient, role_tokens, another_role_tokens, db_session):
    tokens_a, tenant_a = role_tokens
    tokens_b, tenant_b = another_role_tokens
    
    headers_a = {"X-Tenant-ID": tenant_a, "Authorization": f"Bearer {tokens_a['owner']}"}
    headers_b = {"X-Tenant-ID": tenant_b, "Authorization": f"Bearer {tokens_b['owner']}"}
    
    # Run a job for Tenant A
    run_res = await client.post("/api/v1/jobs/run/inventory_health", headers=headers_a)
    assert run_res.status_code == 200
    
    # Retrieve history for Tenant A
    history_a = await client.get("/api/v1/jobs/history", headers=headers_a)
    assert history_a.status_code == 200
    assert len(history_a.json()) == 1
    assert history_a.json()[0]["job_name"] == "inventory_health"
    
    # Retrieve history for Tenant B (should be empty, cannot see Tenant A's jobs)
    history_b = await client.get("/api/v1/jobs/history", headers=headers_b)
    assert history_b.status_code == 200
    assert len(history_b.json()) == 0


async def test_dashboard_kpis(client: AsyncClient, role_tokens, db_session):
    tokens, tenant_id = role_tokens
    headers = {"X-Tenant-ID": tenant_id, "Authorization": f"Bearer {tokens['owner']}"}
    
    # Insert job history records
    # 1. Active (running) job
    await db_session.execute(
        insert(JobExecution).values(
            id=uuid.uuid4(),
            job_name="payment_expiration",
            tenant_id=uuid.UUID(tenant_id),
            status="running",
            started_at=datetime.now(timezone.utc),
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
    )
    # 2. Failed job
    await db_session.execute(
        insert(JobExecution).values(
            id=uuid.uuid4(),
            job_name="notification_retry",
            tenant_id=uuid.UUID(tenant_id),
            status="failed",
            started_at=datetime.now(timezone.utc),
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
    )
    # 3. Successful job (within 24 hours)
    await db_session.execute(
        insert(JobExecution).values(
            id=uuid.uuid4(),
            job_name="shipment_monitoring",
            tenant_id=uuid.UUID(tenant_id),
            status="success",
            started_at=datetime.now(timezone.utc) - timedelta(hours=2),
            completed_at=datetime.now(timezone.utc) - timedelta(hours=2),
            created_at=datetime.now(timezone.utc) - timedelta(hours=2),
            updated_at=datetime.now(timezone.utc) - timedelta(hours=2)
        )
    )
    # 4. Successful job (older than 24 hours, should NOT be counted)
    await db_session.execute(
        insert(JobExecution).values(
            id=uuid.uuid4(),
            job_name="inventory_health",
            tenant_id=uuid.UUID(tenant_id),
            status="success",
            started_at=datetime.now(timezone.utc) - timedelta(hours=30),
            completed_at=datetime.now(timezone.utc) - timedelta(hours=30),
            created_at=datetime.now(timezone.utc) - timedelta(hours=30),
            updated_at=datetime.now(timezone.utc) - timedelta(hours=30)
        )
    )
    await db_session.commit()
    
    # Call dashboard GET / endpoint
    dash_res = await client.get("/api/v1/dashboard/", headers=headers)
    assert dash_res.status_code == 200
    kpis = dash_res.json()["kpis"]
    
    assert kpis["active_jobs"] == 1
    assert kpis["failed_jobs"] == 1
    assert kpis["completed_jobs_last_24h"] == 1
