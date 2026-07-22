import uuid
import pytest
import pytest_asyncio
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio


# --- Helper ---

def make_onboarding_payload(**overrides):
    """Build a valid onboarding payload, with optional field overrides."""
    base = {
        "business_name": f"Test Business {uuid.uuid4().hex[:6]}",
        "category": "food",
        "owner_name": "Test Owner",
        "owner_email": f"owner_{uuid.uuid4().hex[:6]}@test.com",
        "owner_password": "StrongPass1!",
    }
    base.update(overrides)
    return base


# --- Success Cases ---

async def test_successful_onboarding(client: AsyncClient):
    """Full onboarding flow: create tenant + owner, get JWT."""
    payload = make_onboarding_payload()

    res = await client.post("/api/v1/onboarding/create-tenant", json=payload)
    assert res.status_code == 200, f"Unexpected status: {res.status_code}, body: {res.text}"

    data = res.json()
    assert "tenant_id" in data
    assert "tenant_slug" in data
    assert "owner_user_id" in data
    assert "access_token" in data
    assert data["token_type"] == "bearer"

    # Slug should be derived from business name
    assert "-" in data["tenant_slug"] or data["tenant_slug"].isalpha()


async def test_returned_token_works(client: AsyncClient):
    """After onboarding, the returned JWT should authenticate against /auth/me."""
    payload = make_onboarding_payload()

    res = await client.post("/api/v1/onboarding/create-tenant", json=payload)
    assert res.status_code == 200
    data = res.json()

    # Use returned token + tenant_id to call /auth/me
    me_res = await client.get(
        "/api/v1/auth/me",
        headers={
            "Authorization": f"Bearer {data['access_token']}",
            "X-Tenant-ID": str(data["tenant_id"]),
        }
    )
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["email"] == payload["owner_email"]
    assert me_data["role"] == "owner"
    assert me_data["is_active"] is True


async def test_dashboard_accessible_after_onboarding(client: AsyncClient):
    """After onboarding, the dashboard endpoint should be accessible."""
    payload = make_onboarding_payload()

    res = await client.post("/api/v1/onboarding/create-tenant", json=payload)
    assert res.status_code == 200
    data = res.json()

    headers = {
        "Authorization": f"Bearer {data['access_token']}",
        "X-Tenant-ID": str(data["tenant_id"]),
    }

    dash_res = await client.get("/api/v1/dashboard/", headers=headers)
    assert dash_res.status_code == 200


async def test_slug_auto_generated(client: AsyncClient):
    """Slug should be auto-generated from business name."""
    payload = make_onboarding_payload(business_name="My Awesome Bakery!")

    res = await client.post("/api/v1/onboarding/create-tenant", json=payload)
    assert res.status_code == 200
    assert res.json()["tenant_slug"] == "my-awesome-bakery"


async def test_slug_deduplication(client: AsyncClient):
    """When two tenants have the same business name, slugs are deduplicated."""
    name = f"Duplicate Biz {uuid.uuid4().hex[:4]}"

    # First onboarding
    payload1 = make_onboarding_payload(
        business_name=name,
        owner_email=f"first_{uuid.uuid4().hex[:6]}@test.com"
    )
    res1 = await client.post("/api/v1/onboarding/create-tenant", json=payload1)
    assert res1.status_code == 200
    slug1 = res1.json()["tenant_slug"]

    # Second onboarding with same business name but different email
    payload2 = make_onboarding_payload(
        business_name=name,
        owner_email=f"second_{uuid.uuid4().hex[:6]}@test.com"
    )
    res2 = await client.post("/api/v1/onboarding/create-tenant", json=payload2)
    assert res2.status_code == 200
    slug2 = res2.json()["tenant_slug"]

    # Slugs should be different
    assert slug1 != slug2
    assert slug2 == f"{slug1}-1"


async def test_all_categories_accepted(client: AsyncClient):
    """All valid TenantCategory values should be accepted."""
    valid_categories = ["fashion", "electronics", "food", "beauty", "home", "sports", "other"]

    for cat in valid_categories:
        payload = make_onboarding_payload(category=cat)
        res = await client.post("/api/v1/onboarding/create-tenant", json=payload)
        assert res.status_code == 200, f"Category '{cat}' rejected: {res.text}"


