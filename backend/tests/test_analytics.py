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
        name=f"Analytics Tenant A {unique_id}",
        slug=f"analytics-tenant-a-{unique_id}",
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant


@pytest_asyncio.fixture
async def tenant_b(db_session: AsyncSession) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"Analytics Tenant B {unique_id}",
        slug=f"analytics-tenant-b-{unique_id}",
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant


@pytest_asyncio.fixture
async def empty_tenant(db_session: AsyncSession) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"Analytics Empty Tenant {unique_id}",
        slug=f"analytics-empty-{unique_id}",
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


@pytest_asyncio.fixture
async def headers_empty(client: AsyncClient, empty_tenant: Tenant) -> dict:
    unique_id = uuid.uuid4().hex[:6]
    headers = {"X-Tenant-ID": str(empty_tenant.id)}
    payload = {
        "email": f"owner_empty_{unique_id}@example.com",
        "password": "StrongPassword123",
        "full_name": "Owner Empty",
    }
    await client.post("/api/v1/auth/register", json=payload, headers=headers)
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
        headers=headers,
    )
    token = login_res.json()["access_token"]
    return {
        "X-Tenant-ID": str(empty_tenant.id),
        "Authorization": f"Bearer {token}",
    }


@pytest_asyncio.fixture
async def setup_data_a(
    client: AsyncClient,
    headers_a: dict,
    tenant_a: Tenant,
    db_session: AsyncSession,
) -> dict:
    # 1. Register customer
    cust_res = await client.post(
        "/api/v1/customers/",
        json={"name": "Cust A", "email": "cust_a@example.com"},
        headers=headers_a,
    )
    customer_id = cust_res.json()["id"]

    # 2. Register products
    # Product 1: low stock
    p1 = await client.post(
        "/api/v1/products/",
        json={"name": "Prod A1", "price": "10.00", "stock_quantity": 5},
        headers=headers_a,
    )
    # Product 2: normal stock
    p2 = await client.post(
        "/api/v1/products/",
        json={"name": "Prod A2", "price": "20.00", "stock_quantity": 15},
        headers=headers_a,
    )
    # Product 3: out of stock / low stock
    p3 = await client.post(
        "/api/v1/products/",
        json={"name": "Prod A3", "price": "5.00", "stock_quantity": 0},
        headers=headers_a,
    )

    product_1_id = p1.json()["id"]
    product_2_id = p2.json()["id"]
    product_3_id = p3.json()["id"]

    # 3. Create and complete Sales Orders
    # SO 1: Completed
    so1_res = await client.post(
        "/api/v1/sales-orders/",
        json={
            "customer_id": customer_id,
            "tax_amount": "4.00",
            "discount_amount": "0.00",
            "items": [
                {"product_id": product_1_id, "quantity": 2, "unit_price": "10.00"},  # 20.00
                {"product_id": product_2_id, "quantity": 1, "unit_price": "20.00"},  # 20.00
            ],
        },
        headers=headers_a,
    )
    so1_id = so1_res.json()["id"]
    await client.post(f"/api/v1/sales-orders/{so1_id}/complete", headers=headers_a)

    # SO 2: Completed
    so2_res = await client.post(
        "/api/v1/sales-orders/",
        json={
            "customer_id": customer_id,
            "tax_amount": "0.00",
            "discount_amount": "5.00",
            "items": [
                {"product_id": product_2_id, "quantity": 2, "unit_price": "20.00"},  # 40.00
            ],
        },
        headers=headers_a,
    )
    so2_id = so2_res.json()["id"]
    await client.post(f"/api/v1/sales-orders/{so2_id}/complete", headers=headers_a)

    # SO 3: Pending (not completed, must not contribute to sales or revenue)
    await client.post(
        "/api/v1/sales-orders/",
        json={
            "customer_id": customer_id,
            "items": [
                {"product_id": product_1_id, "quantity": 1, "unit_price": "10.00"},
            ],
        },
        headers=headers_a,
    )

    return {
        "customer_id": customer_id,
        "product_1_id": product_1_id,
        "product_2_id": product_2_id,
        "product_3_id": product_3_id,
    }


@pytest.mark.asyncio
async def test_inventory_valuation(
    client: AsyncClient, headers_a: dict, setup_data_a: dict
):
    res = await client.get("/api/v1/analytics/inventory-valuation", headers=headers_a)
    assert res.status_code == 200, res.text
    data = res.json()

    # Total products = 3 (Prod A1, Prod A2, Prod A3)
    assert data["total_products"] == 3
    # Total stock units:
    # A1 (after SO 1: 5 - 2 = 3)
    # A2 (after SO 1 and SO 2: 15 - 1 - 2 = 12)
    # A3 (after SOs: 0)
    # Total = 3 + 12 + 0 = 15
    assert data["total_stock_units"] == 15
    # Inventory Value:
    # A1: 3 * 10.00 = 30.00
    # A2: 12 * 20.00 = 240.00
    # A3: 0 * 5.00 = 0.00
    # Total = 30 + 240 = 270.00
    assert float(data["inventory_value"]) == 270.00
    assert isinstance(data["inventory_value"], str)  # Decimal serialized as string representation


