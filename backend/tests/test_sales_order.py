import pytest
import pytest_asyncio
from httpx import AsyncClient
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError
from app.models.tenant import Tenant
from app.models.product import Product
from app.models.inventory_transaction import InventoryTransaction
from app.models.sales_order import SalesOrder
from app.models.customer import Customer
import uuid



@pytest_asyncio.fixture
async def setup_tenant(db_session: AsyncSession) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"SO Tenant {unique_id}",
        slug=f"so-tenant-{unique_id}",
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant


@pytest_asyncio.fixture
async def another_tenant(db_session: AsyncSession) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"Another SO Tenant {unique_id}",
        slug=f"another-so-tenant-{unique_id}",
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
        "email": f"so_owner_{unique_id}@example.com",
        "password": "StrongPassword123",
        "full_name": "SO Owner",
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


@pytest_asyncio.fixture
async def another_auth_headers(
    client: AsyncClient, another_tenant: Tenant
) -> dict:
    unique_id = uuid.uuid4().hex[:6]
    headers = {"X-Tenant-ID": str(another_tenant.id)}
    payload = {
        "email": f"so_owner_b_{unique_id}@example.com",
        "password": "StrongPassword123",
        "full_name": "SO Owner B",
    }
    await client.post("/api/v1/auth/register", json=payload, headers=headers)
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
        headers=headers,
    )
    token = login_res.json()["access_token"]
    return {
        "X-Tenant-ID": str(another_tenant.id),
        "Authorization": f"Bearer {token}",
    }


@pytest_asyncio.fixture
async def customer_id(client: AsyncClient, auth_headers: dict) -> str:
    res = await client.post(
        "/api/v1/customers/",
        json={"name": "SO Test Customer", "email": "customer@example.com"},
        headers=auth_headers,
    )
    assert res.status_code == 201, res.text
    return res.json()["id"]


@pytest_asyncio.fixture
async def product_a_id(client: AsyncClient, auth_headers: dict) -> str:
    res = await client.post(
        "/api/v1/products/",
        json={"name": "SO Test Product A", "price": "10.00", "stock_quantity": 10},
        headers=auth_headers,
    )
    return res.json()["id"]


@pytest_asyncio.fixture
async def product_b_id(client: AsyncClient, auth_headers: dict) -> str:
    res = await client.post(
        "/api/v1/products/",
        json={"name": "SO Test Product B", "price": "20.00", "stock_quantity": 5},
        headers=auth_headers,
    )
    return res.json()["id"]


# ---------- Customer Tests ----------


@pytest.mark.asyncio
async def test_customer_crud_and_soft_delete(
    client: AsyncClient, auth_headers: dict, db_session: AsyncSession
):
    # 1. Create customer
    payload = {
        "name": "Jane Doe",
        "email": "jane@example.com",
        "phone": "555-0199",
        "address": "123 Main St",
    }
    res = await client.post("/api/v1/customers/", json=payload, headers=auth_headers)
    assert res.status_code == 201
    data = res.json()
    assert data["name"] == "Jane Doe"
    assert data["is_active"] is True
    cust_id = data["id"]

    # 2. Get customer
    get_res = await client.get(f"/api/v1/customers/{cust_id}", headers=auth_headers)
    assert get_res.status_code == 200
    assert get_res.json()["email"] == "jane@example.com"

    # 3. Update customer
    up_res = await client.put(
        f"/api/v1/customers/{cust_id}",
        json={"name": "Jane Smith", "email": "janesmith@example.com"},
        headers=auth_headers,
    )
    assert up_res.status_code == 200
    assert up_res.json()["name"] == "Jane Smith"
    assert up_res.json()["email"] == "janesmith@example.com"

    # 4. List customers (must include Jane)
    list_res = await client.get("/api/v1/customers/", headers=auth_headers)
    assert list_res.status_code == 200
    assert any(c["id"] == cust_id for c in list_res.json())

    # 5. Soft Delete customer
    del_res = await client.delete(f"/api/v1/customers/{cust_id}", headers=auth_headers)
    assert del_res.status_code == 204

    # 6. Verify soft-deleted customer is not returned in API
    get_del = await client.get(f"/api/v1/customers/{cust_id}", headers=auth_headers)
    assert get_del.status_code == 404

    list_del = await client.get("/api/v1/customers/", headers=auth_headers)
    assert not any(c["id"] == cust_id for c in list_del.json())

    # 7. Check database record directly: is_active is False (soft-deleted, not hard-deleted)
    cust_uuid = uuid.UUID(cust_id)
    cust_db = await db_session.get(Customer, cust_uuid)
    assert cust_db is not None
    assert cust_db.is_active is False