# --- Conflict / Duplicate Cases ---

async def test_duplicate_owner_email(client: AsyncClient):
    """Same owner email across different tenants should be rejected (global uniqueness)."""
    shared_email = f"shared_{uuid.uuid4().hex[:6]}@test.com"

    payload1 = make_onboarding_payload(owner_email=shared_email)
    res1 = await client.post("/api/v1/onboarding/create-tenant", json=payload1)
    assert res1.status_code == 200

    payload2 = make_onboarding_payload(owner_email=shared_email)
    res2 = await client.post("/api/v1/onboarding/create-tenant", json=payload2)
    assert res2.status_code == 409
    assert "email" in res2.json()["error"]["message"].lower()


# --- Validation Error Cases ---

async def test_missing_business_name(client: AsyncClient):
    """Missing business_name should return 422."""
    payload = make_onboarding_payload()
    del payload["business_name"]

    res = await client.post("/api/v1/onboarding/create-tenant", json=payload)
    assert res.status_code == 422


async def test_missing_owner_email(client: AsyncClient):
    """Missing owner_email should return 422."""
    payload = make_onboarding_payload()
    del payload["owner_email"]

    res = await client.post("/api/v1/onboarding/create-tenant", json=payload)
    assert res.status_code == 422


async def test_missing_owner_password(client: AsyncClient):
    """Missing owner_password should return 422."""
    payload = make_onboarding_payload()
    del payload["owner_password"]

    res = await client.post("/api/v1/onboarding/create-tenant", json=payload)
    assert res.status_code == 422


async def test_weak_password_no_uppercase(client: AsyncClient):
    """Password without uppercase letter should fail validation."""
    payload = make_onboarding_payload(owner_password="lowercase1!")

    res = await client.post("/api/v1/onboarding/create-tenant", json=payload)
    assert res.status_code == 422


async def test_weak_password_no_digit(client: AsyncClient):
    """Password without a digit should fail validation."""
    payload = make_onboarding_payload(owner_password="NoDigitHere!")

    res = await client.post("/api/v1/onboarding/create-tenant", json=payload)
    assert res.status_code == 422


async def test_weak_password_too_short(client: AsyncClient):
    """Password under 8 chars should fail validation."""
    payload = make_onboarding_payload(owner_password="Ab1!")

    res = await client.post("/api/v1/onboarding/create-tenant", json=payload)
    assert res.status_code == 422


async def test_invalid_category(client: AsyncClient):
    """Invalid category value should return 422."""
    payload = make_onboarding_payload(category="invalid_cat")

    res = await client.post("/api/v1/onboarding/create-tenant", json=payload)
    assert res.status_code == 422


async def test_invalid_email_format(client: AsyncClient):
    """Malformed email should return 422."""
    payload = make_onboarding_payload(owner_email="not-an-email")

    res = await client.post("/api/v1/onboarding/create-tenant", json=payload)
    assert res.status_code == 422


async def test_business_name_too_short(client: AsyncClient):
    """Business name under 2 characters should return 422."""
    payload = make_onboarding_payload(business_name="A")

    res = await client.post("/api/v1/onboarding/create-tenant", json=payload)
    assert res.status_code == 422


async def test_empty_payload(client: AsyncClient):
    """Empty JSON body should return 422."""
    res = await client.post("/api/v1/onboarding/create-tenant", json={})
    assert res.status_code == 422


async def test_no_body(client: AsyncClient):
    """Request with no body should return 422."""
    res = await client.post("/api/v1/onboarding/create-tenant")
    assert res.status_code == 422


# --- No Auth Required ---

async def test_no_tenant_header_required(client: AsyncClient):
    """Onboarding should NOT require X-Tenant-ID header."""
    payload = make_onboarding_payload()

    # Explicitly do NOT send X-Tenant-ID
    res = await client.post("/api/v1/onboarding/create-tenant", json=payload)
    assert res.status_code == 200


async def test_no_auth_token_required(client: AsyncClient):
    """Onboarding should NOT require Authorization header."""
    payload = make_onboarding_payload()

    # Explicitly do NOT send Authorization
    res = await client.post("/api/v1/onboarding/create-tenant", json=payload)
    assert res.status_code == 200
