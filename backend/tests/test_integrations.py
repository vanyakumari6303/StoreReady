import pytest
import pytest_asyncio
import uuid
import json
from httpx import AsyncClient
from sqlalchemy import select
from app.models.tenant import Tenant
from app.models.integration_settings import IntegrationSettings
from app.core.encryption import decrypt_data

@pytest_asyncio.fixture
async def setup_tenant(db_session) -> Tenant:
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
async def auth_headers(client: AsyncClient, setup_tenant: Tenant) -> dict:
    unique_id = uuid.uuid4().hex[:6]
    headers = {"X-Tenant-ID": str(setup_tenant.id)}
    payload = {
        "email": f"owner_{unique_id}@example.com",
        "password": "StrongPassword123",
        "full_name": "Integrations Owner",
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

@pytest.mark.asyncio
async def test_list_integrations_empty(client: AsyncClient, auth_headers: dict):
    response = await client.get("/api/v1/integrations", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 7
    for integration in data:
        assert integration["credentials_configured"] is False
        assert integration["masked_credentials"] == {}

@pytest.mark.asyncio
async def test_update_and_get_integration(client: AsyncClient, auth_headers: dict, db_session, setup_tenant: Tenant):
    # Update Twilio credentials
    payload = {
        "credentials": {
            "account_sid": "ACmock123xyz",
            "auth_token": "token123",
            "from_number": "+12345678"
        },
        "webhook_secret": "my_secret",
        "is_active": True
    }
    response = await client.put("/api/v1/integrations/twilio", json=payload, headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["status"] == "success"

    # Verify db record is encrypted
    stmt = select(IntegrationSettings).where(
        IntegrationSettings.tenant_id == setup_tenant.id,
        IntegrationSettings.provider == "twilio"
    )
    res = await db_session.execute(stmt)
    setting = res.scalar_one_or_none()
    assert setting is not None
    assert setting.encrypted_credentials != json.dumps(payload["credentials"])
    
    # Decrypt and check values
    decrypted = decrypt_data(setting.encrypted_credentials)
    creds = json.loads(decrypted)
    assert creds["account_sid"] == "ACmock123xyz"
    assert creds["auth_token"] == "token123"

    # Get integrations list and check masked values
    response = await client.get("/api/v1/integrations", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    tw = next(item for item in data if item["provider"] == "twilio")
    assert tw["credentials_configured"] is True
    assert tw["masked_credentials"]["account_sid"] == "ACm••••xyz"

@pytest.mark.asyncio
async def test_test_connection_mock(client: AsyncClient, auth_headers: dict):
    payload = {
        "credentials": {
            "key_id": "rzp_test_mock",
            "key_secret": "secret"
        }
    }
    response = await client.post("/api/v1/integrations/razorpay/test-connection", json=payload, headers=auth_headers)
    assert response.status_code == 200
    assert "Mock connection test successful" in response.json()["message"]

@pytest.mark.asyncio
async def test_test_connection_invalid(client: AsyncClient, auth_headers: dict):
    # Testing Twilio with non-mock credentials that fail connection
    payload = {
        "credentials": {
            "account_sid": "ACinvalid",
            "auth_token": "tokeninvalid"
        }
    }
    response = await client.post("/api/v1/integrations/twilio/test-connection", json=payload, headers=auth_headers)
    assert response.status_code == 400

@pytest.mark.asyncio
async def test_receive_webhook(client: AsyncClient):
    payload = {"event": "payment.authorized", "payload": {}}
    response = await client.post("/api/v1/integrations/webhooks/razorpay", json=payload)
    assert response.status_code == 200
    assert response.json()["status"] == "received"
