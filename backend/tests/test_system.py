import pytest
import pytest_asyncio
import uuid
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.tenant import Tenant
from app.models.user import User
from app.models.audit_log import AuditLog
from app.models.backup import BackupHistory
from app.services.job_scheduler import scheduler
from app.core.config import settings

@pytest_asyncio.fixture
async def test_tenant(db_session: AsyncSession):
    tenant = Tenant(
        name="System Test Tenant",
        slug=f"system-test-tenant-{uuid.uuid4().hex[:8]}",
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant

@pytest_asyncio.fixture
async def test_admin_user(db_session: AsyncSession, test_tenant: Tenant):
    from app.services.auth_service import register_user
    from app.schemas.auth import UserRegister
    
    register_data = UserRegister(
        email="admin@example.com",
        password="AdminPassword123",
        full_name="Admin User"
    )
    user = await register_user(db_session, test_tenant.id, register_data)
    await db_session.commit()
    return user

@pytest_asyncio.fixture
async def admin_auth_headers(client: AsyncClient, test_tenant: Tenant, test_admin_user: User):
    login_payload = {
        "email": "admin@example.com",
        "password": "AdminPassword123",
    }
    response = await client.post(
        "/api/v1/auth/login",
        json=login_payload,
        headers={"X-Tenant-ID": str(test_tenant.id)}
    )
    assert response.status_code == 200
    token = response.json()["access_token"]
    return {
        "X-Tenant-ID": str(test_tenant.id),
        "Authorization": f"Bearer {token}"
    }

@pytest.mark.asyncio
async def test_health_endpoint(client: AsyncClient):
    response = await client.get("/api/v1/system/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}

@pytest.mark.asyncio
async def test_readiness_endpoint(client: AsyncClient):
    # Temporarily set scheduler is_started to True to simulate readiness
    original_status = getattr(scheduler, "_is_started", False)
    scheduler._is_started = True
    
    try:
        response = await client.get("/api/v1/system/readiness")
        assert response.status_code == 200
        data = response.json()
        assert data["database"] == "ok"
        assert data["scheduler"] == "ok"
        assert data["notifications"] == "ok"
        assert data["status"] == "ready"
    finally:
        scheduler._is_started = original_status

@pytest.mark.asyncio
async def test_readiness_endpoint_failed_scheduler(client: AsyncClient):
    original_status = getattr(scheduler, "_is_started", False)
    scheduler._is_started = False
    
    try:
        response = await client.get("/api/v1/system/readiness")
        assert response.status_code == 503
        data = response.json()["detail"]
        assert data["scheduler"] == "failed"
        assert data["status"] == "unready"
    finally:
        scheduler._is_started = original_status

@pytest.mark.asyncio
async def test_metrics_endpoint(client: AsyncClient, admin_auth_headers: dict):
    response = await client.get("/api/v1/system/metrics", headers=admin_auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "total_users" in data
    assert "total_products" in data
    assert "total_orders" in data
    assert "total_payments" in data
    assert "total_shipments" in data
    assert "total_notifications" in data
    assert "active_jobs" in data

@pytest.mark.asyncio
async def test_backup_flow(client: AsyncClient, db_session: AsyncSession, admin_auth_headers: dict, test_tenant: Tenant):
    # Trigger backup
    response = await client.post("/api/v1/system/backup", headers=admin_auth_headers)
    assert response.status_code == 200
    backup_data = response.json()
    assert backup_data["status"] == "success"
    assert "file_name" in backup_data
    
    # Check history
    history_resp = await client.get("/api/v1/system/backup/history", headers=admin_auth_headers)
    assert history_resp.status_code == 200
    history_data = history_resp.json()
    assert len(history_data) >= 1
    assert history_data[0]["file_name"] == backup_data["file_name"]

    # Verify audit log is recorded for backup
    result = await db_session.execute(
        select(AuditLog).where(
            AuditLog.tenant_id == test_tenant.id,
            AuditLog.action == "database_backup"
        )
    )
    audit_log = result.scalar_one_or_none()
    assert audit_log is not None
    assert audit_log.details["file_name"] == backup_data["file_name"]

@pytest.mark.asyncio
async def test_rate_limiting_auth(client: AsyncClient, test_tenant: Tenant):
    # Reset/Clear in-memory rate limiter requests
    from app.api.v1.deps import rate_limiter
    rate_limiter.requests.clear()
    
    # Temporarily enable rate limiting for this test
    original_testing = settings.TESTING
    settings.TESTING = False
    
    try:
        headers = {"X-Tenant-ID": str(test_tenant.id)}
        payload = {"email": "reset@example.com"}
        
        # Send 5 requests (should succeed)
        for _ in range(5):
            resp = await client.post("/api/v1/auth/password-reset", json=payload, headers=headers)
            assert resp.status_code == 200
            
        # 6th request should fail with 429
        resp = await client.post("/api/v1/auth/password-reset", json=payload, headers=headers)
        assert resp.status_code == 429
        assert resp.json()["detail"] == "Rate limit exceeded"
    finally:
        settings.TESTING = original_testing

@pytest.mark.asyncio
async def test_login_audit_logs(client: AsyncClient, db_session: AsyncSession, test_tenant: Tenant):
    # Fail login
    headers = {"X-Tenant-ID": str(test_tenant.id)}
    login_payload = {
        "email": "nonexistent@example.com",
        "password": "WrongPassword123"
    }
    await client.post("/api/v1/auth/login", json=login_payload, headers=headers)
    
    # Verify audit log for login failure
    result = await db_session.execute(
        select(AuditLog).where(
            AuditLog.tenant_id == test_tenant.id,
            AuditLog.action == "login_failure"
        )
    )
    log = result.scalars().first()
    assert log is not None
    assert log.details["email"] == "nonexistent@example.com"
