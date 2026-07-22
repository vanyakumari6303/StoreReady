import pytest
import pytest_asyncio
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.tenant import Tenant
from app.models.product import Product
from app.models.inventory_transaction import InventoryTransaction
import uuid


@pytest_asyncio.fixture
async def setup_tenant(db_session: AsyncSession) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"PO Tenant {unique_id}",
        slug=f"po-tenant-{unique_id}",
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant


@pytest_asyncio.fixture
async def another_tenant(db_session: AsyncSession) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"Another PO Tenant {unique_id}",
        slug=f"another-po-tenant-{unique_id}",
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
        "email": f"po_owner_{unique_id}@example.com",
        "password": "StrongPassword123",
        "full_name": "PO Owner",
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
        "email": f"po_owner_b_{unique_id}@example.com",
        "password": "StrongPassword123",
        "full_name": "PO Owner B",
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
async def supplier_id(client: AsyncClient, auth_headers: dict) -> str:
    res = await client.post(
        "/api/v1/suppliers/",
        json={"name": "PO Test Supplier", "category": "Logistics"},
        headers=auth_headers,
    )
    return res.json()["id"]


@pytest_asyncio.fixture
async def product_id(client: AsyncClient, auth_headers: dict) -> str:
    res = await client.post(
        "/api/v1/products/",
        json={"name": "PO Test Product", "price": "10.00", "stock_quantity": 5},
        headers=auth_headers,
    )
    return res.json()["id"]


# ---------- Tests ----------


@pytest.mark.asyncio
async def test_create_purchase_order(
    client: AsyncClient, auth_headers: dict, supplier_id: str, product_id: str
):
    """Create a purchase order successfully and check total calculation and PO numbering."""
    payload = {
        "supplier_id": supplier_id,
        "items": [
            {
                "product_id": product_id,
                "quantity": 10,
                "unit_price": "15.50",
            }
        ],
    }
    res = await client.post("/api/v1/purchase-orders/", json=payload, headers=auth_headers)
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["status"] == "pending"
    assert float(data["total_amount"]) == 155.0  # 10 * 15.50
    assert data["po_number"].startswith("PO-")
    assert len(data["items"]) == 1
    assert data["items"][0]["quantity"] == 10
    assert float(data["items"][0]["unit_price"]) == 15.50


@pytest.mark.asyncio
async def test_po_number_uniqueness(
    client: AsyncClient, auth_headers: dict, supplier_id: str, product_id: str
):
    """Verify that multiple POs get sequential/different PO numbers (uniqueness)."""
    payload = {
        "supplier_id": supplier_id,
        "items": [{"product_id": product_id, "quantity": 1, "unit_price": "5.00"}],
    }
    res1 = await client.post("/api/v1/purchase-orders/", json=payload, headers=auth_headers)
    res2 = await client.post("/api/v1/purchase-orders/", json=payload, headers=auth_headers)
    assert res1.status_code == 200
    assert res2.status_code == 200
    num1 = res1.json()["po_number"]
    num2 = res2.json()["po_number"]
    assert num1 != num2


@pytest.mark.asyncio
async def test_create_po_validation_failures(
    client: AsyncClient, auth_headers: dict, supplier_id: str, product_id: str
):
    """Negative inputs, zero inputs, and empty item lists should fail validation."""
    # 1. Invalid quantity (gt=0)
    res = await client.post(
        "/api/v1/purchase-orders/",
        json={
            "supplier_id": supplier_id,
            "items": [{"product_id": product_id, "quantity": 0, "unit_price": "5.00"}],
        },
        headers=auth_headers,
    )
    assert res.status_code == 422

    # 2. Invalid price (gt=0)
    res = await client.post(
        "/api/v1/purchase-orders/",
        json={
            "supplier_id": supplier_id,
            "items": [{"product_id": product_id, "quantity": 5, "unit_price": "-1.50"}],
        },
        headers=auth_headers,
    )
    assert res.status_code == 422

    # 3. Empty items list
    res = await client.post(
        "/api/v1/purchase-orders/",
        json={"supplier_id": supplier_id, "items": []},
        headers=auth_headers,
    )
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_invalid_supplier(
    client: AsyncClient, auth_headers: dict, product_id: str
):
    """Invalid supplier ID should reject creation with 400 Bad Request."""
    fake_supplier_id = str(uuid.uuid4())
    res = await client.post(
        "/api/v1/purchase-orders/",
        json={
            "supplier_id": fake_supplier_id,
            "items": [{"product_id": product_id, "quantity": 2, "unit_price": "10.00"}],
        },
        headers=auth_headers,
    )
    assert res.status_code == 400
    assert "Supplier not found" in res.text


