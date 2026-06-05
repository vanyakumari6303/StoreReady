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
        name=f"Test Business Store {unique_id}",
        slug=f"test-business-store-slug-{unique_id}"
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant

@pytest_asyncio.fixture
async def another_tenant(db_session: AsyncSession) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"Another Business Store {unique_id}",
        slug=f"another-business-store-slug-{unique_id}"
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
        "full_name": "Supplier Owner"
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

@pytest_asyncio.fixture
async def another_auth_headers(client: AsyncClient, another_tenant: Tenant) -> dict:
    unique_id = uuid.uuid4().hex[:6]
    headers = {
        "X-Tenant-ID": str(another_tenant.id)
    }
    payload = {
        "email": f"owner_{unique_id}@example.com",
        "password": "StrongPassword123",
        "full_name": "Supplier Owner B"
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
        "X-Tenant-ID": str(another_tenant.id),
        "Authorization": f"Bearer {token}"
    }

@pytest.mark.asyncio
async def test_create_supplier(client: AsyncClient, auth_headers: dict):
    supplier_payload = {
        "name": "ACME Corp",
        "category": "Electronics",
        "contact_email": "contact@acme.com",
        "phone": "+123456789"
    }
    res = await client.post(
        "/api/v1/suppliers/",
        json=supplier_payload,
        headers=auth_headers
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["name"] == "ACME Corp"
    assert data["category"] == "Electronics"
    assert data["contact_email"] == "contact@acme.com"
    assert data["phone"] == "+123456789"
    assert "id" in data
    assert "tenant_id" in data

@pytest.mark.asyncio
async def test_list_suppliers(client: AsyncClient, auth_headers: dict):
    # Create two suppliers for the current tenant
    for i in range(2):
        await client.post(
            "/api/v1/suppliers/",
            json={
                "name": f"Supplier {i}",
                "category": "General"
            },
            headers=auth_headers
        )

    res = await client.get(
        "/api/v1/suppliers/",
        headers=auth_headers
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert len(data) >= 2
    names = [s["name"] for s in data]
    assert "Supplier 0" in names
    assert "Supplier 1" in names

@pytest.mark.asyncio
async def test_get_supplier(client: AsyncClient, auth_headers: dict):
    create_res = await client.post(
        "/api/v1/suppliers/",
        json={
            "name": "Target Supplier",
            "category": "Services"
        },
        headers=auth_headers
    )
    supplier_id = create_res.json()["id"]

    res = await client.get(
        f"/api/v1/suppliers/{supplier_id}",
        headers=auth_headers
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["name"] == "Target Supplier"
    assert data["category"] == "Services"

@pytest.mark.asyncio
async def test_get_supplier_not_found(client: AsyncClient, auth_headers: dict):
    fake_id = uuid.uuid4()
    res = await client.get(
        f"/api/v1/suppliers/{fake_id}",
        headers=auth_headers
    )
    assert res.status_code == 404

@pytest.mark.asyncio
async def test_tenant_isolation_get(
    client: AsyncClient,
    auth_headers: dict,
    another_auth_headers: dict
):
    # Tenant A creates a supplier
    create_res = await client.post(
        "/api/v1/suppliers/",
        json={
            "name": "Tenant A Supplier",
            "category": "Logistics"
        },
        headers=auth_headers
    )
    supplier_id = create_res.json()["id"]

    # Tenant B tries to access Tenant A's supplier
    res = await client.get(
        f"/api/v1/suppliers/{supplier_id}",
        headers=another_auth_headers
    )
    # Must return 404 Not Found to prevent leaking existence
    assert res.status_code == 404

@pytest.mark.asyncio
async def test_tenant_isolation_update(
    client: AsyncClient,
    auth_headers: dict,
    another_auth_headers: dict
):
    create_res = await client.post(
        "/api/v1/suppliers/",
        json={
            "name": "Original Name",
            "category": "Logistics"
        },
        headers=auth_headers
    )
    supplier_id = create_res.json()["id"]

    # Tenant B tries to update Tenant A's supplier
    res = await client.put(
        f"/api/v1/suppliers/{supplier_id}",
        json={"name": "Hacked Name"},
        headers=another_auth_headers
    )
    assert res.status_code == 404

@pytest.mark.asyncio
async def test_tenant_isolation_delete(
    client: AsyncClient,
    auth_headers: dict,
    another_auth_headers: dict
):
    create_res = await client.post(
        "/api/v1/suppliers/",
        json={
            "name": "Delete Me",
            "category": "Logistics"
        },
        headers=auth_headers
    )
    supplier_id = create_res.json()["id"]

    # Tenant B tries to delete Tenant A's supplier
    res = await client.delete(
        f"/api/v1/suppliers/{supplier_id}",
        headers=another_auth_headers
    )
    assert res.status_code == 404

@pytest.mark.asyncio
async def test_invalid_tenant_header(client: AsyncClient, auth_headers: dict):
    headers = auth_headers.copy()
    headers["X-Tenant-ID"] = "invalid-uuid-format"
    res = await client.get(
        "/api/v1/suppliers/",
        headers=headers
    )
    assert res.status_code == 400  # TenantNotFoundException is mapped to 400

@pytest.mark.asyncio
async def test_update_supplier(client: AsyncClient, auth_headers: dict):
    create_res = await client.post(
        "/api/v1/suppliers/",
        json={
            "name": "Old Supplier Name",
            "category": "Old Category"
        },
        headers=auth_headers
    )
    supplier_id = create_res.json()["id"]

    update_payload = {
        "name": "New Supplier Name",
        "category": "New Category"
    }
    res = await client.put(
        f"/api/v1/suppliers/{supplier_id}",
        json=update_payload,
        headers=auth_headers
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["name"] == "New Supplier Name"
    assert data["category"] == "New Category"

@pytest.mark.asyncio
async def test_delete_supplier(client: AsyncClient, auth_headers: dict):
    create_res = await client.post(
        "/api/v1/suppliers/",
        json={
            "name": "Supplier to Delete"
        },
        headers=auth_headers
    )
    supplier_id = create_res.json()["id"]

    del_res = await client.delete(
        f"/api/v1/suppliers/{supplier_id}",
        headers=auth_headers
    )
    assert del_res.status_code == 204

    # Verify get returns 404 now
    get_res = await client.get(
        f"/api/v1/suppliers/{supplier_id}",
        headers=auth_headers
    )
    assert get_res.status_code == 404