@pytest.mark.asyncio
async def test_customer_uniqueness_scopes(
    client: AsyncClient,
    auth_headers: dict,
    another_auth_headers: dict,
):
    # 1. Create customer A under Tenant A
    payload = {"name": "Tenant A Customer", "email": "unique@example.com"}
    res1 = await client.post("/api/v1/customers/", json=payload, headers=auth_headers)
    assert res1.status_code == 201

    # 2. Create customer B under Tenant A with same email (should fail)
    res2 = await client.post("/api/v1/customers/", json=payload, headers=auth_headers)
    assert res2.status_code == 400
    assert "already exists for this tenant" in res2.text

    # 3. Create customer C under Tenant B with same email (should succeed)
    res3 = await client.post("/api/v1/customers/", json=payload, headers=another_auth_headers)
    assert res3.status_code == 201

    # 4. Create customer with None/null email under Tenant A
    payload_null_1 = {"name": "No Email 1", "email": None}
    res4 = await client.post("/api/v1/customers/", json=payload_null_1, headers=auth_headers)
    assert res4.status_code == 201

    # 5. Create another customer with None/null email under Tenant A (should succeed)
    payload_null_2 = {"name": "No Email 2", "email": None}
    res5 = await client.post("/api/v1/customers/", json=payload_null_2, headers=auth_headers)
    assert res5.status_code == 201


# ---------- Sales Order Tests ----------


@pytest.mark.asyncio
async def test_create_sales_order_math_and_numbering(
    client: AsyncClient,
    auth_headers: dict,
    customer_id: str,
    product_a_id: str,
    product_b_id: str,
):
    payload = {
        "customer_id": customer_id,
        "tax_amount": "5.50",
        "discount_amount": "10.00",
        "items": [
            {
                "product_id": product_a_id,
                "quantity": 3,
                "unit_price": "10.00",  # subtotal = 30.00
            },
            {
                "product_id": product_b_id,
                "quantity": 2,
                "unit_price": "20.00",  # subtotal = 40.00
            },
        ],
    }
    res = await client.post("/api/v1/sales-orders/", json=payload, headers=auth_headers)
    assert res.status_code == 201, res.text
    data = res.json()
    assert data["status"] == "pending"
    assert float(data["subtotal_amount"]) == 70.00
    assert float(data["tax_amount"]) == 5.50
    assert float(data["discount_amount"]) == 10.00
    # 70.00 + 5.50 - 10.00 = 65.50
    assert float(data["total_amount"]) == 65.50
    assert data["order_number"].startswith("SO-")
    assert len(data["items"]) == 2


@pytest.mark.asyncio
async def test_order_number_uniqueness(
    client: AsyncClient, auth_headers: dict, customer_id: str, product_a_id: str
):
    payload = {
        "customer_id": customer_id,
        "items": [{"product_id": product_a_id, "quantity": 1, "unit_price": "10.00"}],
    }
    res1 = await client.post("/api/v1/sales-orders/", json=payload, headers=auth_headers)
    res2 = await client.post("/api/v1/sales-orders/", json=payload, headers=auth_headers)
    assert res1.status_code == 201
    assert res2.status_code == 201
    num1 = res1.json()["order_number"]
    num2 = res2.json()["order_number"]
    assert num1 != num2