@pytest.mark.asyncio
async def test_low_stock_products(
    client: AsyncClient, headers_a: dict, setup_data_a: dict
):
    res = await client.get("/api/v1/analytics/low-stock", headers=headers_a)
    assert res.status_code == 200, res.text
    data = res.json()

    # Stock quantities:
    # A3: 0 (low stock)
    # A1: 3 (low stock)
    # A2: 12 (not low stock)
    # Sorted ascending: A3 (0), A1 (3)
    assert len(data) == 2
    assert data[0]["product_name"] == "Prod A3"
    assert data[0]["stock_quantity"] == 0
    assert data[1]["product_name"] == "Prod A1"
    assert data[1]["stock_quantity"] == 3


@pytest.mark.asyncio
async def test_top_selling_products(
    client: AsyncClient, headers_a: dict, setup_data_a: dict
):
    # Test top selling with default limit (10)
    res = await client.get("/api/v1/analytics/top-selling", headers=headers_a)
    assert res.status_code == 200, res.text
    data = res.json()

    # Completed sales quantity:
    # A2: 1 (SO 1) + 2 (SO 2) = 3 units sold
    # A1: 2 (SO 1) = 2 units sold
    # (SO 3 is pending and does not contribute)
    assert len(data) == 2
    assert data[0]["product_name"] == "Prod A2"
    assert data[0]["units_sold"] == 3
    assert data[1]["product_name"] == "Prod A1"
    assert data[1]["units_sold"] == 2

    # Test top selling with limit of 1
    res_limit = await client.get(
        "/api/v1/analytics/top-selling?limit=1", headers=headers_a
    )
    assert res_limit.status_code == 200
    data_limit = res_limit.json()
    assert len(data_limit) == 1
    assert data_limit[0]["product_name"] == "Prod A2"


@pytest.mark.asyncio
async def test_revenue_summary(
    client: AsyncClient, headers_a: dict, setup_data_a: dict
):
    res = await client.get("/api/v1/analytics/revenue-summary", headers=headers_a)
    assert res.status_code == 200, res.text
    data = res.json()

    # Completed orders only:
    # SO 1: Total = 40.00 (subtotal) + 4.00 (tax) - 0.00 (discount) = 44.00
    # SO 2: Total = 40.00 (subtotal) + 0.00 (tax) - 5.00 (discount) = 35.00
    # Total Completed = 2
    # Total Revenue = 44.00 + 35.00 = 79.00
    # Average Order Value = 79.00 / 2 = 39.50
    assert data["total_orders"] == 2
    assert float(data["total_revenue"]) == 79.00
    assert float(data["average_order_value"]) == 39.50


@pytest.mark.asyncio
async def test_dashboard_aggregation(
    client: AsyncClient, headers_a: dict, setup_data_a: dict
):
    res = await client.get("/api/v1/analytics/dashboard", headers=headers_a)
    assert res.status_code == 200, res.text
    data = res.json()

    assert "inventory_summary" in data
    assert "revenue_summary" in data
    assert "low_stock_products" in data
    assert "top_selling_products" in data

    assert data["inventory_summary"]["total_products"] == 3
    assert float(data["revenue_summary"]["total_revenue"]) == 79.00
    assert len(data["low_stock_products"]) == 2
    assert len(data["top_selling_products"]) == 2


@pytest.mark.asyncio
async def test_tenant_isolation(
    client: AsyncClient,
    headers_a: dict,
    headers_b: dict,
    setup_data_a: dict,
):
    # Tenant B is clean, has no products or orders
    res_b = await client.get("/api/v1/analytics/dashboard", headers=headers_b)
    assert res_b.status_code == 200
    data_b = res_b.json()

    # Ensure Tenant A's products/orders do not bleed into Tenant B
    assert data_b["inventory_summary"]["total_products"] == 0
    assert float(data_b["inventory_summary"]["inventory_value"]) == 0.00
    assert data_b["revenue_summary"]["total_orders"] == 0
    assert float(data_b["revenue_summary"]["total_revenue"]) == 0.00
    assert len(data_b["low_stock_products"]) == 0
    assert len(data_b["top_selling_products"]) == 0


@pytest.mark.asyncio
async def test_empty_tenant_results(
    client: AsyncClient, headers_empty: dict
):
    # Test valuation
    val_res = await client.get("/api/v1/analytics/inventory-valuation", headers=headers_empty)
    assert val_res.status_code == 200
    val_data = val_res.json()
    assert val_data["total_products"] == 0
    assert val_data["total_stock_units"] == 0
    assert float(val_data["inventory_value"]) == 0.00

    # Test revenue summary
    rev_res = await client.get("/api/v1/analytics/revenue-summary", headers=headers_empty)
    assert rev_res.status_code == 200
    rev_data = rev_res.json()
    assert rev_data["total_orders"] == 0
    assert float(rev_data["total_revenue"]) == 0.00
    assert float(rev_data["average_order_value"]) == 0.00

    # Test low stock
    low_res = await client.get("/api/v1/analytics/low-stock", headers=headers_empty)
    assert low_res.status_code == 200
    assert len(low_res.json()) == 0

    # Test top selling
    top_res = await client.get("/api/v1/analytics/top-selling", headers=headers_empty)
    assert top_res.status_code == 200
    assert len(top_res.json()) == 0
