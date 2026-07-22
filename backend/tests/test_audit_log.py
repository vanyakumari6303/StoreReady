import pytest
import pytest_asyncio
import uuid
from decimal import Decimal
from httpx import AsyncClient
from sqlalchemy import inspect, text
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.tenant import Tenant
from app.models.user import User
from app.models.audit_log import AuditLog
from app.models.enums import PurchaseOrderStatus, SalesOrderStatus
from app.services.product_service import create_product


@pytest_asyncio.fixture
async def tenant_a(db_session: AsyncSession) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"Audit Tenant A {unique_id}",
        slug=f"audit-tenant-a-{unique_id}",
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant


@pytest_asyncio.fixture
async def tenant_b(db_session: AsyncSession) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"Audit Tenant B {unique_id}",
        slug=f"audit-tenant-b-{unique_id}",
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant


@pytest_asyncio.fixture
async def headers_a(client: AsyncClient, tenant_a: Tenant) -> dict:
    unique_id = uuid.uuid4().hex[:6]
    headers = {"X-Tenant-ID": str(tenant_a.id)}
    payload = {
        "email": f"owner_a_{unique_id}@example.com",
        "password": "StrongPassword123",
        "full_name": "Owner A",
    }
    await client.post("/api/v1/auth/register", json=payload, headers=headers)
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
        headers=headers,
    )
    token = login_res.json()["access_token"]
    return {
        "X-Tenant-ID": str(tenant_a.id),
        "Authorization": f"Bearer {token}",
    }


@pytest_asyncio.fixture
async def headers_b(client: AsyncClient, tenant_b: Tenant) -> dict:
    unique_id = uuid.uuid4().hex[:6]
    headers = {"X-Tenant-ID": str(tenant_b.id)}
    payload = {
        "email": f"owner_b_{unique_id}@example.com",
        "password": "StrongPassword123",
        "full_name": "Owner B",
    }
    await client.post("/api/v1/auth/register", json=payload, headers=headers)
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
        headers=headers,
    )
    token = login_res.json()["access_token"]
    return {
        "X-Tenant-ID": str(tenant_b.id),
        "Authorization": f"Bearer {token}",
    }


@pytest.mark.asyncio
async def test_audit_logs_indices_exist(db_session: AsyncSession):
    # Retrieve all database indexes for audit_logs
    def inspect_indices(connection):
        inspector = inspect(connection)
        return inspector.get_indexes("audit_logs")

    connection = await db_session.connection()
    indexes = await connection.run_sync(inspect_indices)
    index_names = [idx["name"] for idx in indexes]

    assert "ix_audit_logs_tenant_id_created_at" in index_names
    assert "ix_audit_logs_tenant_id_action" in index_names
    assert "ix_audit_logs_tenant_id_entity_type" in index_names


@pytest.mark.asyncio
async def test_automatic_logging_flow(
    client: AsyncClient, headers_a: dict, db_session: AsyncSession
):
    # 1. Product creation
    p_res = await client.post(
        "/api/v1/products/",
        json={"name": "Audit Product", "price": "19.99", "stock_quantity": 25},
        headers=headers_a,
    )
    assert p_res.status_code == 200
    p_data = p_res.json()
    product_id = p_data["id"]

    # 2. Product update
    p_update = await client.put(
        f"/api/v1/products/{product_id}",
        json={"price": "24.99", "stock_quantity": 30},
        headers=headers_a,
    )
    assert p_update.status_code == 200

    # 3. Product deletion
    p_del = await client.delete(f"/api/v1/products/{product_id}", headers=headers_a)
    assert p_del.status_code == 204

    # Fetch audit logs
    logs_res = await client.get("/api/v1/audit-logs/", headers=headers_a)
    assert logs_res.status_code == 200
    data = logs_res.json()
    
    actions = [item["action"] for item in data["items"]]
    types = [item["entity_type"] for item in data["items"]]

    # Expect: delete product, update product, create product, plus login_success from registration flow
    assert "create" in actions
    assert "update" in actions
    assert "delete" in actions
    assert "product" in types


@pytest.mark.asyncio
async def test_before_after_payload_generation(
    client: AsyncClient, headers_a: dict
):
    # Create product
    p_res = await client.post(
        "/api/v1/products/",
        json={"name": "Diff Product", "price": "100.00", "stock_quantity": 10},
        headers=headers_a,
    )
    product_id = p_res.json()["id"]

    # Update product
    await client.put(
        f"/api/v1/products/{product_id}",
        json={"price": "120.00", "stock_quantity": 15},
        headers=headers_a,
    )

    # Fetch logs
    logs_res = await client.get("/api/v1/audit-logs/?limit=10", headers=headers_a)
    data = logs_res.json()

    # The top log should be the update action
    update_log = data["items"][0]
    assert update_log["action"] == "update"
    assert update_log["entity_type"] == "product"
    
    details = update_log["details"]
    assert "before" in details
    assert "after" in details

    assert details["before"]["price"] == "100.00"
    assert details["before"]["stock_quantity"] == 10
    assert details["after"]["price"] == "120.00"
    assert details["after"]["stock_quantity"] == 15


