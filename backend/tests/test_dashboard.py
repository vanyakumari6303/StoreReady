import pytest
import pytest_asyncio
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.tenant import Tenant
import uuid


@pytest_asyncio.fixture
async def setup_tenant(db_session: AsyncSession) -> Tenant:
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
async def another_tenant(db_session: AsyncSession) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"Another Business {unique_id}",
        slug=f"another-business-{unique_id}",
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
async def another_auth_headers(
    client: AsyncClient, another_tenant: Tenant
) -> dict:
    unique_id = uuid.uuid4().hex[:6]
    headers = {"X-Tenant-ID": str(another_tenant.id)}
    payload = {
        "email": f"owner_{unique_id}@example.com",
        "password": "StrongPassword123",
        "full_name": "Dashboard Owner B",
    }
    await client.post("/api/v1/auth/register", json=payload, headers=headers)
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
        headers=headers,
    )
    token = login_res.json()["access_token"]
    return {
        "X-Tenant-ID": str(another_tenant.id),
        "Authorization": f"Bearer {token}",
    }


# ---------- Tests ----------


@pytest.mark.asyncio
async def test_empty_tenant_returns_zeros(
    client: AsyncClient, auth_headers: dict
):
    """A brand-new tenant with no resources should get all zeros."""
    res = await client.get(
        "/api/v1/dashboard/summary", headers=auth_headers
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data == {
        "stores": 0,
        "products": 0,
        "suppliers": 0,
        "active_products": 0,
        "low_stock_products": 0,
    }


@pytest.mark.asyncio
async def test_counts_are_correct(
    client: AsyncClient, auth_headers: dict
):
    """Create resources then verify each counter."""

    # Create a store (requires OWNER role — our user is registered as OWNER)
    await client.post(
        "/api/v1/stores/create",
        json={"store_name": "Dashboard Store", "store_slug": f"dash-store-{uuid.uuid4().hex[:6]}"},
        headers=auth_headers,
    )

    # Create a supplier
    await client.post(
        "/api/v1/suppliers/",
        json={"name": "Dashboard Supplier"},
        headers=auth_headers,
    )

    # Create products with varying stock levels
    # Product 1: active, high stock (not low-stock)
    await client.post(
        "/api/v1/products/",
        json={"name": "High Stock Product", "price": "10.00", "stock_quantity": 100},
        headers=auth_headers,
    )
    # Product 2: active, low stock (stock_quantity <= 10)
    await client.post(
        "/api/v1/products/",
        json={"name": "Low Stock Product", "price": "5.00", "stock_quantity": 5},
        headers=auth_headers,
    )
    # Product 3: active, exactly 10 stock (boundary — should count as low)
    await client.post(
        "/api/v1/products/",
        json={"name": "Boundary Product", "price": "7.00", "stock_quantity": 10},
        headers=auth_headers,
    )

    res = await client.get(
        "/api/v1/dashboard/summary", headers=auth_headers
    )
    assert res.status_code == 200, res.text
    data = res.json()

    assert data["stores"] == 1
    assert data["suppliers"] == 1
    assert data["products"] == 3
    assert data["active_products"] == 3
    assert data["low_stock_products"] == 2  # stock 5 and stock 10


@pytest.mark.asyncio
async def test_tenant_isolation(
    client: AsyncClient,
    auth_headers: dict,
    another_auth_headers: dict,
):
    """Resources created by Tenant A must not appear in Tenant B's dashboard."""

    # Tenant A creates resources
    await client.post(
        "/api/v1/suppliers/",
        json={"name": "Tenant A Supplier"},
        headers=auth_headers,
    )
    await client.post(
        "/api/v1/products/",
        json={"name": "Tenant A Product", "price": "1.00", "stock_quantity": 1},
        headers=auth_headers,
    )

    # Tenant B dashboard should show zeros
    res = await client.get(
        "/api/v1/dashboard/summary", headers=another_auth_headers
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["stores"] == 0
    assert data["products"] == 0
    assert data["suppliers"] == 0
    assert data["active_products"] == 0
    assert data["low_stock_products"] == 0


@pytest.mark.asyncio
async def test_invalid_tenant_header(client: AsyncClient, auth_headers: dict):
    """Malformed X-Tenant-ID should be rejected."""
    headers = auth_headers.copy()
    headers["X-Tenant-ID"] = "not-a-uuid"
    res = await client.get(
        "/api/v1/dashboard/summary", headers=headers
    )
    assert res.status_code == 400  # TenantNotFoundException → 400


@pytest.mark.asyncio
async def test_missing_auth_token(client: AsyncClient, setup_tenant: Tenant):
    """Request without Authorization header should fail."""
    headers = {"X-Tenant-ID": str(setup_tenant.id)}
    res = await client.get(
        "/api/v1/dashboard/summary", headers=headers
    )
    assert res.status_code == 401
