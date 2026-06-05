import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio


async def test_root_health(client: AsyncClient):
    """
    Test root health check endpoint returns 200 and structured response.
    """
    response = await client.get("/health")
    assert response.status_code == 200
    
    payload = response.json()
    assert payload["success"] is True
    assert payload["data"]["status"] == "healthy"
    assert payload["data"]["service"] == "StoreReady"
    assert payload["error"] is None


async def test_api_v1_health(client: AsyncClient):
    """
    Test versioned api health check endpoint returns 200 and tests database query.
    """
    response = await client.get("/api/v1/health")
    assert response.status_code == 200
    
    payload = response.json()
    assert payload["success"] is True
    assert payload["data"]["status"] == "healthy"
    assert payload["data"]["database"] == "connected"
    assert payload["error"] is None
