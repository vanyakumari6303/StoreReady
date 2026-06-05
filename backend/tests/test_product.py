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
        "full_name": "Product Manager Owner"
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

@pytest.mark.asyncio
async def test_create_product(client: AsyncClient, auth_headers: dict):
    product_payload = {
        "name": "Test Product",
        "description": "A great test product",
        "price": "19.99",
        "stock_quantity": 100,
        "image_url": "http://example.com/image.jpg",
        "category": "Electronics"
    }
    res = await client.post(
        "/api/v1/products/",
        json=product_payload,
        headers=auth_headers
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["name"] == "Test Product"
    assert data["price"] == "19.99"
    assert data["stock_quantity"] == 100
    assert "id" in data

@pytest.mark.asyncio
async def test_list_products(client: AsyncClient, auth_headers: dict):
    # Create two products
    for i in range(2):
        await client.post(
            "/api/v1/products/",
            json={
                "name": f"Product {i}",
                "price": f"{10.0 + i}",
                "stock_quantity": 10
            },
            headers=auth_headers
        )

    res = await client.get(
        "/api/v1/products/",
        headers=auth_headers
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert len(data) >= 2
    names = [p["name"] for p in data]
    assert "Product 0" in names
    assert "Product 1" in names

@pytest.mark.asyncio
async def test_get_product(client: AsyncClient, auth_headers: dict):
    create_res = await client.post(
        "/api/v1/products/",
        json={
            "name": "Single Product",
            "price": "5.50",
            "stock_quantity": 5
        },
        headers=auth_headers
    )
    product_id = create_res.json()["id"]

    res = await client.get(
        f"/api/v1/products/{product_id}",
        headers=auth_headers
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["name"] == "Single Product"
    assert data["price"] == "5.50"

@pytest.mark.asyncio
async def test_get_product_not_found(client: AsyncClient, auth_headers: dict):
    fake_id = uuid.uuid4()
    res = await client.get(
        f"/api/v1/products/{fake_id}",
        headers=auth_headers
    )
    assert res.status_code == 404

@pytest.mark.asyncio
async def test_get_product_wrong_tenant(
    client: AsyncClient,
    auth_headers: dict,
    another_tenant: Tenant
):
    create_res = await client.post(
        "/api/v1/products/",
        json={
            "name": "Tenant A Product",
            "price": "15.00",
            "stock_quantity": 1
        },
        headers=auth_headers
    )
    product_id = create_res.json()["id"]

    # Now make request with wrong tenant header but same user token
    # Wait, get_current_user checks if user belongs to the header tenant.
    # So if we change the tenant header, get_current_user will raise AuthorizationException (403 or 401).
    # Let's verify that.
    wrong_headers = auth_headers.copy()
    wrong_headers["X-Tenant-ID"] = str(another_tenant.id)

    res = await client.get(
        f"/api/v1/products/{product_id}",
        headers=wrong_headers
    )
    assert res.status_code in (401, 403)

@pytest.mark.asyncio
async def test_update_product(client: AsyncClient, auth_headers: dict):
    create_res = await client.post(
        "/api/v1/products/",
        json={
            "name": "Old Name",
            "price": "10.00",
            "stock_quantity": 10
        },
        headers=auth_headers
    )
    product_id = create_res.json()["id"]

    update_payload = {
        "name": "New Name",
        "price": "12.50",
        "stock_quantity": 20
    }
    res = await client.put(
        f"/api/v1/products/{product_id}",
        json=update_payload,
        headers=auth_headers
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["name"] == "New Name"
    assert data["price"] == "12.50"
    assert data["stock_quantity"] == 20

@pytest.mark.asyncio
async def test_delete_product(client: AsyncClient, auth_headers: dict):
    create_res = await client.post(
        "/api/v1/products/",
        json={
            "name": "To Delete",
            "price": "1.00",
            "stock_quantity": 1
        },
        headers=auth_headers
    )
    product_id = create_res.json()["id"]

    del_res = await client.delete(
        f"/api/v1/products/{product_id}",
        headers=auth_headers
    )
    assert del_res.status_code == 204

    # Verify get now returns 404
    get_res = await client.get(
        f"/api/v1/products/{product_id}",
        headers=auth_headers
    )
    assert get_res.status_code == 404