@pytest.mark.asyncio
async def test_retention_exempt_default_values(
    client: AsyncClient, headers_a: dict, tenant_a: Tenant
):
    # Setup Customer & Product for orders
    cust_res = await client.post(
        "/api/v1/customers/",
        json={"name": "Cust X", "email": "cust_x@example.com"},
        headers=headers_a,
    )
    customer_id = cust_res.json()["id"]

    p_res = await client.post(
        "/api/v1/products/",
        json={"name": "Prod X", "price": "50.00", "stock_quantity": 10},
        headers=headers_a,
    )
    product_id = p_res.json()["id"]

    # 1. Sales Order Create (Pending)
    so_res = await client.post(
        "/api/v1/sales-orders/",
        json={
            "customer_id": customer_id,
            "items": [{"product_id": product_id, "quantity": 1, "unit_price": "50.00"}],
        },
        headers=headers_a,
    )
    so_id = so_res.json()["id"]

    # 2. Sales Order Complete
    await client.post(f"/api/v1/sales-orders/{so_id}/complete", headers=headers_a)

    # Check logs
    logs_res = await client.get("/api/v1/audit-logs/?limit=20", headers=headers_a)
    items = logs_res.json()["items"]

    # Assert retention exempt based on actions
    for item in items:
        if item["action"] == "complete" and item["entity_type"] == "sales_order":
            assert item["retention_exempt"] is True
        elif item["action"] == "create" and item["entity_type"] == "sales_order":
            assert item["retention_exempt"] is False
        elif item["action"] == "login_success":
            assert item["retention_exempt"] is True


@pytest.mark.asyncio
async def test_audit_logs_pagination_and_ordering(
    client: AsyncClient, headers_a: dict
):
    # Perform multiple product creations to generate logs
    for i in range(5):
        await client.post(
            "/api/v1/products/",
            json={"name": f"P-{i}", "price": "1.00", "stock_quantity": 1},
            headers=headers_a,
        )

    # List with limit=2, offset=0
    res1 = await client.get("/api/v1/audit-logs/?limit=2&offset=0", headers=headers_a)
    data1 = res1.json()
    assert len(data1["items"]) == 2
    total = data1["total"]

    # List with limit=2, offset=2
    res2 = await client.get("/api/v1/audit-logs/?limit=2&offset=2", headers=headers_a)
    data2 = res2.json()
    assert len(data2["items"]) == 2

    # Check descending order of creation timestamps
    dates = [item["created_at"] for item in data1["items"]]
    assert dates[0] >= dates[1]


@pytest.mark.asyncio
async def test_audit_logging_failure_safety(
    db_session: AsyncSession, tenant_a: Tenant
):
    # Try creating a product with an invalid/non-existent user UUID.
    # This will violate the FK user_id constraint in AuditLog table and cause a database flush error,
    # but the savepoint wrapper should isolate the error and complete the product creation successfully.
    invalid_user_id = uuid.uuid4()
    from app.schemas.product import ProductCreate

    prod_data = ProductCreate(
        name="Safe Product",
        price=Decimal("99.99"),
        stock_quantity=5,
        supplier_id=None,
    )

    product = await create_product(
        db=db_session,
        tenant_id=tenant_a.id,
        data=prod_data,
        user_id=invalid_user_id,
    )

    assert product.id is not None
    assert product.name == "Safe Product"


@pytest.mark.asyncio
async def test_tenant_isolation_and_cross_tenant_rejection(
    client: AsyncClient, headers_a: dict, headers_b: dict
):
    # 1. Tenant A generates an action (Create Product)
    await client.post(
        "/api/v1/products/",
        json={"name": "Tenant A Product", "price": "5.00", "stock_quantity": 5},
        headers=headers_a,
    )

    # 2. Fetch Tenant A logs
    res_a = await client.get("/api/v1/audit-logs/", headers=headers_a)
    items_a = res_a.json()["items"]
    assert len(items_a) > 0
    log_id_a = items_a[0]["id"]

    # 3. Fetch Tenant B logs - should be isolated (does not contain Tenant A's log)
    res_b = await client.get("/api/v1/audit-logs/", headers=headers_b)
    items_b = res_b.json()["items"]
    log_ids_b = [item["id"] for item in items_b]
    assert log_id_a not in log_ids_b

    # 4. Cross-tenant retrieval by ID directly - should return 404
    cross_res = await client.get(f"/api/v1/audit-logs/{log_id_a}", headers=headers_b)
    assert cross_res.status_code == 404
