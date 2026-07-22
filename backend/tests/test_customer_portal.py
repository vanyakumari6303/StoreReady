import uuid
import pytest
import pytest_asyncio
from httpx import AsyncClient
from sqlalchemy import insert
from datetime import datetime, timezone

from app.models.tenant import Tenant
from app.models.customer import Customer
from app.models.user import User
from app.models.product import Product
from app.models.sales_order import SalesOrder
from app.models.sales_order_item import SalesOrderItem
from app.models.enums import UserRole, SalesOrderStatus

@pytest_asyncio.fixture
async def setup_tenant(db_session):
    unique_id = uuid.uuid4().hex[:6]
    tenant_id = uuid.uuid4()
    tenant = Tenant(
        id=tenant_id,
        name=f"Test Tenant {unique_id}",
        slug=f"test-tenant-{unique_id}",
        is_active=True,
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant

@pytest_asyncio.fixture
async def auth_headers(client: AsyncClient, setup_tenant: Tenant) -> dict:
    tenant_id = setup_tenant.id

    register_data = {
        "full_name": "Admin User",
        "email": "admin@test.com",
        "password": "StrongPassword123!",
    }
    await client.post(
        "/api/v1/auth/register",
        json=register_data,
        headers={"X-Tenant-ID": str(tenant_id)},
    )

    login_data = {
        "email": "admin@test.com",
        "password": "StrongPassword123!",
    }
    response = await client.post(
        "/api/v1/auth/login",
        json=login_data,
        headers={"X-Tenant-ID": str(tenant_id)},
    )
    token = response.json()["access_token"]
    return {
        "Authorization": f"Bearer {token}",
        "X-Tenant-ID": str(tenant_id),
    }

@pytest_asyncio.fixture
async def customer_auth_headers(client: AsyncClient, setup_tenant: Tenant, db_session) -> tuple[dict, str]:
    tenant_id = setup_tenant.id
    customer_id = uuid.uuid4()
    
    # Create a customer
    await db_session.execute(
        insert(Customer).values(
            id=customer_id, tenant_id=tenant_id, name="Portal Customer", email="portal@test.com",
            is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()
    return customer_id
    
async def setup_portal_user(client: AsyncClient, auth_headers: dict, customer_id: uuid.UUID) -> dict:
    # Grant access
    res = await client.post(
        f"/api/v1/customers/{customer_id}/portal-access",
        json={"email": "portal@test.com", "password": "StrongPortalPassword1!"},
        headers=auth_headers
    )
    assert res.status_code == 200
    
    # Login as customer
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": "portal@test.com", "password": "StrongPortalPassword1!"},
        headers={"X-Tenant-ID": auth_headers["X-Tenant-ID"]}
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    
    return {
        "Authorization": f"Bearer {token}",
        "X-Tenant-ID": auth_headers["X-Tenant-ID"]
    }

@pytest.mark.asyncio
async def test_grant_portal_access(client: AsyncClient, auth_headers: dict, setup_tenant: Tenant, db_session):
    customer_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=customer_id, tenant_id=setup_tenant.id, name="Test Cust", email="tc@test.com",
            is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()
    
    res = await client.post(
        f"/api/v1/customers/{customer_id}/portal-access",
        json={"email": "tc@test.com", "password": "StrongPassword123!"},
        headers=auth_headers
    )
    assert res.status_code == 200
    assert res.json()["message"] == "Portal access granted successfully"
    
    # Duplicate should fail
    res2 = await client.post(
        f"/api/v1/customers/{customer_id}/portal-access",
        json={"email": "tc@test.com", "password": "StrongPassword123!"},
        headers=auth_headers
    )
    assert res2.status_code == 400

@pytest.mark.asyncio
async def test_customer_portal_profile(client: AsyncClient, auth_headers: dict, setup_tenant: Tenant, db_session):
    customer_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=customer_id, tenant_id=setup_tenant.id, name="Profile Cust", email="prof@test.com",
            is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()
    
    portal_headers = await setup_portal_user(client, auth_headers, customer_id)
    
    res = await client.get("/api/v1/customer-portal/profile", headers=portal_headers)
    assert res.status_code == 200
    assert res.json()["name"] == "Profile Cust"
    assert res.json()["email"] == "prof@test.com"

@pytest.mark.asyncio
async def test_customer_portal_orders_and_tracking(client: AsyncClient, auth_headers: dict, setup_tenant: Tenant, db_session):
    customer_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=customer_id, tenant_id=setup_tenant.id, name="Order Cust", email="ord@test.com",
            is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()
    
    # Create an order
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant.id, customer_id=customer_id,
            status=SalesOrderStatus.SHIPPED, subtotal_amount=100.0, tax_amount=10.0,
            discount_amount=0.0, total_amount=110.0, order_number="SO-PORTAL-1",
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc),
            shipped_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()
    
    portal_headers = await setup_portal_user(client, auth_headers, customer_id)
    
    # Test orders list
    res = await client.get("/api/v1/customer-portal/orders", headers=portal_headers)
    assert res.status_code == 200
    orders = res.json()
    assert len(orders) == 1
    assert orders[0]["order_number"] == "SO-PORTAL-1"
    
    # Test single order
    res_single = await client.get(f"/api/v1/customer-portal/orders/{order_id}", headers=portal_headers)
    assert res_single.status_code == 200
    assert res_single.json()["status"] == "shipped"
    
    # Test tracking
    res_track = await client.get(f"/api/v1/customer-portal/orders/{order_id}/tracking", headers=portal_headers)
    assert res_track.status_code == 200
    events = res_track.json()["events"]
    assert len(events) == 5 # pending, processing, packed, shipped, delivered (even if null)
    
    # Dashboard
    res_dash = await client.get("/api/v1/customer-portal/dashboard", headers=portal_headers)
    assert res_dash.status_code == 200
    dash = res_dash.json()
    assert dash["total_orders"] == 1
    assert dash["shipped_orders"] == 1
    assert dash["total_spend"] == "110.00"

@pytest.mark.asyncio
async def test_tenant_and_customer_isolation(client: AsyncClient, auth_headers: dict, setup_tenant: Tenant, db_session):
    customer1_id = uuid.uuid4()
    customer2_id = uuid.uuid4()
    
    await db_session.execute(
        insert(Customer).values(
            id=customer1_id, tenant_id=setup_tenant.id, name="Cust 1", email="c1@test.com",
            is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Customer).values(
            id=customer2_id, tenant_id=setup_tenant.id, name="Cust 2", email="c2@test.com",
            is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    
    order2_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order2_id, tenant_id=setup_tenant.id, customer_id=customer2_id,
            status=SalesOrderStatus.PENDING, subtotal_amount=50.0, tax_amount=0.0,
            discount_amount=0.0, total_amount=50.0, order_number="SO-ISO-2",
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc),
        )
    )
    await db_session.commit()
    
    portal_headers1 = await setup_portal_user(client, auth_headers, customer1_id)
    
    # Customer 1 cannot see Customer 2's orders
    res = await client.get("/api/v1/customer-portal/orders", headers=portal_headers1)
    assert res.status_code == 200
    assert len(res.json()) == 0
    
    # Customer 1 cannot fetch Customer 2's specific order
    res2 = await client.get(f"/api/v1/customer-portal/orders/{order2_id}", headers=portal_headers1)
    assert res2.status_code == 404


@pytest.mark.asyncio
async def test_customer_portal_edge_cases(client: AsyncClient, auth_headers: dict, setup_tenant: Tenant, db_session):
    customer_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=customer_id, tenant_id=setup_tenant.id, name="Edge Cust", email="edge@test.com",
            is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    portal_headers = await setup_portal_user(client, auth_headers, customer_id)

    # 1. Invalid UUID
    res_invalid = await client.get("/api/v1/customer-portal/orders/not-a-valid-uuid", headers=portal_headers)
    assert res_invalid.status_code == 400
    assert "Invalid order ID" in res_invalid.json()["detail"]

    res_invalid_track = await client.get("/api/v1/customer-portal/orders/not-a-valid-uuid/tracking", headers=portal_headers)
    assert res_invalid_track.status_code == 400

    res_invalid_notif = await client.get("/api/v1/customer-portal/orders/not-a-valid-uuid/notifications", headers=portal_headers)
    assert res_invalid_notif.status_code == 400

    # 2. Missing Order
    random_uuid = uuid.uuid4()
    res_missing = await client.get(f"/api/v1/customer-portal/orders/{random_uuid}", headers=portal_headers)
    assert res_missing.status_code == 404

    res_missing_track = await client.get(f"/api/v1/customer-portal/orders/{random_uuid}/tracking", headers=portal_headers)
    assert res_missing_track.status_code == 404

    res_missing_notif = await client.get(f"/api/v1/customer-portal/orders/{random_uuid}/notifications", headers=portal_headers)
    assert res_missing_notif.status_code == 404

    # Create a valid order with no shipment and no notifications
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant.id, customer_id=customer_id,
            status=SalesOrderStatus.PENDING, subtotal_amount=120.0, tax_amount=12.0,
            discount_amount=0.0, total_amount=132.0, order_number="SO-EDGE-1",
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    # 3. Missing Shipment (should succeed and return tracking timeline with null courier details)
    res_track = await client.get(f"/api/v1/customer-portal/orders/{order_id}/tracking", headers=portal_headers)
    assert res_track.status_code == 200
    track_data = res_track.json()
    assert track_data["order_number"] == "SO-EDGE-1"
    assert track_data["courier_provider"] is None
    assert track_data["tracking_number"] is None

    # 4. Empty Notification History (should return empty list)
    res_notif = await client.get(f"/api/v1/customer-portal/orders/{order_id}/notifications", headers=portal_headers)
    assert res_notif.status_code == 200
    assert res_notif.json() == []


@pytest.mark.asyncio
async def test_foreign_customer_tracking_and_notifications_isolation(client: AsyncClient, auth_headers: dict, setup_tenant: Tenant, db_session):
    customer1_id = uuid.uuid4()
    customer2_id = uuid.uuid4()
    
    await db_session.execute(
        insert(Customer).values(
            id=customer1_id, tenant_id=setup_tenant.id, name="Cust A", email="ca@test.com",
            is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Customer).values(
            id=customer2_id, tenant_id=setup_tenant.id, name="Cust B", email="cb@test.com",
            is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    
    order2_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order2_id, tenant_id=setup_tenant.id, customer_id=customer2_id,
            status=SalesOrderStatus.PENDING, subtotal_amount=50.0, tax_amount=0.0,
            discount_amount=0.0, total_amount=50.0, order_number="SO-ISO-TRACK",
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc),
        )
    )
    await db_session.commit()
    
    portal_headers1 = await setup_portal_user(client, auth_headers, customer1_id)
    
    # Customer 1 cannot see Customer 2's tracking
    res_track = await client.get(f"/api/v1/customer-portal/orders/{order2_id}/tracking", headers=portal_headers1)
    assert res_track.status_code == 404

    # Customer 1 cannot see Customer 2's notifications
    res_notif = await client.get(f"/api/v1/customer-portal/orders/{order2_id}/notifications", headers=portal_headers1)
    # The endpoint raises 403 Forbidden because it fetches order, checks ownership, and raises 403:
    assert res_notif.status_code in (403, 404)

