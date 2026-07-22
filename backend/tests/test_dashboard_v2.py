import pytest
import pytest_asyncio
import uuid
import datetime
from decimal import Decimal
from httpx import AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.tenant import Tenant
from app.models.product import Product
from app.models.sales_order import SalesOrder


@pytest_asyncio.fixture
async def tenant_a(db_session: AsyncSession) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"Dashboard Tenant A {unique_id}",
        slug=f"dash-tenant-a-{unique_id}",
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant


@pytest_asyncio.fixture
async def tenant_b(db_session: AsyncSession) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"Dashboard Tenant B {unique_id}",
        slug=f"dash-tenant-b-{unique_id}",
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant


@pytest_asyncio.fixture
async def headers_a(client: AsyncClient, tenant_a: Tenant) -> dict:
    unique_id = uuid.uuid4().hex[:6]
    headers = {"X-Tenant-ID": str(tenant_a.id)}
    payload = {
        "email": f"owner_a_{unique_id}@example.com",
        "password": "StrongPassword123",
        "full_name": "Owner A",
    }
    await client.post("/api/v1/auth/register", json=payload, headers=headers)
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
        headers=headers,
    )
    token = login_res.json()["access_token"]
    return {
        "X-Tenant-ID": str(tenant_a.id),
        "Authorization": f"Bearer {token}",
    }


@pytest_asyncio.fixture
async def headers_b(client: AsyncClient, tenant_b: Tenant) -> dict:
    unique_id = uuid.uuid4().hex[:6]
    headers = {"X-Tenant-ID": str(tenant_b.id)}
    payload = {
        "email": f"owner_b_{unique_id}@example.com",
        "password": "StrongPassword123",
        "full_name": "Owner B",
    }
    await client.post("/api/v1/auth/register", json=payload, headers=headers)
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
        headers=headers,
    )
    token = login_res.json()["access_token"]
    return {
        "X-Tenant-ID": str(tenant_b.id),
        "Authorization": f"Bearer {token}",
    }


@pytest.mark.asyncio
async def test_dashboard_empty_tenant_defaults(
    client: AsyncClient, headers_b: dict
):
    res = await client.get("/api/v1/dashboard/", headers=headers_b)
    assert res.status_code == 200, res.text
    data = res.json()

    assert "kpis" in data
    assert "recent_activity" in data
    assert "top_selling_products" in data
    assert "low_stock_products" in data

    kpis = data["kpis"]
    assert kpis["total_products"] == 0
    assert float(kpis["inventory_value"]) == 0.00
    assert kpis["total_customers"] == 0
    assert kpis["total_suppliers"] == 0
    assert kpis["low_stock_count"] == 0
    assert kpis["pending_purchase_orders"] == 0
    assert kpis["pending_sales_orders"] == 0
    assert float(kpis["total_revenue"]) == 0.00
    assert float(kpis["monthly_revenue"]) == 0.00
    assert float(kpis["today_revenue"]) == 0.00

    assert len(data["recent_activity"]) == 1  # only login_success activity
    assert len(data["top_selling_products"]) == 0
    assert len(data["low_stock_products"]) == 0


