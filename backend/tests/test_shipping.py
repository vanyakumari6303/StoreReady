import pytest
import uuid
from datetime import datetime, timedelta, timezone
from httpx import AsyncClient
from sqlalchemy import select, insert

from app.models.tenant import Tenant
from app.models.customer import Customer
from app.models.product import Product
from app.models.sales_order import SalesOrder
from app.models.payment import Payment
from app.models.shipment import Shipment, ShipmentEvent
from app.models.enums import SalesOrderStatus, PaymentStatus, PaymentProvider, ShipmentStatus, CourierProvider
from app.core.config import settings

import pytest_asyncio

pytestmark = pytest.mark.asyncio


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


@pytest_asyncio.fixture
async def customer_headers(client: AsyncClient, setup_tenant: Tenant, auth_headers: dict, db_session) -> dict:
    unique_id = uuid.uuid4().hex[:6]
    headers = {"X-Tenant-ID": str(setup_tenant.id)}
    
    # Create Customer
    customer_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=customer_id, tenant_id=setup_tenant.id, name="Portal Customer", email=f"cust_{unique_id}@example.com",
            is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    # Register customer user
    reg_payload = {
        "email": f"cust_{unique_id}@example.com",
        "password": "StrongPassword123",
        "full_name": "Portal Customer",
    }
    await client.post(f"/api/v1/customers/{customer_id}/portal-access", json=reg_payload, headers=auth_headers)
    
    # Login
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": reg_payload["email"], "password": reg_payload["password"]},
        headers=headers,
    )
    token = login_res.json()["access_token"]
    return {
        "X-Tenant-ID": str(setup_tenant.id),
        "Authorization": f"Bearer {token}",
        "customer_id": customer_id
    }


@pytest_asyncio.fixture
async def setup_data(db_session, setup_tenant: Tenant):
    tenant_id = setup_tenant.id
    product_id = uuid.uuid4()
    customer_id = uuid.uuid4()

    # Create Product
    await db_session.execute(
        insert(Product).values(
            id=product_id, tenant_id=tenant_id, name="Test Shipping Product", price=45.00,
            stock_quantity=100, reorder_level=5, is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    # Create Customer
    await db_session.execute(
        insert(Customer).values(
            id=customer_id, tenant_id=tenant_id, name="Shipping Cust", email="ship@cust.com",
            address="123 Ocean Drive, SF", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()
    return tenant_id, product_id, customer_id


async def test_automatic_shipment_creation_on_shipped(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, product_id, customer_id = setup_data

    # 1. Checkout an order with COD
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "cod"}, headers=auth_headers)
    assert res.status_code == 200
    order_id = res.json()["sales_order"]["id"]

    # 2. Progress order status: PENDING_PAYMENT -> PROCESSING -> PACKED -> SHIPPED
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "processing"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "packed"}, headers=auth_headers)
    
    shipped_res = await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "shipped"}, headers=auth_headers)
    assert shipped_res.status_code == 200

    # 3. Verify Shipment record automatically created in the database
    ship_res = await db_session.execute(select(Shipment).where(Shipment.sales_order_id == uuid.UUID(order_id)))
    shipment = ship_res.scalar_one_or_none()
    assert shipment is not None
    assert shipment.status == ShipmentStatus.LABEL_CREATED
    assert shipment.tracking_number.startswith("MOCKTRK")
    assert shipment.tracking_url is not None
    assert shipment.recipient_name == "Shipping Cust"
    assert shipment.shipping_address == "123 Ocean Drive, SF"

    # 4. Verify initial ShipmentEvent is logged
    event_res = await db_session.execute(select(ShipmentEvent).where(ShipmentEvent.shipment_id == shipment.id))
    events = event_res.scalars().all()
    assert len(events) == 1
    assert events[0].status == ShipmentStatus.LABEL_CREATED


