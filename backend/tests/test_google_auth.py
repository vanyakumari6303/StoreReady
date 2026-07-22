import uuid
import datetime
import pytest
import pytest_asyncio
from unittest.mock import patch, MagicMock
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.tenant import Tenant
from app.models.user import User
from app.models.user_identity_provider import UserIdentityProvider
from app.models.enums import IdentityProvider, UserRole
from app.core.security import get_password_hash, verify_password


@pytest_asyncio.fixture
async def setup_google_tenant(db_session: AsyncSession):
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"Google Test Store {unique_id}",
        slug=f"google-test-store-{unique_id}",
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant


@pytest_asyncio.fixture
async def setup_google_user(db_session: AsyncSession, setup_google_tenant: Tenant):
    user = User(
        tenant_id=setup_google_tenant.id,
        email="existing@example.com",
        full_name="Existing Local User",
        hashed_password=get_password_hash("Password123"),
        role=UserRole.OWNER,
        auth_provider="LOCAL",
        email_verified=False,
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest.mark.asyncio
@patch("google.oauth2.id_token.verify_oauth2_token")
async def test_valid_google_login_new_user_with_tenant(
    mock_verify,
    client: AsyncClient,
    setup_google_tenant: Tenant,
):
    # Mock Google verification response
    mock_verify.return_value = {
        "iss": "https://accounts.google.com",
        "email": "newuser@example.com",
        "email_verified": True,
        "name": "New Google User",
        "picture": "http://example.com/pic.jpg",
        "sub": "google-sub-123456",
    }

    headers = {"X-Tenant-ID": str(setup_google_tenant.id)}
    payload = {"credential": "mocked-valid-token"}

    response = await client.post(
        "/api/v1/auth/google/login",
        json=payload,
        headers=headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["user"]["email"] == "newuser@example.com"
    assert data["user"]["auth_provider"] == "GOOGLE"
    assert data["user"]["email_verified"] is True
    assert data["user"]["tenant_id"] == str(setup_google_tenant.id)


@pytest.mark.asyncio
@patch("google.oauth2.id_token.verify_oauth2_token")
async def test_invalid_audience(
    mock_verify,
    client: AsyncClient,
    setup_google_tenant: Tenant,
):
    # Mock validation raising ValueError for audience mismatch
    mock_verify.side_effect = ValueError("Audience mismatch")

    headers = {"X-Tenant-ID": str(setup_google_tenant.id)}
    payload = {"credential": "mocked-invalid-token"}

    response = await client.post(
        "/api/v1/auth/google/login",
        json=payload,
        headers=headers,
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Invalid Google token"


@pytest.mark.asyncio
@patch("google.oauth2.id_token.verify_oauth2_token")
async def test_expired_token(
    mock_verify,
    client: AsyncClient,
    setup_google_tenant: Tenant,
):
    # Mock validation raising Exception for token expiration
    mock_verify.side_effect = Exception("Token expired")

    headers = {"X-Tenant-ID": str(setup_google_tenant.id)}
    payload = {"credential": "mocked-expired-token"}

    response = await client.post(
        "/api/v1/auth/google/login",
        json=payload,
        headers=headers,
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Invalid Google token"


@pytest.mark.asyncio
@patch("google.oauth2.id_token.verify_oauth2_token")
async def test_account_linking_preserves_local_provider(
    mock_verify,
    client: AsyncClient,
    setup_google_tenant: Tenant,
    setup_google_user: User,
    db_session: AsyncSession,
):
    # Setup mock validation with same email as local user
    mock_verify.return_value = {
        "iss": "https://accounts.google.com",
        "email": setup_google_user.email,
        "email_verified": True,
        "name": "Linked Google User",
        "picture": "http://example.com/pic.jpg",
        "sub": "google-sub-7891011",
    }

    headers = {"X-Tenant-ID": str(setup_google_tenant.id)}
    payload = {"credential": "mocked-linking-token"}

    response = await client.post(
        "/api/v1/auth/google/login",
        json=payload,
        headers=headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["user"]["email"] == setup_google_user.email
    # auth_provider MUST remain "LOCAL" when linking existing LOCAL accounts
    assert data["user"]["auth_provider"] == "LOCAL"
    assert data["user"]["email_verified"] is True

    # Verify a UserIdentityProvider record was created
    result = await db_session.execute(
        select(UserIdentityProvider).where(
            UserIdentityProvider.user_id == setup_google_user.id
        )
    )
    provider_record = result.scalar_one_or_none()
    assert provider_record is not None
    assert provider_record.provider == IdentityProvider.GOOGLE
    assert provider_record.provider_user_id == "google-sub-7891011"
    assert provider_record.provider_email == setup_google_user.email


@pytest.mark.asyncio
@patch("google.oauth2.id_token.verify_oauth2_token")
async def test_duplicate_email_multi_tenant_isolation(
    mock_verify,
    client: AsyncClient,
    setup_google_tenant: Tenant,
    setup_google_user: User,
    db_session: AsyncSession,
):
    # Set up another tenant
    other_tenant = Tenant(
        name="Other Store Isolated",
        slug="other-store-isolated",
    )
    db_session.add(other_tenant)
    await db_session.commit()
    await db_session.refresh(other_tenant)

    # Google login under the OTHER tenant context with the SAME email address
    mock_verify.return_value = {
        "iss": "https://accounts.google.com",
        "email": setup_google_user.email,
        "email_verified": True,
        "name": "Google User Other Tenant",
        "picture": "http://example.com/pic2.jpg",
        "sub": "google-sub-unique-sub",
    }

    headers = {"X-Tenant-ID": str(other_tenant.id)}
    payload = {"credential": "mocked-other-tenant-token"}

    response = await client.post(
        "/api/v1/auth/google/login",
        json=payload,
        headers=headers,
    )

    assert response.status_code == 200
    data = response.json()
    # A new user should have been created in the other tenant
    assert data["user"]["email"] == setup_google_user.email
    assert data["user"]["tenant_id"] == str(other_tenant.id)
    assert data["user"]["auth_provider"] == "GOOGLE"

    # Verify that the original LOCAL user in the first tenant remains unaffected
    await db_session.refresh(setup_google_user)
    assert setup_google_user.tenant_id == setup_google_tenant.id


@pytest.mark.asyncio
@patch("google.oauth2.id_token.verify_oauth2_token")
async def test_no_tenant_header_creates_new_tenant(
    mock_verify,
    client: AsyncClient,
    db_session: AsyncSession,
):
    mock_verify.return_value = {
        "iss": "https://accounts.google.com",
        "email": "firsttime@example.com",
        "email_verified": True,
        "name": "First Time Google Onboarder",
        "picture": "http://example.com/pic.jpg",
        "sub": "google-sub-firsttime",
    }

    payload = {"credential": "mocked-no-tenant-token"}

    # No X-Tenant-ID header provided
    response = await client.post(
        "/api/v1/auth/google/login",
        json=payload,
    )

    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["user"]["email"] == "firsttime@example.com"
    assert data["user"]["auth_provider"] == "GOOGLE"
    
    # Verify a new Tenant was created
    new_tenant_id = data["user"]["tenant_id"]
    result = await db_session.execute(
        select(Tenant).where(Tenant.id == uuid.UUID(new_tenant_id))
    )
    new_tenant = result.scalar_one_or_none()
    assert new_tenant is not None
    assert new_tenant.slug.startswith("first-time-google-onboarder")


@pytest.mark.asyncio
@patch("google.oauth2.id_token.verify_oauth2_token")
async def test_password_login_remains_active_after_linking(
    mock_verify,
    client: AsyncClient,
    setup_google_tenant: Tenant,
    setup_google_user: User,
    db_session: AsyncSession,
):
    # 1. Link the account
    mock_verify.return_value = {
        "iss": "https://accounts.google.com",
        "email": setup_google_user.email,
        "email_verified": True,
        "name": "Linked Google User",
        "picture": "http://example.com/pic.jpg",
        "sub": "google-sub-linkpwd",
    }

    headers = {"X-Tenant-ID": str(setup_google_tenant.id)}
    payload = {"credential": "mocked-linking-pwd-token"}

    response = await client.post(
        "/api/v1/auth/google/login",
        json=payload,
        headers=headers,
    )
    assert response.status_code == 200

    # 2. Test that password login still works exactly as before
    login_payload = {
        "email": setup_google_user.email,
        "password": "Password123",
    }
    login_response = await client.post(
        "/api/v1/auth/login",
        json=login_payload,
        headers=headers,
    )
    assert login_response.status_code == 200
    login_data = login_response.json()
    assert "access_token" in login_data
