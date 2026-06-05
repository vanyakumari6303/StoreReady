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


@pytest.mark.asyncio
async def test_successful_store_creation(
    client: AsyncClient,
    setup_tenant: Tenant
):
    headers = {
        "X-Tenant-ID": str(setup_tenant.id)
    }

    payload = {
        "email": "owner@example.com",
        "password": "StrongPassword123",
        "full_name": "Store Owner"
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

    store_headers = {
        "X-Tenant-ID": str(setup_tenant.id),
        "Authorization": f"Bearer {token}"
    }

    store_payload = {
        "store_name": "My Store",
        "store_slug": "my-store"
    }

    res = await client.post(
        "/api/v1/stores/create",
        json=store_payload,
        headers=store_headers
    )

    assert res.status_code == 200

    data = res.json()

    assert data["store_slug"] == "my-store"
    assert "store_id" in data


@pytest.mark.asyncio
async def test_duplicate_store_slug(
    client: AsyncClient,
    setup_tenant: Tenant
):
    headers = {
        "X-Tenant-ID": str(setup_tenant.id)
    }

    payload = {
        "email": "owner2@example.com",
        "password": "StrongPassword123",
        "full_name": "Store Owner 2"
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

    store_headers = {
        "X-Tenant-ID": str(setup_tenant.id),
        "Authorization": f"Bearer {token}"
    }

    store_payload = {
        "store_name": "Duplicate Store",
        "store_slug": "dup-store"
    }

    res1 = await client.post(
        "/api/v1/stores/create",
        json=store_payload,
        headers=store_headers
    )

    assert res1.status_code == 200

    res2 = await client.post(
        "/api/v1/stores/create",
        json=store_payload,
        headers=store_headers
    )

    assert res2.status_code == 400