async def test_tracking_event_progression_and_manual_updates(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, product_id, customer_id = setup_data

    # Checkout and advance to SHIPPED to generate shipment
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "cod"}, headers=auth_headers)
    order_id = res.json()["sales_order"]["id"]
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "processing"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "packed"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "shipped"}, headers=auth_headers)

    # Get shipment ID
    ship_res = await db_session.execute(select(Shipment).where(Shipment.sales_order_id == uuid.UUID(order_id)))
    shipment = ship_res.scalar_one()

    # Manual event addition: IN_TRANSIT
    event_payload = {
        "status": "in_transit",
        "location": "SF Sorting Facility",
        "description": "Package departed facility"
    }
    update_res = await client.post(
        f"/api/v1/shipments/{shipment.id}/events",
        json=event_payload,
        headers=auth_headers
    )
    assert update_res.status_code == 200
    assert update_res.json()["status"] == "in_transit"

    # Query database to confirm event and timestamps
    await db_session.refresh(shipment)
    assert shipment.status == ShipmentStatus.IN_TRANSIT
    assert shipment.shipped_at is not None

    events_res = await db_session.execute(
        select(ShipmentEvent)
        .where(ShipmentEvent.shipment_id == shipment.id)
        .order_by(ShipmentEvent.timestamp.desc())
    )
    latest_event = events_res.scalars().all()[0]
    assert latest_event.status == ShipmentStatus.IN_TRANSIT
    assert latest_event.location == "SF Sorting Facility"


async def test_automatic_delivery_sync_and_cod_payment_completion(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, product_id, customer_id = setup_data

    # Checkout and advance to SHIPPED (COD)
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "cod"}, headers=auth_headers)
    order_id = res.json()["sales_order"]["id"]
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "processing"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "packed"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "shipped"}, headers=auth_headers)

    # Get shipment
    ship_res = await db_session.execute(select(Shipment).where(Shipment.sales_order_id == uuid.UUID(order_id)))
    shipment = ship_res.scalar_one()

    # Complete shipment: transition to DELIVERED
    event_payload = {
        "status": "delivered",
        "location": "Customer Front Door",
        "description": "Left on porch"
    }
    update_res = await client.post(
        f"/api/v1/shipments/{shipment.id}/events",
        json=event_payload,
        headers=auth_headers
    )
    assert update_res.status_code == 200

    # 1. Verify SalesOrder transitioned to DELIVERED automatically
    order_res = await client.get(f"/api/v1/orders/{order_id}", headers=auth_headers)
    assert order_res.json()["status"] == "delivered"

    # 2. Verify COD Payment automatically transitioned to COMPLETED
    pay_res = await db_session.execute(select(Payment).where(Payment.sales_order_id == uuid.UUID(order_id)))
    payment = pay_res.scalar_one()
    assert payment.status == PaymentStatus.COMPLETED
    assert payment.payment_method == "cash"


async def test_tenant_isolation(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, product_id, customer_id = setup_data

    # Create shipment for Tenant A
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "cod"}, headers=auth_headers)
    order_id = res.json()["sales_order"]["id"]
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "processing"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "packed"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "shipped"}, headers=auth_headers)

    ship_res = await db_session.execute(select(Shipment).where(Shipment.sales_order_id == uuid.UUID(order_id)))
    shipment = ship_res.scalar_one()

    # Create Tenant B
    unique_id = uuid.uuid4().hex[:6]
    other_tenant = Tenant(name=f"B_{unique_id}", slug=f"b-{unique_id}")
    db_session.add(other_tenant)
    await db_session.commit()
    await db_session.refresh(other_tenant)

    # Register owner for Tenant B
    await client.post("/api/v1/auth/register", json={
        "email": f"owner_{unique_id}@example.com", "password": "StrongPassword123", "full_name": "B Owner"
    }, headers={"X-Tenant-ID": str(other_tenant.id)})
    
    # Login
    login_res = await client.post("/api/v1/auth/login", json={
        "email": f"owner_{unique_id}@example.com", "password": "StrongPassword123"
    }, headers={"X-Tenant-ID": str(other_tenant.id)})
    
    other_headers = {
        "X-Tenant-ID": str(other_tenant.id),
        "Authorization": f"Bearer {login_res.json()['access_token']}"
    }

    # Attempt to query Tenant A's shipment details with Tenant B headers -> should return 404
    get_res = await client.get(f"/api/v1/shipments/{shipment.id}", headers=other_headers)
    assert get_res.status_code == 404

    # Attempt to add event to Tenant A's shipment with Tenant B headers -> should return 404
    add_event_res = await client.post(
        f"/api/v1/shipments/{shipment.id}/events",
        json={"status": "in_transit", "description": "Steal checkpoint"},
        headers=other_headers
    )
    assert add_event_res.status_code == 404


