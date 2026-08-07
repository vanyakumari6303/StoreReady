import pytest
import uuid
from unittest.mock import patch
from httpx import AsyncClient
from app.utils.phone import normalize_phone
from app.models.tenant import Tenant
from app.models.user import User
from app.models.user_identity_provider import UserIdentityProvider
from app.models.enums import IdentityProvider
from sqlalchemy import select

def test_normalize_phone_valid():
    assert normalize_phone("9876543210") == "+919876543210"
    assert normalize_phone("09876543210") == "+919876543210"
    assert normalize_phone("+919876543210") == "+919876543210"
    assert normalize_phone("+14155552671") == "+14155552671"

def test_normalize_phone_invalid():
    with pytest.raises(ValueError):
        normalize_phone("invalid_phone")
    with pytest.raises(ValueError):
        normalize_phone("123")

async def _register_test_owner(db_session, phone: str = "+919876543210") -> User:
    res = await db_session.execute(select(Tenant))
    tenant = res.scalars().first()
    if not tenant:
        tenant = Tenant(name="Test Tenant", slug="test-tenant", is_active=True)
        db_session.add(tenant)
        await db_session.commit()
        await db_session.refresh(tenant)

    user = User(
        tenant_id=tenant.id,
        email=f"phone_{phone.replace('+', '')}@phone.storeready.internal",
        phone=phone,
        full_name="Test Owner",
        hashed_password="hashed_password",
        role="owner",
        is_active=True
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user

@pytest.mark.asyncio
async def test_send_otp_success(client: AsyncClient, db_session):
    await _register_test_owner(db_session, "+919876543210")
    with patch("app.services.sms_service.TwilioSmsProvider.send_verification") as mock_send:
        mock_send.return_value = None
        response = await client.post(
            "/api/v1/auth/send-otp",
            json={"phone": "+919876543210"}
        )
        assert response.status_code == 200
        assert response.json()["success"] is True

@pytest.mark.asyncio
async def test_verify_otp_success_and_jwt_issuance(client: AsyncClient, db_session):
    await _register_test_owner(db_session, "+919876543210")
    with patch("app.services.sms_service.TwilioSmsProvider.verify_code") as mock_verify:
        mock_verify.return_value = True
        response = await client.post(
            "/api/v1/auth/verify-otp",
            json={"phone": "+919876543210", "otp": "123456"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "refresh_token" in data
        assert data["token_type"] == "bearer"
        assert data["user"]["phone"] == "+919876543210"

@pytest.mark.asyncio
async def test_customer_send_and_verify_otp_success(client: AsyncClient, db_session):
    res = await db_session.execute(select(Tenant))
    tenant = res.scalars().first()
    if not tenant:
        tenant = Tenant(name="Test Customer Store", slug="test-customer-store", is_active=True)
        db_session.add(tenant)
        await db_session.commit()
        await db_session.refresh(tenant)

    headers = {"X-Tenant-ID": str(tenant.id)}
    with patch("app.services.sms_service.TwilioSmsProvider.send_verification") as mock_send, \
         patch("app.services.sms_service.TwilioSmsProvider.verify_code") as mock_verify:
        mock_send.return_value = None
        mock_verify.return_value = True

        send_res = await client.post(
            "/api/v1/storefront/auth/send-otp",
            json={"phone": "+919876543210"},
            headers=headers
        )
        assert send_res.status_code == 200
        assert send_res.json()["success"] is True

        verify_res = await client.post(
            "/api/v1/storefront/auth/verify-otp",
            json={"phone": "+919876543210", "otp": "123456"},
            headers=headers
        )
        assert verify_res.status_code == 200
        data = verify_res.json()
        assert "access_token" in data
        assert data["user"]["phone"] == "+919876543210"
        assert data["user"]["role"] == "customer"

@pytest.mark.asyncio
async def test_verify_otp_wrong_otp(client: AsyncClient, db_session):
    await _register_test_owner(db_session, "+919876543210")
    with patch("app.services.sms_service.TwilioSmsProvider.verify_code") as mock_verify:
        mock_verify.return_value = False
        response = await client.post(
            "/api/v1/auth/verify-otp",
            json={"phone": "+919876543210", "otp": "000000"}
        )
        assert response.status_code == 400
        assert "Invalid or expired" in response.json()["detail"]

@pytest.mark.asyncio
async def test_verify_otp_expired_otp(client: AsyncClient, db_session):
    await _register_test_owner(db_session, "+919876543210")
    with patch("app.services.sms_service.TwilioSmsProvider.verify_code") as mock_verify:
        # Simulate Twilio Verify raising exception for expired token
        mock_verify.side_effect = Exception("Verification code expired")
        response = await client.post(
            "/api/v1/auth/verify-otp",
            json={"phone": "+919876543210", "otp": "123456"}
        )
        assert response.status_code == 400
        assert "Invalid or expired" in response.json()["detail"]

@pytest.mark.asyncio
async def test_verify_otp_cross_tenant_isolation(client: AsyncClient, db_session):
    # Create two tenants
    tenant_a = Tenant(name="Tenant A", slug="tenant-a", is_active=True)
    tenant_b = Tenant(name="Tenant B", slug="tenant-b", is_active=True)
    db_session.add_all([tenant_a, tenant_b])
    await db_session.commit()
    await db_session.refresh(tenant_a)
    await db_session.refresh(tenant_b)

    # Register phone user in Tenant A
    user_a = User(
        tenant_id=tenant_a.id,
        email="a@phone.storeready.internal",
        phone="+919999999999",
        full_name="User A",
        hashed_password="hashed_password",
        role="owner"
    )
    db_session.add(user_a)
    await db_session.commit()

    # Try to verify OTP in Tenant B using the same phone number
    with patch("app.services.sms_service.TwilioSmsProvider.verify_code") as mock_verify:
        mock_verify.return_value = True
        
        # When attempting sign in at Tenant B, it should return 404
        # because the user is not registered under Tenant B and merchant auto-signup is disabled.
        response = await client.post(
            "/api/v1/auth/verify-otp",
            json={"phone": "+919999999999", "otp": "123456"},
            headers={"X-Tenant-ID": str(tenant_b.id)}
        )
        assert response.status_code == 404
        assert "Please create an account" in response.json()["detail"]

@pytest.mark.asyncio
async def test_rate_limiting_sends(client: AsyncClient, db_session):
    await _register_test_owner(db_session, "+919876543210")
    with patch("app.services.otp_rate_limiter.check_send_otp_rate_limit") as mock_limit:
        from fastapi import HTTPException
        mock_limit.side_effect = HTTPException(status_code=429, detail="Rate limit exceeded.")
        response = await client.post(
            "/api/v1/auth/send-otp",
            json={"phone": "+919876543210"}
        )
        assert response.status_code == 429
        assert "Rate limit exceeded" in response.json()["detail"]

@pytest.mark.asyncio
async def test_provider_linking(client: AsyncClient, db_session):
    tenant = Tenant(name="Linking Test", slug="linking-test", is_active=True)
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)

    # Pre-register a local user with email
    email = "link@example.com"
    local_user = User(
        tenant_id=tenant.id,
        email=email,
        full_name="Link User",
        hashed_password="hashed_password",
        role="owner"
    )
    db_session.add(local_user)
    await db_session.commit()

    # Perform Google login using mock verify_oauth2_token returning matching email
    with patch("google.oauth2.id_token.verify_oauth2_token") as mock_google:
        mock_google.return_value = {
            "iss": "https://accounts.google.com",
            "email_verified": True,
            "email": email,
            "name": "Link User",
            "picture": "http://avatar",
            "sub": "google-sub-link-123"
        }
        
        response = await client.post(
            "/api/v1/auth/google/login",
            json={"credential": "mock_credential"},
            headers={"X-Tenant-ID": str(tenant.id)}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["user"]["id"] == str(local_user.id)
        
        # Verify identity provider record is linked
        link_res = await db_session.execute(
            select(UserIdentityProvider).where(
                UserIdentityProvider.user_id == local_user.id,
                UserIdentityProvider.provider == IdentityProvider.GOOGLE
            )
        )
        link = link_res.scalar_one_or_none()
        assert link is not None
        assert link.provider_user_id == "google-sub-link-123"
