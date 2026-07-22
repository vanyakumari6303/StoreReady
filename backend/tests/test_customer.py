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
        name=f"Customer Test Tenant {unique_id}",
        slug=f"customer-test-tenant-{unique_id}"
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant

@pytest_asyncio.fixture
async def auth_headers(client: AsyncClient, setup_tenant: Tenant) -> dict:
    unique_id = uuid.uuid4().hex[:6]
    headers = {
        "X-Tenant-ID": str(setup_tenant.id)
    }
    payload = {
        "email": f"owner_{unique_id}@example.com",
        "password": "StrongPassword123",
        "full_name": "Customer Admin"
    }
    await client.post(
        "/api/v1/auth/register",
        json=payload,
        headers=headers
    )
    login_res = await client.post(
        "/api/v1/auth/login",
        json={
            "email": payload["email"],
            "password": payload["password"]
        },
        headers=headers
    )
    token = login_res.json()["access_token"]
    return {
        "X-Tenant-ID": str(setup_tenant.id),
        "Authorization": f"Bearer {token}"
    }

@pytest.mark.asyncio
async def test_create_customer(client: AsyncClient, auth_headers: dict):
    payload = {
        "name": "Jane Doe",
        "email": "jane@example.com",
        "phone": "+1555123456",
        "address": "123 Main St",
        "is_active": True
    }
    res = await client.post(
        "/api/v1/customers/",
        json=payload,
        headers=auth_headers
    )
    assert res.status_code == 201, res.text
    data = res.json()
    assert data["name"] == "Jane Doe"
    assert data["email"] == "jane@example.com"
    assert "id" in data

@pytest.mark.asyncio
async def test_list_customers(client: AsyncClient, auth_headers: dict):
    for i in range(2):
        await client.post(
            "/api/v1/customers/",
            json={
                "name": f"Customer {i}",
                "email": f"cust{i}@example.com"
            },
            headers=auth_headers
        )

    res = await client.get(
        "/api/v1/customers/",
        headers=auth_headers
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert len(data) >= 2
    names = [c["name"] for c in data]
    assert "Customer 0" in names
    assert "Customer 1" in names

@pytest.mark.asyncio
async def test_get_customer(client: AsyncClient, auth_headers: dict):
    create_res = await client.post(
        "/api/v1/customers/",
        json={
            "name": "Get Customer",
            "email": "get@example.com"
        },
        headers=auth_headers
    )
    customer_id = create_res.json()["id"]

    res = await client.get(
        f"/api/v1/customers/{customer_id}",
        headers=auth_headers
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["name"] == "Get Customer"
    assert data["email"] == "get@example.com"

@pytest.mark.asyncio
async def test_update_customer(client: AsyncClient, auth_headers: dict):
    create_res = await client.post(
        "/api/v1/customers/",
        json={
            "name": "Old Customer Name",
            "email": "old@example.com"
        },
        headers=auth_headers
    )
    customer_id = create_res.json()["id"]

    update_payload = {
        "name": "New Customer Name",
        "email": "new@example.com",
        "phone": "+12345678",
        "address": "456 New Rd"
    }
    res = await client.put(
        f"/api/v1/customers/{customer_id}",
        json=update_payload,
        headers=auth_headers
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["name"] == "New Customer Name"
    assert data["email"] == "new@example.com"

@pytest.mark.asyncio
async def test_delete_customer(client: AsyncClient, auth_headers: dict):
    create_res = await client.post(
        "/api/v1/customers/",
        json={
            "name": "To Delete Customer",
            "email": "delete@example.com"
        },
        headers=auth_headers
    )
    customer_id = create_res.json()["id"]

    del_res = await client.delete(
        f"/api/v1/customers/{customer_id}",
        headers=auth_headers
    )
    assert del_res.status_code == 204

    # Verify get now returns 404
    get_res = await client.get(
        f"/api/v1/customers/{customer_id}",
        headers=auth_headers
    )
    assert get_res.status_code == 404