async def test_courier_webhook_verification_and_sync(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, product_id, customer_id = setup_data

    # Checkout and advance to SHIPPED
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "cod"}, headers=auth_headers)
    order_id = res.json()["sales_order"]["id"]
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "processing"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "packed"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "shipped"}, headers=auth_headers)

    ship_res = await db_session.execute(select(Shipment).where(Shipment.sales_order_id == uuid.UUID(order_id)))
    shipment = ship_res.scalar_one()

    webhook_payload = {
        "event": "shipment.status_updated",
        "provider": "custom",
        "tracking_number": shipment.tracking_number,
        "status": "delivered",
        "location": "Front Desk Office",
        "description": "Delivered to receptionist",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }

    # 1. Test missing or invalid signature
    bad_sig_res = await client.post(
        "/api/v1/shipments/webhook",
        json=webhook_payload,
        headers={"X-Webhook-Signature": "invalid-secret"}
    )
    assert bad_sig_res.status_code == 401

    # 2. Test valid signature
    good_sig_res = await client.post(
        "/api/v1/shipments/webhook",
        json=webhook_payload,
        headers={"X-Webhook-Signature": settings.SHIPPING_WEBHOOK_SECRET}
    )
    assert good_sig_res.status_code == 200
    assert good_sig_res.json() == {"status": "ok"}

    # 3. Assert shipment is DELIVERED and order transitioned
    await db_session.refresh(shipment)
    assert shipment.status == ShipmentStatus.DELIVERED
    
    order_res = await client.get(f"/api/v1/orders/{order_id}", headers=auth_headers)
    assert order_res.json()["status"] == "delivered"


async def test_customer_portal_tracking_timeline(client: AsyncClient, auth_headers: dict, customer_headers: dict, setup_data, db_session):
    tenant_id, product_id, _ = setup_data
    headers = customer_headers.copy()
    customer_id = headers.pop("customer_id")

    # 1. Place order for this customer
    # We must register items in the customer's cart
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 2}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "cod"}, headers=auth_headers)
    assert res.status_code == 200
    order_id = res.json()["sales_order"]["id"]

    # 2. Try fetching tracking before shipment created (still in PENDING_PAYMENT or PROCESSING)
    track_res = await client.get(f"/api/v1/customer-portal/orders/{order_id}/tracking", headers=headers)
    assert track_res.status_code == 200
    data = track_res.json()
    assert data["courier_provider"] is None
    assert data["tracking_number"] is None
    assert len(data["carrier_events"]) == 0

    # 3. Dispatch the order to SHIPPED
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "processing"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "packed"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "shipped"}, headers=auth_headers)

    db_session.expire_all()

    # 4. Fetch tracking again as customer
    track_res = await client.get(f"/api/v1/customer-portal/orders/{order_id}/tracking", headers=headers)
    assert track_res.status_code == 200
    data = track_res.json()
    assert data["courier_provider"] == "custom"
    assert data["tracking_number"] is not None
    assert data["tracking_url"].startswith("https://")
    assert len(data["carrier_events"]) == 1
    assert data["carrier_events"][0]["status"] == "label_created"


async def test_dashboard_shipping_kpis(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, product_id, customer_id = setup_data

    # Retrieve current dashboard values
    initial_res = await client.get("/api/v1/dashboard/", headers=auth_headers)
    initial_kpis = initial_res.json()["kpis"]

    # Checkout and dispatch order 1 to SHIPPED
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "cod"}, headers=auth_headers)
    order_id = res.json()["sales_order"]["id"]
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "processing"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "packed"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "shipped"}, headers=auth_headers)

    # Get shipment details
    ship_res = await db_session.execute(select(Shipment).where(Shipment.sales_order_id == uuid.UUID(order_id)))
    shipment = ship_res.scalar_one()

    # Move shipment to IN_TRANSIT
    await client.post(
        f"/api/v1/shipments/{shipment.id}/events",
        json={"status": "in_transit", "description": "On its way"},
        headers=auth_headers
    )

    # Checkout order 2 (COD) but keep in PACKED (no shipment yet)
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res2 = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "cod"}, headers=auth_headers)
    order_id2 = res2.json()["sales_order"]["id"]
    await client.patch(f"/api/v1/orders/{order_id2}/status", json={"status": "processing"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id2}/status", json={"status": "packed"}, headers=auth_headers)

    # Query dashboard
    dashboard_res = await client.get("/api/v1/dashboard/", headers=auth_headers)
    assert dashboard_res.status_code == 200
    kpis = dashboard_res.json()["kpis"]
    
    assert kpis["total_active_shipments"] == 1
    assert kpis["in_transit_shipments"] == 1
    assert kpis["pending_shipments"] == 0