@pytest.mark.asyncio
async def test_invalid_product(
    client: AsyncClient, auth_headers: dict, supplier_id: str
):
    """Invalid product ID should reject creation with 400 Bad Request."""
    fake_product_id = str(uuid.uuid4())
    res = await client.post(
        "/api/v1/purchase-orders/",
        json={
            "supplier_id": supplier_id,
            "items": [{"product_id": fake_product_id, "quantity": 2, "unit_price": "10.00"}],
        },
        headers=auth_headers,
    )
    assert res.status_code == 400
    assert "Product with ID" in res.text


@pytest.mark.asyncio
async def test_get_and_list_purchase_orders(
    client: AsyncClient, auth_headers: dict, supplier_id: str, product_id: str
):
    """Fetch purchase orders by ID and test listing endpoints."""
    # Create PO
    payload = {
        "supplier_id": supplier_id,
        "items": [{"product_id": product_id, "quantity": 3, "unit_price": "10.00"}],
    }
    create_res = await client.post(
        "/api/v1/purchase-orders/", json=payload, headers=auth_headers
    )
    po_id = create_res.json()["id"]

    # Get by ID
    get_res = await client.get(
        f"/api/v1/purchase-orders/{po_id}", headers=auth_headers
    )
    assert get_res.status_code == 200
    assert get_res.json()["id"] == po_id

    # List all
    list_res = await client.get("/api/v1/purchase-orders/", headers=auth_headers)
    assert list_res.status_code == 200
    assert len(list_res.json()) >= 1


@pytest.mark.asyncio
async def test_receive_purchase_order(
    client: AsyncClient,
    auth_headers: dict,
    supplier_id: str,
    product_id: str,
    db_session: AsyncSession,
):
    """Receiving PO increases stock_quantity, updates status/timestamp, and links InventoryTransaction."""
    # 1. Verify initial stock: product has 5 (defined in product_id fixture)
    prod = await db_session.get(Product, uuid.UUID(product_id))
    assert prod.stock_quantity == 5

    # 2. Create PO with quantity 8
    payload = {
        "supplier_id": supplier_id,
        "items": [{"product_id": product_id, "quantity": 8, "unit_price": "12.00"}],
    }
    po_res = await client.post(
        "/api/v1/purchase-orders/", json=payload, headers=auth_headers
    )
    po_id = po_res.json()["id"]

    # 3. Receive the PO
    recv_res = await client.post(
        f"/api/v1/purchase-orders/{po_id}/receive", headers=auth_headers
    )
    assert recv_res.status_code == 200
    data = recv_res.json()
    assert data["status"] == "received"
    assert data["received_at"] is not None

    # 4. Verify product stock increased to 5 + 8 = 13
    await db_session.refresh(prod)
    assert prod.stock_quantity == 13

    # 5. Verify that an inventory transaction was created and linked to this PO
    tx_result = await db_session.execute(
        select(InventoryTransaction).where(
            InventoryTransaction.purchase_order_id == uuid.UUID(po_id)
        )
    )
    txs = tx_result.scalars().all()
    assert len(txs) == 1
    assert txs[0].transaction_type == "in"
    assert txs[0].quantity == 8
    assert txs[0].tenant_id == prod.tenant_id


@pytest.mark.asyncio
async def test_double_receive_protection(
    client: AsyncClient, auth_headers: dict, supplier_id: str, product_id: str
):
    """Receive must only transition from PENDING -> RECEIVED once. Consecutive calls fail."""
    # Create PO
    payload = {
        "supplier_id": supplier_id,
        "items": [{"product_id": product_id, "quantity": 2, "unit_price": "1.00"}],
    }
    po_res = await client.post(
        "/api/v1/purchase-orders/", json=payload, headers=auth_headers
    )
    po_id = po_res.json()["id"]

    # First receive: success
    res1 = await client.post(
        f"/api/v1/purchase-orders/{po_id}/receive", headers=auth_headers
    )
    assert res1.status_code == 200

    # Second receive: rejected with 400
    res2 = await client.post(
        f"/api/v1/purchase-orders/{po_id}/receive", headers=auth_headers
    )
    assert res2.status_code == 400
    assert "status must be PENDING" in res2.text