@pytest.mark.asyncio
async def test_dashboard_kpis_and_revenue_periods(
    client: AsyncClient, headers_a: dict, db_session: AsyncSession, tenant_a: Tenant
):
    # 1. Create a customer
    cust_res = await client.post(
        "/api/v1/customers/",
        json={"name": "Dashboard Customer", "email": "dash_cust@example.com"},
        headers=headers_a,
    )
    customer_id = cust_res.json()["id"]

    # 2. Create products
    p1 = await client.post(
        "/api/v1/products/",
        json={"name": "Prod 1", "price": "100.00", "stock_quantity": 5},  # Low stock
        headers=headers_a,
    )
    p2 = await client.post(
        "/api/v1/products/",
        json={"name": "Prod 2", "price": "20.00", "stock_quantity": 20},
        headers=headers_a,
    )
    product_1_id = p1.json()["id"]
    product_2_id = p2.json()["id"]

    # 3. Create Sales Orders and complete them at custom dates (to test today/monthly/total revenue)
    # SO 1: Completed Today (Total=140.00)
    so1_res = await client.post(
        "/api/v1/sales-orders/",
        json={
            "customer_id": customer_id,
            "tax_amount": "40.00",
            "items": [
                {"product_id": product_1_id, "quantity": 1, "unit_price": "100.00"},
            ],
        },
        headers=headers_a,
    )
    so1_id = so1_res.json()["id"]
    await client.post(f"/api/v1/sales-orders/{so1_id}/complete", headers=headers_a)

    # SO 2: Completed 5 days ago (this month, not today) (Total=40.00)
    # We will complete it normally then update completed_at via SQL to simulate historic dates
    so2_res = await client.post(
        "/api/v1/sales-orders/",
        json={
            "customer_id": customer_id,
            "items": [
                {"product_id": product_2_id, "quantity": 2, "unit_price": "20.00"},
            ],
        },
        headers=headers_a,
    )
    so2_id = so2_res.json()["id"]
    await client.post(f"/api/v1/sales-orders/{so2_id}/complete", headers=headers_a)

    # SO 3: Completed 40 days ago (neither this month nor today) (Total=20.00)
    so3_res = await client.post(
        "/api/v1/sales-orders/",
        json={
            "customer_id": customer_id,
            "items": [
                {"product_id": product_2_id, "quantity": 1, "unit_price": "20.00"},
            ],
        },
        headers=headers_a,
    )
    so3_id = so3_res.json()["id"]
    await client.post(f"/api/v1/sales-orders/{so3_id}/complete", headers=headers_a)

    # Let's adjust SO completed timestamps:
    now = datetime.datetime.utcnow()
    five_days_ago = now - datetime.timedelta(days=5)
    forty_days_ago = now - datetime.timedelta(days=40)

    # Execute SQL update to simulate historic times
    await db_session.execute(
        text("UPDATE sales_orders SET completed_at = :dt WHERE id = :id"),
        {"dt": five_days_ago, "id": uuid.UUID(so2_id).hex},
    )
    await db_session.execute(
        text("UPDATE sales_orders SET completed_at = :dt WHERE id = :id"),
        {"dt": forty_days_ago, "id": uuid.UUID(so3_id).hex},
    )
    await db_session.commit()

    # 4. Fetch Dashboard
    res = await client.get("/api/v1/dashboard/", headers=headers_a)
    assert res.status_code == 200, res.text
    data = res.json()

    kpis = data["kpis"]
    # Products = 2
    assert kpis["total_products"] == 2
    # Stock levels:
    # Prod 1: 5 - 1 = 4 (remaining) => Value = 4 * 100 = 400.00
    # Prod 2: 20 - 2(SO2) - 1(SO3) = 17 => Value = 17 * 20 = 340.00
    # Inventory Valuation = 400 + 340 = 740.00
    assert float(kpis["inventory_value"]) == 740.00
    assert kpis["total_customers"] == 1
    assert kpis["low_stock_count"] == 1  # Prod 1 (4 units)
    assert kpis["pending_sales_orders"] == 0

    # Revenue Verification:
    # Total Revenue: SO1(140.00) + SO2(40.00) + SO3(20.00) = 200.00
    # Monthly Revenue: SO1(140.00) + SO2(40.00) = 180.00
    # Today's Revenue: SO1(140.00)
    assert float(kpis["total_revenue"]) == 200.00
    assert float(kpis["monthly_revenue"]) == 180.00
    assert float(kpis["today_revenue"]) == 140.00

    # Check Recent Activity Sorting (DESC by created_at)
    activity = data["recent_activity"]
    assert len(activity) > 1
    timestamps = [item["created_at"] for item in activity]
    assert timestamps == sorted(timestamps, reverse=True)


@pytest.mark.asyncio
async def test_dashboard_tenant_isolation(
    client: AsyncClient, headers_a: dict, headers_b: dict
):
    # Tenant A creates a customer & product
    await client.post(
        "/api/v1/customers/",
        json={"name": "Customer Isolation", "email": "iso@example.com"},
        headers=headers_a,
    )

    # Fetch Tenant B dashboard - should show 0 customers
    res_b = await client.get("/api/v1/dashboard/", headers=headers_b)
    assert res_b.status_code == 200
    kpis_b = res_b.json()["kpis"]
    assert kpis_b["total_customers"] == 0