@pytest.mark.asyncio
async def test_create_sales_order_validation_failures(
    client: AsyncClient, auth_headers: dict, customer_id: str, product_a_id: str
):
    # 1. Invalid quantity (gt=0)
    res = await client.post(
        "/api/v1/sales-orders/",
        json={
            "customer_id": customer_id,
            "items": [{"product_id": product_a_id, "quantity": 0, "unit_price": "5.00"}],
        },
        headers=auth_headers,
    )
    assert res.status_code == 422

    # 2. Invalid price (gt=0)
    res = await client.post(
        "/api/v1/sales-orders/",
        json={
            "customer_id": customer_id,
            "items": [{"product_id": product_a_id, "quantity": 1, "unit_price": "-1.00"}],
        },
        headers=auth_headers,
    )
    assert res.status_code == 422

    # 3. Negative tax or discount
    res = await client.post(
        "/api/v1/sales-orders/",
        json={
            "customer_id": customer_id,
            "tax_amount": "-1.00",
            "items": [{"product_id": product_a_id, "quantity": 1, "unit_price": "5.00"}],
        },
        headers=auth_headers,
    )
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_complete_sales_order_and_inventory_deduction(
    client: AsyncClient,
    auth_headers: dict,
    customer_id: str,
    product_a_id: str,
    product_b_id: str,
    db_session: AsyncSession,
):
    # 1. Verify initial stock levels
    prod_a = await db_session.get(Product, uuid.UUID(product_a_id))
    prod_b = await db_session.get(Product, uuid.UUID(product_b_id))
    assert prod_a.stock_quantity == 10
    assert prod_b.stock_quantity == 5

    # 2. Create sales order
    payload = {
        "customer_id": customer_id,
        "items": [
            {"product_id": product_a_id, "quantity": 3, "unit_price": "10.00"},
            {"product_id": product_b_id, "quantity": 2, "unit_price": "20.00"},
        ],
    }
    so_res = await client.post("/api/v1/sales-orders/", json=payload, headers=auth_headers)
    so_id = so_res.json()["id"]

    # 3. Complete sales order
    complete_res = await client.post(
        f"/api/v1/sales-orders/{so_id}/complete", headers=auth_headers
    )
    assert complete_res.status_code == 200
    data = complete_res.json()
    assert data["status"] == "completed"
    assert data["completed_at"] is not None

    # 4. Verify product stock is decremented
    await db_session.refresh(prod_a)
    await db_session.refresh(prod_b)
    assert prod_a.stock_quantity == 7  # 10 - 3
    assert prod_b.stock_quantity == 3  # 5 - 2

    # 5. Verify exactly one InventoryTransaction is created per order item (total of 2)
    tx_result = await db_session.execute(
        select(InventoryTransaction).where(
            InventoryTransaction.sales_order_id == uuid.UUID(so_id)
        )
    )
    txs = tx_result.scalars().all()
    assert len(txs) == 2

    tx_product_a = next(t for t in txs if t.product_id == prod_a.id)
    tx_product_b = next(t for t in txs if t.product_id == prod_b.id)

    assert tx_product_a.transaction_type == "out"
    assert tx_product_a.quantity == 3
    assert tx_product_a.tenant_id == prod_a.tenant_id

    assert tx_product_b.transaction_type == "out"
    assert tx_product_b.quantity == 2
    assert tx_product_b.tenant_id == prod_b.tenant_id


@pytest.mark.asyncio
async def test_insufficient_stock_rejection(
    client: AsyncClient,
    auth_headers: dict,
    customer_id: str,
    product_b_id: str,
    db_session: AsyncSession,
):
    prod_b = await db_session.get(Product, uuid.UUID(product_b_id))
    assert prod_b.stock_quantity == 5

    # Create order requesting 6 of product B (only 5 available)
    payload = {
        "customer_id": customer_id,
        "items": [{"product_id": product_b_id, "quantity": 6, "unit_price": "20.00"}],
    }
    so_res = await client.post("/api/v1/sales-orders/", json=payload, headers=auth_headers)
    so_id = so_res.json()["id"]

    # Try to complete (should fail with HTTP 400)
    complete_res = await client.post(
        f"/api/v1/sales-orders/{so_id}/complete", headers=auth_headers
    )
    assert complete_res.status_code == 400
    assert "Insufficient stock" in complete_res.text

    # Verify stock remained 5 (no deduction)
    await db_session.refresh(prod_b)
    assert prod_b.stock_quantity == 5

    # Verify no inventory transactions were saved
    tx_result = await db_session.execute(
        select(InventoryTransaction).where(
            InventoryTransaction.sales_order_id == uuid.UUID(so_id)
        )
    )
    assert len(tx_result.scalars().all()) == 0


