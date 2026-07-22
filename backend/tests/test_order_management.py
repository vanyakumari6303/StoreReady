import pytest
import pytest_asyncio
import uuid
from httpx import AsyncClient
from datetime import datetime, timezone
from sqlalchemy import insert, select, update
from decimal import Decimal

from app.models.tenant import Tenant
from app.models.customer import Customer
from app.models.product import Product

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


async def test_order_lifecycle(
    client: AsyncClient,
    auth_headers: dict,
    setup_tenant: Tenant,
    db_session
):
    tenant_id = setup_tenant.id
    product_id = uuid.uuid4()
    customer_id = uuid.uuid4()

    # Create Product
    await db_session.execute(
        insert(Product).values(
            id=product_id, tenant_id=tenant_id, name="Test Product", price=10.0,
            stock_quantity=50, reorder_level=10, is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    # Create Customer
    await db_session.execute(
        insert(Customer).values(
            id=customer_id, tenant_id=tenant_id, name="Test Customer", email="cust@test.com",
            is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    # Checkout to create an order
    res = await client.post(
        "/api/v1/cart/items",
        json={"product_id": str(product_id), "quantity": 5},
        headers=auth_headers,
    )
    assert res.status_code == 200

    res = await client.post(
        "/api/v1/cart/checkout",
        json={"customer_id": str(customer_id), "tax_amount": 0, "discount_amount": 0},
        headers=auth_headers,
    )
    assert res.status_code == 200
    order_id = res.json()["sales_order"]["id"]

    # Verify order is PENDING
    res = await client.get(
        f"/api/v1/orders/{order_id}",
        headers=auth_headers,
    )
    assert res.status_code == 200
    assert res.json()["status"] == "pending_payment"

    # Valid transitions
    transitions = [
        ("processing", "processing_at"),
        ("packed", "packed_at"),
        ("shipped", "shipped_at"),
        ("delivered", "delivered_at"),
    ]

    for new_status, timestamp_field in transitions:
        res = await client.patch(
            f"/api/v1/orders/{order_id}/status",
            json={"status": new_status},
            headers=auth_headers,
        )
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == new_status
        assert data[timestamp_field] is not None

    # Invalid transition (e.g. Delivered -> Packed)
    res = await client.patch(
        f"/api/v1/orders/{order_id}/status",
        json={"status": "packed"},
        headers=auth_headers,
    )
    assert res.status_code == 400

    # Cannot cancel DELIVERED
    res = await client.patch(
        f"/api/v1/orders/{order_id}/status",
        json={"status": "cancelled"},
        headers=auth_headers,
    )
    assert res.status_code == 400


async def test_order_cancellation_restores_inventory(
    client: AsyncClient,
    auth_headers: dict,
    setup_tenant: Tenant,
    db_session
):
    tenant_id = setup_tenant.id
    product_id = uuid.uuid4()
    customer_id = uuid.uuid4()

    await db_session.execute(
        insert(Product).values(
            id=product_id, tenant_id=tenant_id, name="Test Product 2", price=10.0,
            stock_quantity=50, reorder_level=10, is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Customer).values(
            id=customer_id, tenant_id=tenant_id, name="Test Customer 2", email="cust2@test.com",
            is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    # Checkout
    await client.post(
        "/api/v1/cart/items",
        json={"product_id": str(product_id), "quantity": 10},
        headers=auth_headers,
    )
    res = await client.post(
        "/api/v1/cart/checkout",
        json={"customer_id": str(customer_id), "tax_amount": 0, "discount_amount": 0},
        headers=auth_headers,
    )
    assert res.status_code == 200
    order_id = res.json()["sales_order"]["id"]

    prod_res = await db_session.execute(select(Product).where(Product.id == product_id))
    product = prod_res.scalar_one()
    assert product.stock_quantity == 40

    # Cancel
    res = await client.patch(
        f"/api/v1/orders/{order_id}/status",
        json={"status": "cancelled"},
        headers=auth_headers,
    )
    assert res.status_code == 200

    # Verify inventory is restored
    await db_session.refresh(product)
    assert product.stock_quantity == 50


async def test_dashboard_kpis(
    client: AsyncClient,
    auth_headers: dict,
    setup_tenant: Tenant,
    db_session
):
    tenant_id = setup_tenant.id
    product_id = uuid.uuid4()
    customer_id = uuid.uuid4()

    await db_session.execute(
        insert(Product).values(
            id=product_id, tenant_id=tenant_id, name="Test Product 3", price=10.0,
            stock_quantity=100, reorder_level=10, is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Customer).values(
            id=customer_id, tenant_id=tenant_id, name="Test Customer 3", email="cust3@test.com",
            is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    # Create an order and push it to SHIPPED
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "tax_amount": 0, "discount_amount": 0}, headers=auth_headers)
    order_id = res.json()["sales_order"]["id"]

    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "processing"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "packed"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "shipped"}, headers=auth_headers)

    res = await client.get(
        "/api/v1/dashboard/",
        headers=auth_headers,
    )
    assert res.status_code == 200
    kpis = res.json()["kpis"]
    # Check that shipped_orders includes our order (may be >0 due to previous tests)
    assert kpis["shipped_orders"] >= 1
    assert kpis["orders_today"] >= 1


async def test_customer_order_history(
    client: AsyncClient,
    auth_headers: dict,
    setup_tenant: Tenant,
    db_session
):
    tenant_id = setup_tenant.id
    customer_id = uuid.uuid4()

    await db_session.execute(
        insert(Customer).values(
            id=customer_id, tenant_id=tenant_id, name="Test Customer 4", email="cust4@test.com",
            is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    res = await client.get(
        f"/api/v1/customers/{customer_id}/orders",
        headers=auth_headers,
    )
    assert res.status_code == 200
    assert isinstance(res.json(), list)
