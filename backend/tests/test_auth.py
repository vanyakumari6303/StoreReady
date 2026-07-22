import uuid
import datetime

import pytest
import pytest_asyncio

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.tenant import Tenant
from app.core.security import create_access_token


@pytest_asyncio.fixture
async def setup_tenant(db_session: AsyncSession):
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
async def setup_other_tenant(db_session: AsyncSession):
    unique_id = uuid.uuid4().hex[:6]

    tenant = Tenant(
        name=f"Other Business {unique_id}",
        slug=f"other-business-{unique_id}",
    )

    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)

    return tenant


@pytest.mark.asyncio
async def test_weak_password_validation(
    client: AsyncClient,
    setup_tenant: Tenant,
):
    headers = {"X-Tenant-ID": str(setup_tenant.id)}

    payload = {
        "email": "test@example.com",
        "password": "weak",
        "full_name": "Test User",
    }

    response = await client.post(
        "/api/v1/auth/register",
        json=payload,
        headers=headers,
    )

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_successful_registration(
    client: AsyncClient,
    setup_tenant: Tenant,
):
    headers = {"X-Tenant-ID": str(setup_tenant.id)}

    payload = {
        "email": "test@example.com",
        "password": "StrongPassword123",
        "full_name": "Test User",
    }

    response = await client.post(
        "/api/v1/auth/register",
        json=payload,
        headers=headers,
    )

    assert response.status_code == 200

    data = response.json()

    assert data["email"] == "test@example.com"
    assert "id" in data


@pytest.mark.asyncio
async def test_duplicate_email_same_tenant(
    client: AsyncClient,
    setup_tenant: Tenant,
):
    headers = {"X-Tenant-ID": str(setup_tenant.id)}

    payload = {
        "email": "duplicate@example.com",
        "password": "StrongPassword123",
    }

    first = await client.post(
        "/api/v1/auth/register",
        json=payload,
        headers=headers,
    )

    assert first.status_code == 200

    second = await client.post(
        "/api/v1/auth/register",
        json=payload,
        headers=headers,
    )

    assert second.status_code == 400


@pytest.mark.asyncio
async def test_same_email_different_tenant(
    client: AsyncClient,
    setup_tenant: Tenant,
    setup_other_tenant: Tenant,
):
    payload = {
        "email": "shared@example.com",
        "password": "StrongPassword123",
    }

    res1 = await client.post(
        "/api/v1/auth/register",
        json=payload,
        headers={"X-Tenant-ID": str(setup_tenant.id)},
    )

    assert res1.status_code == 200

    res2 = await client.post(
        "/api/v1/auth/register",
        json=payload,
        headers={"X-Tenant-ID": str(setup_other_tenant.id)},
    )

    assert res2.status_code == 200


@pytest.mark.asyncio
async def test_successful_login(
    client: AsyncClient,
    setup_tenant: Tenant,
):
    headers = {"X-Tenant-ID": str(setup_tenant.id)}

    payload = {
        "email": "login@example.com",
        "password": "StrongPassword123",
    }

    await client.post(
        "/api/v1/auth/register",
        json=payload,
        headers=headers,
    )

    response = await client.post(
        "/api/v1/auth/login",
        json=payload,
        headers=headers,
    )

    assert response.status_code == 200

    data = response.json()

    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"


@pytest.mark.asyncio
async def test_refresh_token_rotation(
    client: AsyncClient,
    setup_tenant: Tenant,
):
    headers = {"X-Tenant-ID": str(setup_tenant.id)}

    payload = {
        "email": "refresh@example.com",
        "password": "StrongPassword123",
    }

    await client.post(
        "/api/v1/auth/register",
        json=payload,
        headers=headers,
    )

    login = await client.post(
        "/api/v1/auth/login",
        json=payload,
        headers=headers,
    )

    assert login.status_code == 200
    login_data = login.json()
    refresh_token = login_data["refresh_token"]

    refresh = await client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": refresh_token},
        headers=headers,
    )

    assert refresh.status_code == 200
    refresh_data = refresh.json()
    assert "access_token" in refresh_data
    assert "refresh_token" in refresh_data
    assert refresh_data["refresh_token"] != refresh_token


@pytest.mark.asyncio
async def test_protected_me_endpoint(
    client: AsyncClient,
    setup_tenant: Tenant,
):
    headers = {"X-Tenant-ID": str(setup_tenant.id)}

    payload = {
        "email": "me@example.com",
        "password": "StrongPassword123",
    }

    register = await client.post(
        "/api/v1/auth/register",
        json=payload,
        headers=headers,
    )

    user_id = register.json()["id"]

    login = await client.post(
        "/api/v1/auth/login",
        json=payload,
        headers=headers,
    )

    token = login.json()["access_token"]

    me_headers = {
        "X-Tenant-ID": str(setup_tenant.id),
        "Authorization": f"Bearer {token}",
    }

    me = await client.get(
        "/api/v1/auth/me",
        headers=me_headers,
    )

    assert me.status_code == 200

    data = me.json()

    assert data["email"] == "me@example.com"
    assert data["id"] == user_id


@pytest.mark.asyncio
async def test_invalid_and_expired_jwt(
    client: AsyncClient,
    setup_tenant: Tenant,
):
    invalid_headers = {
        "X-Tenant-ID": str(setup_tenant.id),
        "Authorization": "Bearer invalid.token.value",
    }

    invalid_response = await client.get(
        "/api/v1/auth/me",
        headers=invalid_headers,
    )

    assert invalid_response.status_code == 401

    expired_token = create_access_token(
        user_id=str(uuid.uuid4()),
        tenant_id=str(setup_tenant.id),
        expires_delta=datetime.timedelta(seconds=-1),
    )

    expired_headers = {
        "X-Tenant-ID": str(setup_tenant.id),
        "Authorization": f"Bearer {expired_token}",
    }

    expired_response = await client.get(
        "/api/v1/auth/me",
        headers=expired_headers,
    )

    assert expired_response.status_code == 401