@pytest.mark.asyncio
async def test_cancel_purchase_order(
    client: AsyncClient, auth_headers: dict, supplier_id: str, product_id: str
):
    """Pending PO can be cancelled successfully."""
    # Create PO
    payload = {
        "supplier_id": supplier_id,
        "items": [{"product_id": product_id, "quantity": 5, "unit_price": "2.00"}],
    }
    po_res = await client.post(
        "/api/v1/purchase-orders/", json=payload, headers=auth_headers
    )
    po_id = po_res.json()["id"]

    # Cancel PO
    cancel_res = await client.post(
        f"/api/v1/purchase-orders/{po_id}/cancel", headers=auth_headers
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "cancelled"


@pytest.mark.asyncio
async def test_state_transitions_protection(
    client: AsyncClient, auth_headers: dict, supplier_id: str, product_id: str
):
    """Cannot receive cancelled PO, and cannot cancel received PO."""
    # 1. Cannot receive cancelled
    po1 = await client.post(
        "/api/v1/purchase-orders/",
        json={
            "supplier_id": supplier_id,
            "items": [{"product_id": product_id, "quantity": 1, "unit_price": "1.00"}],
        },
        headers=auth_headers,
    )
    po_id1 = po1.json()["id"]
    await client.post(f"/api/v1/purchase-orders/{po_id1}/cancel", headers=auth_headers)
    recv_res = await client.post(
        f"/api/v1/purchase-orders/{po_id1}/receive", headers=auth_headers
    )
    assert recv_res.status_code == 400

    # 2. Cannot cancel received
    po2 = await client.post(
        "/api/v1/purchase-orders/",
        json={
            "supplier_id": supplier_id,
            "items": [{"product_id": product_id, "quantity": 1, "unit_price": "1.00"}],
        },
        headers=auth_headers,
    )
    po_id2 = po2.json()["id"]
    await client.post(f"/api/v1/purchase-orders/{po_id2}/receive", headers=auth_headers)
    cancel_res = await client.post(
        f"/api/v1/purchase-orders/{po_id2}/cancel", headers=auth_headers
    )
    assert cancel_res.status_code == 400


@pytest.mark.asyncio
async def test_tenant_isolation(
    client: AsyncClient,
    auth_headers: dict,
    another_auth_headers: dict,
    supplier_id: str,
    product_id: str,
):
    """Tenant B cannot access or modify Tenant A's purchase orders."""
    # Tenant A creates a PO
    payload = {
        "supplier_id": supplier_id,
        "items": [{"product_id": product_id, "quantity": 4, "unit_price": "10.00"}],
    }
    po_res = await client.post(
        "/api/v1/purchase-orders/", json=payload, headers=auth_headers
    )
    po_id = po_res.json()["id"]

    # Tenant B tries to fetch Tenant A's PO
    get_res = await client.get(
        f"/api/v1/purchase-orders/{po_id}", headers=another_auth_headers
    )
    assert get_res.status_code == 404

    # Tenant B tries to receive Tenant A's PO
    recv_res = await client.post(
        f"/api/v1/purchase-orders/{po_id}/receive", headers=another_auth_headers
    )
    assert recv_res.status_code == 404

    # Tenant B tries to cancel Tenant A's PO
    cancel_res = await client.post(
        f"/api/v1/purchase-orders/{po_id}/cancel", headers=another_auth_headers
    )
    assert cancel_res.status_code == 404


@pytest.mark.asyncio
async def test_purchase_order_audit_trail_and_cascade_set_null(
    client: AsyncClient,
    auth_headers: dict,
    supplier_id: str,
    product_id: str,
    db_session: AsyncSession,
    setup_tenant: Tenant,
):
    """Audit trail exists, and deleting PO does NOT delete transactions, instead sets purchase_order_id to NULL."""
    # Create and receive PO
    payload = {
        "supplier_id": supplier_id,
        "items": [{"product_id": product_id, "quantity": 10, "unit_price": "5.00"}],
    }
    po_res = await client.post(
        "/api/v1/purchase-orders/", json=payload, headers=auth_headers
    )
    po_id = po_res.json()["id"]
    await client.post(f"/api/v1/purchase-orders/{po_id}/receive", headers=auth_headers)

    # Verify transaction linked
    tx_result = await db_session.execute(
        select(InventoryTransaction).where(
            InventoryTransaction.purchase_order_id == uuid.UUID(po_id)
        )
    )
    txs = tx_result.scalars().all()
    assert len(txs) == 1
    tx_id = txs[0].id

    # Now delete the purchase order from DB directly (simulating clean deletion)
    from app.models.purchase_order import PurchaseOrder
    po_to_delete = await db_session.get(PurchaseOrder, uuid.UUID(po_id))
    await db_session.delete(po_to_delete)
    await db_session.commit()

    # Verify transaction still exists and its purchase_order_id is set to NULL (ondelete="SET NULL")
    tx_after_del = await db_session.get(InventoryTransaction, tx_id)
    assert tx_after_del is not None
    assert tx_after_del.purchase_order_id is None