@pytest.mark.asyncio
async def test_state_transitions_protection(
    client: AsyncClient,
    auth_headers: dict,
    customer_id: str,
    product_a_id: str,
):
    # 1. Double completion protection
    so1 = await client.post(
        "/api/v1/sales-orders/",
        json={
            "customer_id": customer_id,
            "items": [{"product_id": product_a_id, "quantity": 1, "unit_price": "10.00"}],
        },
        headers=auth_headers,
    )
    so_id1 = so1.json()["id"]
    res1 = await client.post(f"/api/v1/sales-orders/{so_id1}/complete", headers=auth_headers)
    assert res1.status_code == 200
    res2 = await client.post(f"/api/v1/sales-orders/{so_id1}/complete", headers=auth_headers)
    assert res2.status_code == 400
    assert "status must be PENDING" in res2.text

    # 2. Cannot complete a cancelled order
    so2 = await client.post(
        "/api/v1/sales-orders/",
        json={
            "customer_id": customer_id,
            "items": [{"product_id": product_a_id, "quantity": 1, "unit_price": "10.00"}],
        },
        headers=auth_headers,
    )
    so_id2 = so2.json()["id"]
    await client.post(f"/api/v1/sales-orders/{so_id2}/cancel", headers=auth_headers)
    res3 = await client.post(f"/api/v1/sales-orders/{so_id2}/complete", headers=auth_headers)
    assert res3.status_code == 400

    # 3. Cannot cancel a completed order
    so3 = await client.post(
        "/api/v1/sales-orders/",
        json={
            "customer_id": customer_id,
            "items": [{"product_id": product_a_id, "quantity": 1, "unit_price": "10.00"}],
        },
        headers=auth_headers,
    )
    so_id3 = so3.json()["id"]
    await client.post(f"/api/v1/sales-orders/{so_id3}/complete", headers=auth_headers)
    res4 = await client.post(f"/api/v1/sales-orders/{so_id3}/cancel", headers=auth_headers)
    assert res4.status_code == 400


@pytest.mark.asyncio
async def test_tenant_isolation(
    client: AsyncClient,
    auth_headers: dict,
    another_auth_headers: dict,
    customer_id: str,
    product_a_id: str,
):
    # Tenant A creates an order
    so = await client.post(
        "/api/v1/sales-orders/",
        json={
            "customer_id": customer_id,
            "items": [{"product_id": product_a_id, "quantity": 1, "unit_price": "10.00"}],
        },
        headers=auth_headers,
    )
    so_id = so.json()["id"]

    # Tenant B tries to get Tenant A's sales order
    get_res = await client.get(
        f"/api/v1/sales-orders/{so_id}", headers=another_auth_headers
    )
    assert get_res.status_code == 404

    # Tenant B tries to complete Tenant A's sales order
    complete_res = await client.post(
        f"/api/v1/sales-orders/{so_id}/complete", headers=another_auth_headers
    )
    assert complete_res.status_code == 404

    # Tenant B tries to cancel Tenant A's sales order
    cancel_res = await client.post(
        f"/api/v1/sales-orders/{so_id}/cancel", headers=another_auth_headers
    )
    assert cancel_res.status_code == 404


@pytest.mark.asyncio
async def test_sales_order_audit_trail_integrity(
    client: AsyncClient,
    auth_headers: dict,
    customer_id: str,
    product_a_id: str,
    db_session: AsyncSession,
):
    # Create and complete order
    payload = {
        "customer_id": customer_id,
        "items": [{"product_id": product_a_id, "quantity": 1, "unit_price": "10.00"}],
    }
    so_res = await client.post("/api/v1/sales-orders/", json=payload, headers=auth_headers)
    so_id = so_res.json()["id"]
    await client.post(f"/api/v1/sales-orders/{so_id}/complete", headers=auth_headers)

    # Verify transactions are linked
    tx_result = await db_session.execute(
        select(InventoryTransaction).where(
            InventoryTransaction.sales_order_id == uuid.UUID(so_id)
        )
    )
    assert len(tx_result.scalars().all()) == 1

    # Print SQLite foreign keys status
    from sqlalchemy import text
    fk_status = await db_session.execute(text("PRAGMA foreign_keys"))
    print(">>> SQLite foreign_keys pragma status:", fk_status.scalar())

    # Attempting to delete the sales order directly must be blocked by RESTRICT constraint
    from app.models.sales_order import SalesOrder
    so_to_delete = await db_session.get(SalesOrder, uuid.UUID(so_id))
    await db_session.delete(so_to_delete)

    # Should raise an IntegrityError upon flush or commit
    with pytest.raises(Exception) as exc_info:
        await db_session.commit()
    
    assert isinstance(exc_info.value, IntegrityError)
