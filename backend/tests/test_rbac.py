import uuid
import pytest
import pytest_asyncio
from httpx import AsyncClient
from datetime import datetime, timezone
from sqlalchemy import insert

from app.models.tenant import Tenant
from app.models.customer import Customer
from app.models.user import User
from app.models.enums import UserRole

@pytest_asyncio.fixture
async def setup_tenant(db_session):
    unique_id = uuid.uuid4().hex[:6]
    tenant_id = uuid.uuid4()
    tenant = Tenant(
        id=tenant_id,
        name=f"Test Tenant {unique_id}",
        slug=f"test-tenant-{unique_id}",
        is_active=True,
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant

@pytest_asyncio.fixture
async def role_tokens(client: AsyncClient, setup_tenant: Tenant, db_session):
    tenant_id = setup_tenant.id
    tokens = {}
    
    # 1. OWNER
    res = await client.post("/api/v1/auth/register", json={
        "full_name": "Owner", "email": "owner@test.com", "password": "StrongPassword123!"
    }, headers={"X-Tenant-ID": str(tenant_id)})
    res = await client.post("/api/v1/auth/login", json={
        "email": "owner@test.com", "password": "StrongPassword123!"
    }, headers={"X-Tenant-ID": str(tenant_id)})
    tokens["owner"] = res.json()["access_token"]
    
    # We will manually create MANAGER and STAFF since register creates OWNER
    from app.core.security import get_password_hash
    manager_id = uuid.uuid4()
    staff_id = uuid.uuid4()
    
    await db_session.execute(insert(User).values(
        id=manager_id, tenant_id=tenant_id, email="manager@test.com",
        full_name="Manager", hashed_password=get_password_hash("StrongPassword123!"),
        role=UserRole.MANAGER, is_active=True,
        created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
    ))
    await db_session.execute(insert(User).values(
        id=staff_id, tenant_id=tenant_id, email="staff@test.com",
        full_name="Staff", hashed_password=get_password_hash("StrongPassword123!"),
        role=UserRole.STAFF, is_active=True,
        created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
    ))
    await db_session.commit()
    
    res = await client.post("/api/v1/auth/login", json={"email": "manager@test.com", "password": "StrongPassword123!"}, headers={"X-Tenant-ID": str(tenant_id)})
    tokens["manager"] = res.json()["access_token"]
    
    res = await client.post("/api/v1/auth/login", json={"email": "staff@test.com", "password": "StrongPassword123!"}, headers={"X-Tenant-ID": str(tenant_id)})
    tokens["staff"] = res.json()["access_token"]
    
    # Create Customer
    customer_id = uuid.uuid4()
    await db_session.execute(insert(Customer).values(
        id=customer_id, tenant_id=tenant_id, name="Cust", email="cust@test.com",
        is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
    ))
    await db_session.commit()
    
    # Grant portal access
    await client.post(
        f"/api/v1/customers/{customer_id}/portal-access",
        json={"email": "cust@test.com", "password": "StrongPassword123!"},
        headers={"X-Tenant-ID": str(tenant_id), "Authorization": f"Bearer {tokens['owner']}"}
    )
    
    res = await client.post("/api/v1/auth/login", json={"email": "cust@test.com", "password": "StrongPassword123!"}, headers={"X-Tenant-ID": str(tenant_id)})
    tokens["customer"] = res.json()["access_token"]
    
    return tokens, str(tenant_id)


@pytest.mark.asyncio
async def test_rbac_admin_endpoints(client: AsyncClient, role_tokens, db_session):
    tokens, tenant_id = role_tokens
    
    # Try accessing an internal endpoint, e.g., GET /dashboard/summary
    # Using Customer -> should fail 403
    res = await client.get("/api/v1/dashboard/summary", headers={"X-Tenant-ID": tenant_id, "Authorization": f"Bearer {tokens['customer']}"})
    assert res.status_code == 403
    
    # Using Owner -> should succeed
    res = await client.get("/api/v1/dashboard/summary", headers={"X-Tenant-ID": tenant_id, "Authorization": f"Bearer {tokens['owner']}"})
    assert res.status_code == 200
    
    # Using Manager -> should succeed
    res = await client.get("/api/v1/dashboard/summary", headers={"X-Tenant-ID": tenant_id, "Authorization": f"Bearer {tokens['manager']}"})
    assert res.status_code == 200
    
    # Using Staff -> should succeed
    res = await client.get("/api/v1/dashboard/summary", headers={"X-Tenant-ID": tenant_id, "Authorization": f"Bearer {tokens['staff']}"})
    assert res.status_code == 200

@pytest.mark.asyncio
async def test_rbac_customer_endpoints(client: AsyncClient, role_tokens, db_session):
    tokens, tenant_id = role_tokens
    
    # Customer can access customer portal
    res = await client.get("/api/v1/customer-portal/profile", headers={"X-Tenant-ID": tenant_id, "Authorization": f"Bearer {tokens['customer']}"})
    assert res.status_code == 200
    
    # Owner cannot access customer portal (because they don't have customer_id and role=CUSTOMER)
    res = await client.get("/api/v1/customer-portal/profile", headers={"X-Tenant-ID": tenant_id, "Authorization": f"Bearer {tokens['owner']}"})
    assert res.status_code == 403
