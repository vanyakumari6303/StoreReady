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
        "full_name": "Inventory Owner",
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
        "full_name": "Inventory Owner B",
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


@pytest_asyncio.fixture
async def product_id(client: AsyncClient, auth_headers: dict) -> str:
    """Create a product with stock_quantity=50 and return its ID."""
    res = await client.post(
        "/api/v1/products/",
        json={"name": "Inventory Test Product", "price": "10.00", "stock_quantity": 50},
        headers=auth_headers,
    )
    return res.json()["id"]


# ---------- Tests ----------


@pytest.mark.asyncio
async def test_stock_increase(
    client: AsyncClient, auth_headers: dict, product_id: str
):
    """IN transaction should increase product stock_quantity."""
    res = await client.post(
        "/api/v1/inventory-transactions/",
        json={
            "product_id": product_id,
            "transaction_type": "in",
            "quantity": 25,
            "notes": "Restocked from warehouse",
        },
        headers=auth_headers,
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["transaction_type"] == "in"
    assert data["quantity"] == 25

    # Verify product stock updated: 50 + 25 = 75
    product_res = await client.get(
        f"/api/v1/products/{product_id}", headers=auth_headers
    )
    assert product_res.json()["stock_quantity"] == 75


@pytest.mark.asyncio
async def test_stock_decrease(
    client: AsyncClient, auth_headers: dict, product_id: str
):
    """OUT transaction should decrease product stock_quantity."""
    res = await client.post(
        "/api/v1/inventory-transactions/",
        json={
            "product_id": product_id,
            "transaction_type": "out",
            "quantity": 10,
            "notes": "Sold to customer",
        },
        headers=auth_headers,
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["transaction_type"] == "out"
    assert data["quantity"] == 10

    # Verify product stock updated: 50 - 10 = 40
    product_res = await client.get(
        f"/api/v1/products/{product_id}", headers=auth_headers
    )
    assert product_res.json()["stock_quantity"] == 40


@pytest.mark.asyncio
async def test_insufficient_stock(
    client: AsyncClient, auth_headers: dict, product_id: str
):
    """OUT with quantity > available stock should return 400."""
    res = await client.post(
        "/api/v1/inventory-transactions/",
        json={
            "product_id": product_id,
            "transaction_type": "out",
            "quantity": 999,
        },
        headers=auth_headers,
    )
    assert res.status_code == 400
    assert "Insufficient stock" in res.json()["detail"]

    # Verify stock is unchanged
    product_res = await client.get(
        f"/api/v1/products/{product_id}", headers=auth_headers
    )
    assert product_res.json()["stock_quantity"] == 50


@pytest.mark.asyncio
async def test_zero_quantity_rejected(
    client: AsyncClient, auth_headers: dict, product_id: str
):
    """Quantity must be > 0 — Pydantic Field(gt=0) should reject 0."""
    res = await client.post(
        "/api/v1/inventory-transactions/",
        json={
            "product_id": product_id,
            "transaction_type": "in",
            "quantity": 0,
        },
        headers=auth_headers,
    )
    assert res.status_code == 422  # Pydantic validation error


@pytest.mark.asyncio
async def test_negative_quantity_rejected(
    client: AsyncClient, auth_headers: dict, product_id: str
):
    """Negative quantity should also be rejected."""
    res = await client.post(
        "/api/v1/inventory-transactions/",
        json={
            "product_id": product_id,
            "transaction_type": "in",
            "quantity": -5,
        },
        headers=auth_headers,
    )
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_invalid_product(client: AsyncClient, auth_headers: dict):
    """Transaction referencing a non-existent product should return 404."""
    fake_product_id = str(uuid.uuid4())
    res = await client.post(
        "/api/v1/inventory-transactions/",
        json={
            "product_id": fake_product_id,
            "transaction_type": "in",
            "quantity": 5,
        },
        headers=auth_headers,
    )
    assert res.status_code == 404


@pytest.mark.asyncio
async def test_tenant_isolation(
    client: AsyncClient,
    auth_headers: dict,
    another_auth_headers: dict,
    product_id: str,
):
    """Tenant B should not be able to create a transaction for Tenant A's product."""
    res = await client.post(
        "/api/v1/inventory-transactions/",
        json={
            "product_id": product_id,
            "transaction_type": "in",
            "quantity": 10,
        },
        headers=another_auth_headers,
    )
    # Product not found in Tenant B's scope → 404
    assert res.status_code == 404


@pytest.mark.asyncio
async def test_tenant_isolation_list(
    client: AsyncClient,
    auth_headers: dict,
    another_auth_headers: dict,
    product_id: str,
):
    """Tenant B should not see Tenant A's transactions in list."""
    # Tenant A creates a transaction
    await client.post(
        "/api/v1/inventory-transactions/",
        json={
            "product_id": product_id,
            "transaction_type": "in",
            "quantity": 1,
        },
        headers=auth_headers,
    )

    # Tenant B lists transactions
    res = await client.get(
        "/api/v1/inventory-transactions/",
        headers=another_auth_headers,
    )
    assert res.status_code == 200
    assert len(res.json()) == 0


@pytest.mark.asyncio
async def test_transaction_listing(
    client: AsyncClient, auth_headers: dict, product_id: str
):
    """List should return all transactions for the tenant."""
    # Create two transactions
    await client.post(
        "/api/v1/inventory-transactions/",
        json={"product_id": product_id, "transaction_type": "in", "quantity": 5},
        headers=auth_headers,
    )
    await client.post(
        "/api/v1/inventory-transactions/",
        json={"product_id": product_id, "transaction_type": "out", "quantity": 2},
        headers=auth_headers,
    )

    res = await client.get(
        "/api/v1/inventory-transactions/", headers=auth_headers
    )
    assert res.status_code == 200
    data = res.json()
    assert len(data) >= 2
    types = [t["transaction_type"] for t in data]
    assert "in" in types
    assert "out" in types


@pytest.mark.asyncio
async def test_get_transaction(
    client: AsyncClient, auth_headers: dict, product_id: str
):
    """Fetch a single transaction by ID."""
    create_res = await client.post(
        "/api/v1/inventory-transactions/",
        json={"product_id": product_id, "transaction_type": "in", "quantity": 7},
        headers=auth_headers,
    )
    txn_id = create_res.json()["id"]

    res = await client.get(
        f"/api/v1/inventory-transactions/{txn_id}", headers=auth_headers
    )
    assert res.status_code == 200
    data = res.json()
    assert data["id"] == txn_id
    assert data["quantity"] == 7


@pytest.mark.asyncio
async def test_get_transaction_not_found(
    client: AsyncClient, auth_headers: dict
):
    """Non-existent transaction ID should return 404."""
    fake_id = str(uuid.uuid4())
    res = await client.get(
        f"/api/v1/inventory-transactions/{fake_id}", headers=auth_headers
    )
    assert res.status_code == 404
