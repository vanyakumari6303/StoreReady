import pytest
import uuid
from datetime import datetime, timezone
from unittest.mock import MagicMock, patch
from httpx import AsyncClient
from sqlalchemy import select, insert

from app.models.tenant import Tenant
from app.models.customer import Customer
from app.models.product import Product
from app.models.sales_order import SalesOrder
from app.models.payment import Payment
from app.models.enums import SalesOrderStatus, PaymentStatus, PaymentProvider, TransactionType
from app.models.inventory_transaction import InventoryTransaction

import pytest_asyncio

pytestmark = pytest.mark.asyncio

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
        "full_name": "Dashboard Owner",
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


@pytest.fixture
def mock_razorpay(monkeypatch):
    from app.core.config import settings
    # Monkeypatch settings inside the fixture to enable RealRazorpayProvider for tests requesting it
    monkeypatch.setattr(settings, "RAZORPAY_ENABLED", True)
    monkeypatch.setattr(settings, "RAZORPAY_KEY_ID", "rzp_test_mockkey")
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "mocksecret")
    monkeypatch.setattr(settings, "RAZORPAY_WEBHOOK_SECRET", "mockwebhooksecret")

    with patch("app.services.payment_provider.razorpay.Client") as mock_client_cls:
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client
        
        # Mock order creation
        mock_client.order.create.return_value = {
            "id": "order_mock123",
            "amount": 5000,
            "currency": "INR",
            "receipt": "rec_12345",
        }
        
        # Mock utility verification (None means success, exception means fail)
        mock_client.utility.verify_payment_signature.return_value = None
        mock_client.utility.verify_webhook_signature.return_value = None
        
        # Mock refund
        mock_client.payment.refund.return_value = {
            "id": "rfnd_mock123",
            "status": "processed",
        }
        
        yield mock_client


@pytest_asyncio.fixture
async def setup_data(db_session, setup_tenant: Tenant):
    tenant_id = setup_tenant.id
    product_id = uuid.uuid4()
    customer_id = uuid.uuid4()

    # Create Product
    await db_session.execute(
        insert(Product).values(
            id=product_id, tenant_id=tenant_id, name="Test Payment Product", price=50.00,
            stock_quantity=100, reorder_level=5, is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    # Create Customer
    await db_session.execute(
        insert(Customer).values(
            id=customer_id, tenant_id=tenant_id, name="Payment Cust", email="pay@cust.com",
            is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()
    return tenant_id, product_id, customer_id


async def test_cod_payment_flow(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, product_id, customer_id = setup_data

    # Add item
    await client.post(
        "/api/v1/cart/items",
        json={"product_id": str(product_id), "quantity": 2},
        headers=auth_headers
    )

    # Checkout with COD
    res = await client.post(
        "/api/v1/cart/checkout",
        json={"customer_id": str(customer_id), "payment_provider": "cod"},
        headers=auth_headers
    )
    assert res.status_code == 200
    data = res.json()
    order_id = data["sales_order"]["id"]
    assert data["sales_order"]["status"] == "pending_payment"
    assert data["payment"]["provider"] == "cod"
    assert data["payment"]["status"] == "pending"

    # Verify inventory reserved (OUT transaction created)
    tx_res = await db_session.execute(
        select(InventoryTransaction).where(
            InventoryTransaction.sales_order_id == uuid.UUID(order_id),
            InventoryTransaction.transaction_type == TransactionType.OUT
        )
    )
    assert len(tx_res.scalars().all()) == 1

    # Advance status: PENDING_PAYMENT -> PROCESSING -> PACKED -> SHIPPED -> DELIVERED
    status_flow = ["processing", "packed", "shipped", "delivered"]
    for s in status_flow:
        res = await client.patch(
            f"/api/v1/orders/{order_id}/status",
            json={"status": s},
            headers=auth_headers
        )
        assert res.status_code == 200

    # DELIVERED should mark payment as COMPLETED
    res = await client.get(f"/api/v1/orders/{order_id}", headers=auth_headers)
    assert res.status_code == 200
    
    # Query database to check payment status
    payment_res = await db_session.execute(
        select(Payment).where(Payment.sales_order_id == uuid.UUID(order_id))
    )
    payment = payment_res.scalar_one()
    assert payment.status == PaymentStatus.COMPLETED
    assert payment.payment_method == "cash"


async def test_razorpay_payment_success_flow(client: AsyncClient, auth_headers: dict, setup_data, mock_razorpay, db_session):
    tenant_id, product_id, customer_id = setup_data

    # Add item
    await client.post(
        "/api/v1/cart/items",
        json={"product_id": str(product_id), "quantity": 1},
        headers=auth_headers
    )

    # Checkout with Razorpay
    res = await client.post(
        "/api/v1/cart/checkout",
        json={"customer_id": str(customer_id), "payment_provider": "razorpay"},
        headers=auth_headers
    )
    assert res.status_code == 200
    data = res.json()
    order_id = data["sales_order"]["id"]
    assert data["razorpay_order_id"] == "order_mock123"
    assert data["payment"]["provider"] == "razorpay"
    assert data["payment"]["status"] == "pending"

    # Verify payment signature
    verify_res = await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_mock123",
            "razorpay_payment_id": "pay_mock123",
            "razorpay_signature": "sig_mock123",
        },
        headers=auth_headers
    )
    assert verify_res.status_code == 200
    verify_data = verify_res.json()
    assert verify_data["status"] == "completed"
    assert verify_data["provider_payment_id"] == "pay_mock123"

    # Verify SalesOrder transitioned to PROCESSING
    order_res = await client.get(f"/api/v1/orders/{order_id}", headers=auth_headers)
    assert order_res.json()["status"] == "processing"


async def test_razorpay_payment_failure_flow(client: AsyncClient, auth_headers: dict, setup_data, mock_razorpay, db_session):
    tenant_id, product_id, customer_id = setup_data

    # Add item
    await client.post(
        "/api/v1/cart/items",
        json={"product_id": str(product_id), "quantity": 1},
        headers=auth_headers
    )

    # Checkout with Razorpay
    res = await client.post(
        "/api/v1/cart/checkout",
        json={"customer_id": str(customer_id), "payment_provider": "razorpay"},
        headers=auth_headers
    )
    assert res.status_code == 200
    order_id = res.json()["sales_order"]["id"]

    # Mock signature verification failure
    mock_razorpay.utility.verify_payment_signature.side_effect = Exception("Signature verification failed")

    verify_res = await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_mock123",
            "razorpay_payment_id": "pay_mock123",
            "razorpay_signature": "sig_mock123_invalid",
        },
        headers=auth_headers
    )
    assert verify_res.status_code == 400

    # Verify SalesOrder remains pending_payment
    order_res = await client.get(f"/api/v1/orders/{order_id}", headers=auth_headers)
    assert order_res.json()["status"] == "pending_payment"

    # Verify Payment status updated to FAILED
    payment_res = await db_session.execute(
        select(Payment).where(Payment.sales_order_id == uuid.UUID(order_id))
    )
    payment = payment_res.scalar_one()
    assert payment.status == PaymentStatus.FAILED


async def test_prepaid_cancel_refund_flow(client: AsyncClient, auth_headers: dict, setup_data, mock_razorpay, db_session):
    tenant_id, product_id, customer_id = setup_data

    # Add item
    await client.post(
        "/api/v1/cart/items",
        json={"product_id": str(product_id), "quantity": 5},
        headers=auth_headers
    )

    # Checkout
    res = await client.post(
        "/api/v1/cart/checkout",
        json={"customer_id": str(customer_id), "payment_provider": "razorpay"},
        headers=auth_headers
    )
    order_id = res.json()["sales_order"]["id"]

    # Verify signature
    await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_mock123",
            "razorpay_payment_id": "pay_mock123",
            "razorpay_signature": "sig_mock123",
        },
        headers=auth_headers
    )

    # Stock should be down by 5
    prod_res = await db_session.execute(select(Product).where(Product.id == product_id))
    product = prod_res.scalar_one()
    assert product.stock_quantity == 95

    # Cancel processing prepaid order
    res = await client.patch(
        f"/api/v1/orders/{order_id}/status",
        json={"status": "cancelled"},
        headers=auth_headers
    )
    assert res.status_code == 200

    # Verify refund initiated
    mock_razorpay.payment.refund.assert_called_once()

    # Verify stock restored
    await db_session.refresh(product)
    assert product.stock_quantity == 100

    # Verify Payment status updated to refunded
    payment_res = await db_session.execute(
        select(Payment).where(Payment.sales_order_id == uuid.UUID(order_id))
    )
    payment = payment_res.scalar_one()
    assert payment.status == PaymentStatus.REFUNDED


async def test_revenue_filtering(client: AsyncClient, auth_headers: dict, setup_data, mock_razorpay, db_session):
    tenant_id, product_id, customer_id = setup_data

    # Create 3 checkout orders
    # Order 1: Completed Razorpay Payment (Captured)
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "razorpay"}, headers=auth_headers)
    await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_mock123",
            "razorpay_payment_id": "pay_mock123",
            "razorpay_signature": "sig_mock123",
        },
        headers=auth_headers
    )

    # Order 2: Pending COD order
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "cod"}, headers=auth_headers)

    # Fetch Dashboard
    res = await client.get("/api/v1/dashboard/", headers=auth_headers)
    assert res.status_code == 200
    kpis = res.json()["kpis"]
    # Only Order 1 has PaymentStatus.COMPLETED
    # Order 1 price = 50.00
    assert float(kpis["total_revenue"]) == 50.00


async def test_payment_edge_cases(client: AsyncClient, auth_headers: dict, setup_data, mock_razorpay, db_session):
    tenant_id, product_id, customer_id = setup_data

    # Checkout
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "razorpay"}, headers=auth_headers)
    order_id = res.json()["sales_order"]["id"]

    # 1. Invalid payment ID (payment record not found)
    verify_res = await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "non_existent_order_id",
            "razorpay_payment_id": "pay_mock123",
            "razorpay_signature": "sig_mock123",
        },
        headers=auth_headers
    )
    assert verify_res.status_code == 404
    assert "not found" in verify_res.json()["detail"]

    # 2. Invalid tenant access
    # Create another tenant to test headers isolation
    unique_id = uuid.uuid4().hex[:6]
    other_tenant = Tenant(
        name=f"Other Business {unique_id}",
        slug=f"other-business-{unique_id}",
    )
    db_session.add(other_tenant)
    await db_session.commit()
    await db_session.refresh(other_tenant)
    other_tenant_id_str = str(other_tenant.id)

    other_tenant_res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": f"owner_other_{unique_id}@example.com",
            "password": "StrongPassword123",
            "full_name": "Other Owner",
        },
        headers={"X-Tenant-ID": other_tenant_id_str}
    )
    # Get token for other tenant
    other_login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": f"owner_other_{unique_id}@example.com", "password": "StrongPassword123"},
        headers={"X-Tenant-ID": other_tenant_id_str}
    )
    other_headers = {
        "X-Tenant-ID": other_tenant_id_str,
        "Authorization": f"Bearer {other_login_res.json()['access_token']}"
    }

    # Verify attempt with other tenant headers on this tenant's payment should fail with 404 (not found under their scope)
    verify_other = await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_mock123",
            "razorpay_payment_id": "pay_mock123",
            "razorpay_signature": "sig_mock123",
        },
        headers=other_headers
    )
    assert verify_other.status_code == 404

    # 3. Successful verification
    verify_ok = await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_mock123",
            "razorpay_payment_id": "pay_mock123",
            "razorpay_signature": "sig_mock123",
        },
        headers=auth_headers
    )
    assert verify_ok.status_code == 200

    # 4. Payment already completed (early return branch)
    verify_double = await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_mock123",
            "razorpay_payment_id": "pay_mock124",
            "razorpay_signature": "sig_mock123",
        },
        headers=auth_headers
    )
    assert verify_double.status_code == 200
    assert verify_double.json()["provider_payment_id"] == "pay_mock123" # remains the old payment ID

    # 5. Webhook duplicate delivery check
    # Test valid webhook body
    webhook_res = await client.post(
        "/api/v1/payments/webhook",
        json={
            "event": "payment.captured",
            "payload": {
                "payment": {
                    "entity": {
                        "order_id": "order_mock123",
                        "id": "pay_webhook_new",
                        "method": "card"
                    }
                }
            }
        },
        headers={"X-Razorpay-Signature": "sig_mock123", **auth_headers}
    )
    assert webhook_res.status_code == 200
    assert webhook_res.json() == {"status": "ok"}
    # Payment should still be completed and have the original verify payment_id due to completed check
    db_payment_res = await db_session.execute(
        select(Payment).where(Payment.sales_order_id == uuid.UUID(order_id))
    )
    payment = db_payment_res.scalar_one()
    assert payment.status == PaymentStatus.COMPLETED
    assert payment.provider_payment_id == "pay_mock123" # unchanged

    # Webhook invalid JSON test
    webhook_invalid = await client.post(
        "/api/v1/payments/webhook",
        content="not-json",
        headers={"Content-Type": "application/json", **auth_headers}
    )
    assert webhook_invalid.status_code == 400


async def test_webhook_successful_payment_flow(client: AsyncClient, auth_headers: dict, setup_data, mock_razorpay, db_session):
    # Tests webhook handling for a payment that is not yet verified
    tenant_id, product_id, customer_id = setup_data

    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "razorpay"}, headers=auth_headers)
    order_id = res.json()["sales_order"]["id"]
    provider_order_id = res.json()["razorpay_order_id"]

    webhook_res = await client.post(
        "/api/v1/payments/webhook",
        json={
            "event": "payment.captured",
            "payload": {
                "payment": {
                    "entity": {
                        "order_id": provider_order_id,
                        "id": "pay_webhook_direct",
                        "method": "netbanking"
                    }
                }
            }
        },
        headers={"X-Razorpay-Signature": "sig_mock123", **auth_headers}
    )
    assert webhook_res.status_code == 200
    assert webhook_res.json() == {"status": "ok"}

    # Check status transitioned via Webhook
    db_res = await db_session.execute(
        select(Payment).where(Payment.sales_order_id == uuid.UUID(order_id))
    )
    payment = db_res.scalar_one()
    assert payment.status == PaymentStatus.COMPLETED
    assert payment.provider_payment_id == "pay_webhook_direct"
    assert payment.payment_method == "netbanking"

    # Verify SalesOrder transitioned to PROCESSING
    order_res = await client.get(f"/api/v1/orders/{order_id}", headers=auth_headers)
    assert order_res.json()["status"] == "processing"


async def test_cod_refund_and_double_refund_protection(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, product_id, customer_id = setup_data

    # Checkout COD
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "cod"}, headers=auth_headers)
    order_id = res.json()["sales_order"]["id"]

    # Advance to DELIVERED (payment becomes COMPLETED)
    status_flow = ["processing", "packed", "shipped", "delivered"]
    for s in status_flow:
        await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": s}, headers=auth_headers)

    # Verify COD payment is COMPLETED
    db_res = await db_session.execute(select(Payment).where(Payment.sales_order_id == uuid.UUID(order_id)))
    payment = db_res.scalar_one()
    assert payment.status == PaymentStatus.COMPLETED
    assert payment.payment_method == "cash"

    # Refund the delivered COD order
    refund_res = await client.patch(
        f"/api/v1/orders/{order_id}/status",
        json={"status": "refunded"},
        headers=auth_headers
    )
    assert refund_res.status_code == 200

    # Verify COD payment is REFUNDED
    await db_session.refresh(payment)
    assert payment.status == PaymentStatus.REFUNDED

    # Try cancelling/refunding again (double refund protection)
    # Trying to cancel a refunded order should fail with 400
    re_refund_res = await client.patch(
        f"/api/v1/orders/{order_id}/status",
        json={"status": "cancelled"},
        headers=auth_headers
    )
    assert re_refund_res.status_code == 400


async def test_webhook_edge_cases(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    # 1. Non-existent provider order ID in webhook lookup
    webhook_res = await client.post(
        "/api/v1/payments/webhook",
        json={
            "event": "payment.captured",
            "payload": {
                "payment": {
                    "entity": {
                        "order_id": "non_existent_provider_order_123",
                        "id": "pay_webhook_none",
                        "method": "card"
                    }
                }
            }
        },
        headers={"X-Razorpay-Signature": "sig_mock123", **auth_headers}
    )
    assert webhook_res.status_code == 200
    assert webhook_res.json() == {"status": "ok"}

    # 2. Unhandled event type (e.g. payment.failed) in webhook
    webhook_unhandled = await client.post(
        "/api/v1/payments/webhook",
        json={
            "event": "payment.failed",
            "payload": {
                "payment": {
                    "entity": {
                        "order_id": "order_mock123",
                        "id": "pay_webhook_fail",
                        "method": "card"
                    }
                }
            }
        },
        headers={"X-Razorpay-Signature": "sig_mock123", **auth_headers}
    )
    assert webhook_unhandled.status_code == 200
    assert webhook_unhandled.json() == {"status": "ok"}


async def test_order_cancellation_without_payment_record(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, product_id, customer_id = setup_data

    # Create an order directly in the DB without a payment record (simulating legacy or payment-less order)
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id,
            tenant_id=tenant_id,
            customer_id=customer_id,
            order_number="SO-NO-PAYMENT",
            subtotal_amount=100.0,
            total_amount=100.0,
            status=SalesOrderStatus.PENDING,
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    # Cancel the order (status transition: PENDING -> CANCELLED)
    res = await client.patch(
        f"/api/v1/orders/{order_id}/status",
        json={"status": "cancelled"},
        headers=auth_headers
    )
    assert res.status_code == 200
    assert res.json()["status"] == "cancelled"

    # Verify order is cancelled in the DB
    result = await db_session.execute(select(SalesOrder).where(SalesOrder.id == order_id))
    so = result.scalar_one()
    assert so.status == SalesOrderStatus.CANCELLED


# --- DEDICATED REAL/INTEGRATION TESTS FOR RAZORPAY ENHANCEMENT ---

async def test_real_razorpay_order_creation(client: AsyncClient, auth_headers: dict, setup_data, mock_razorpay, db_session):
    tenant_id, product_id, customer_id = setup_data
    # Add item
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    # Checkout with Razorpay
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "razorpay"}, headers=auth_headers)
    assert res.status_code == 200
    data = res.json()
    assert data["razorpay_order_id"] == "order_mock123"
    # Verify order.create was called
    mock_razorpay.order.create.assert_called_once()
    # Verify payment record has provider_order_id stored and initialized metadata
    order_id = data["sales_order"]["id"]
    payment_res = await db_session.execute(select(Payment).where(Payment.sales_order_id == uuid.UUID(order_id)))
    payment = payment_res.scalar_one()
    assert payment.provider_order_id == "order_mock123"
    assert payment.metadata_json["order_create_response"] == {
        "id": "order_mock123",
        "amount": 5000,
        "currency": "INR",
        "receipt": "rec_12345",
    }


async def test_real_signature_verification_success(client: AsyncClient, auth_headers: dict, setup_data, mock_razorpay, db_session):
    tenant_id, product_id, customer_id = setup_data
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "razorpay"}, headers=auth_headers)
    order_id = res.json()["sales_order"]["id"]
    
    # Verify signature
    verify_res = await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_mock123",
            "razorpay_payment_id": "pay_mock123",
            "razorpay_signature": "sig_mock123",
        },
        headers=auth_headers
    )
    assert verify_res.status_code == 200
    # Verify payment completed
    db_payment_res = await db_session.execute(select(Payment).where(Payment.sales_order_id == uuid.UUID(order_id)))
    payment = db_payment_res.scalar_one()
    assert payment.status == PaymentStatus.COMPLETED
    assert payment.metadata_json["verification_response"] == {
        "razorpay_order_id": "order_mock123",
        "razorpay_payment_id": "pay_mock123",
        "razorpay_signature": "sig_mock123",
    }
    # Verify order transitioned to PROCESSING
    db_order_res = await db_session.execute(select(SalesOrder).where(SalesOrder.id == uuid.UUID(order_id)))
    order = db_order_res.scalar_one()
    assert order.status == SalesOrderStatus.PROCESSING


async def test_real_signature_verification_failure(client: AsyncClient, auth_headers: dict, setup_data, mock_razorpay, db_session):
    tenant_id, product_id, customer_id = setup_data
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "razorpay"}, headers=auth_headers)
    order_id = res.json()["sales_order"]["id"]
    
    # Mock signature verification failure
    mock_razorpay.utility.verify_payment_signature.side_effect = Exception("Signature verification failed")
    
    verify_res = await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_mock123",
            "razorpay_payment_id": "pay_mock123",
            "razorpay_signature": "sig_mock_invalid",
        },
        headers=auth_headers
    )
    assert verify_res.status_code == 400
    
    # Verify payment status failed
    db_payment_res = await db_session.execute(select(Payment).where(Payment.sales_order_id == uuid.UUID(order_id)))
    payment = db_payment_res.scalar_one()
    assert payment.status == PaymentStatus.FAILED


async def test_real_refund_flow(client: AsyncClient, auth_headers: dict, setup_data, mock_razorpay, db_session):
    tenant_id, product_id, customer_id = setup_data
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "razorpay"}, headers=auth_headers)
    order_id = res.json()["sales_order"]["id"]
    
    # Verify payment first to make it completed
    await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_mock123",
            "razorpay_payment_id": "pay_mock123",
            "razorpay_signature": "sig_mock123",
        },
        headers=auth_headers
    )
    
    # Refund order (cancel processing order)
    cancel_res = await client.patch(
        f"/api/v1/orders/{order_id}/status",
        json={"status": "cancelled"},
        headers=auth_headers
    )
    assert cancel_res.status_code == 200
    
    # Verify refund API was called
    mock_razorpay.payment.refund.assert_called_once_with("pay_mock123", {"amount": 5000})
    
    # Verify status is refunded and response is stored in metadata_json["refund_response"]
    db_payment_res = await db_session.execute(select(Payment).where(Payment.sales_order_id == uuid.UUID(order_id)))
    payment = db_payment_res.scalar_one()
    assert payment.status == PaymentStatus.REFUNDED
    assert payment.metadata_json["refund_response"] == {
        "provider_refund_id": "rfnd_mock123",
        "status": "processed",
        "raw_response": {
            "id": "rfnd_mock123",
            "status": "processed",
        }
    }


async def test_webhook_idempotency(client: AsyncClient, auth_headers: dict, setup_data, mock_razorpay, db_session):
    tenant_id, product_id, customer_id = setup_data
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "razorpay"}, headers=auth_headers)
    order_id = res.json()["sales_order"]["id"]
    
    # Send webhook event payment.captured
    # First delivery
    webhook_res1 = await client.post(
        "/api/v1/payments/webhook",
        json={
            "id": "evt_capture_123",
            "event": "payment.captured",
            "payload": {
                "payment": {
                    "entity": {
                        "order_id": "order_mock123",
                        "id": "pay_webhook_123",
                        "method": "card"
                    }
                }
            }
        },
        headers={"X-Razorpay-Signature": "sig_mock123", **auth_headers}
    )
    assert webhook_res1.status_code == 200
    
    # Verify payment completed
    db_payment_res = await db_session.execute(select(Payment).where(Payment.sales_order_id == uuid.UUID(order_id)))
    payment1 = db_payment_res.scalar_one()
    assert payment1.status == PaymentStatus.COMPLETED
    assert len(payment1.metadata_json["webhook_events"]) == 1
    
    # Send duplicate webhook event
    webhook_res2 = await client.post(
        "/api/v1/payments/webhook",
        json={
            "id": "evt_capture_123",
            "event": "payment.captured",
            "payload": {
                "payment": {
                    "entity": {
                        "order_id": "order_mock123",
                        "id": "pay_webhook_123",
                        "method": "card"
                    }
                }
            }
        },
        headers={"X-Razorpay-Signature": "sig_mock123", **auth_headers}
    )
    assert webhook_res2.status_code == 200
    
    # Verify no duplicate updates occurred and webhook_events doesn't double-add if it returned early
    await db_session.refresh(payment1)
    assert payment1.status == PaymentStatus.COMPLETED
    assert len(payment1.metadata_json["webhook_events"]) == 1


async def test_payment_row_locking(db_session, setup_data):
    from decimal import Decimal
    tenant_id, product_id, customer_id = setup_data

    # Create SalesOrder
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id,
            tenant_id=tenant_id,
            customer_id=customer_id,
            order_number=f"SO-LOCK-{uuid.uuid4().hex[:6]}",
            subtotal_amount=Decimal("100.00"),
            tax_amount=Decimal("0.00"),
            discount_amount=Decimal("0.00"),
            total_amount=Decimal("100.00"),
            status=SalesOrderStatus.PENDING,
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
    )

    payment = Payment(
        tenant_id=tenant_id,
        sales_order_id=order_id,
        provider=PaymentProvider.RAZORPAY,
        provider_order_id="order_lock_test",
        amount=Decimal("100.00"),
        status=PaymentStatus.PENDING
    )
    db_session.add(payment)
    await db_session.commit()
    
    # Query with row locking
    stmt = select(Payment).where(Payment.id == payment.id).with_for_update()
    res = await db_session.execute(stmt)
    locked_payment = res.scalar_one()
    assert locked_payment.id == payment.id


async def test_tenant_isolation(client: AsyncClient, auth_headers: dict, setup_data, mock_razorpay, db_session):
    tenant_id, product_id, customer_id = setup_data
    # Create checkout order for Tenant 1
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "razorpay"}, headers=auth_headers)
    
    # Create Tenant 2
    unique_id = uuid.uuid4().hex[:6]
    tenant2 = Tenant(name=f"Tenant 2 {unique_id}", slug=f"tenant-2-{unique_id}")
    db_session.add(tenant2)
    await db_session.commit()
    await db_session.refresh(tenant2)
    
    # Get auth for Tenant 2
    tenant2_headers = {"X-Tenant-ID": str(tenant2.id)}
    await client.post(
        "/api/v1/auth/register",
        json={"email": f"owner_t2_{unique_id}@example.com", "password": "StrongPassword123", "full_name": "T2 Owner"},
        headers=tenant2_headers
    )
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": f"owner_t2_{unique_id}@example.com", "password": "StrongPassword123"},
        headers=tenant2_headers
    )
    t2_token = login_res.json()["access_token"]
    t2_auth_headers = {"X-Tenant-ID": str(tenant2.id), "Authorization": f"Bearer {t2_token}"}
    
    # Attempting to verify Tenant 1's payment using Tenant 2's credentials should fail (404)
    verify_res = await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_mock123",
            "razorpay_payment_id": "pay_mock123",
            "razorpay_signature": "sig_mock123",
        },
        headers=t2_auth_headers
    )
    assert verify_res.status_code == 404


async def test_reconciliation_job(db_session, setup_data):
    from decimal import Decimal
    from app.services.job_scheduler import _payment_reconciliation_logic
    tenant_id, product_id, customer_id = setup_data
    
    # Create SalesOrder
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id,
            tenant_id=tenant_id,
            customer_id=customer_id,
            order_number=f"SO-RECONCILE-{uuid.uuid4().hex[:6]}",
            subtotal_amount=Decimal("150.00"),
            tax_amount=Decimal("0.00"),
            discount_amount=Decimal("0.00"),
            total_amount=Decimal("150.00"),
            status=SalesOrderStatus.PENDING,
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
    )

    # 1. Create a payment that is gateway=completed but local=pending
    payment1 = Payment(
        tenant_id=tenant_id,
        sales_order_id=order_id,
        provider=PaymentProvider.RAZORPAY,
        provider_order_id="order_reconcile_completed_123",
        amount=Decimal("150.00"),
        status=PaymentStatus.PENDING,
        metadata_json={"order_create_response": {"id": "order_reconcile_completed_123"}}
    )
    db_session.add(payment1)
    await db_session.commit()
    
    # Run reconciliation logic
    job_res = await _payment_reconciliation_logic(db_session, tenant_id)
    assert job_res["reconciled_payments"][0]["payment_id"] == str(payment1.id)
    
    # Verify payment status transitions to COMPLETED
    await db_session.refresh(payment1)
    assert payment1.status == PaymentStatus.COMPLETED
    assert payment1.provider_payment_id == "pay_reconciled_123"


async def test_manual_refund_api(client: AsyncClient, auth_headers: dict, setup_data, mock_razorpay, db_session):
    """Test the new manual refund API endpoint."""
    tenant_id, product_id, customer_id = setup_data
    
    # Create and complete a Razorpay payment
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "razorpay"}, headers=auth_headers)
    order_id = res.json()["sales_order"]["id"]
    
    # Verify payment to complete it
    await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_mock123",
            "razorpay_payment_id": "pay_mock123",
            "razorpay_signature": "sig_mock123",
        },
        headers=auth_headers
    )
    
    # Get the payment record to find provider_payment_id
    payment_res = await db_session.execute(select(Payment).where(Payment.sales_order_id == uuid.UUID(order_id)))
    payment = payment_res.scalar_one()
    assert payment.status == PaymentStatus.COMPLETED
    assert payment.provider_payment_id == "pay_mock123"
    
    # Test full refund via API
    refund_res = await client.post(
        "/api/v1/payments/refund",
        json={
            "provider_payment_id": "pay_mock123",
            "amount": 50.00,
            "reason": "Customer request"
        },
        headers=auth_headers
    )
    assert refund_res.status_code == 200
    refund_data = refund_res.json()
    assert refund_data["provider_refund_id"] == "rfnd_mock123"
    assert refund_data["status"] == "processed"
    
    # Verify payment status updated to REFUNDED
    await db_session.refresh(payment)
    assert payment.status == PaymentStatus.REFUNDED
    assert payment.metadata_json["refund_response"]["id"] == "rfnd_mock123"
    
    # Verify order status updated to REFUNDED
    order_res = await client.get(f"/api/v1/orders/{order_id}", headers=auth_headers)
    assert order_res.json()["status"] == "refunded"


async def test_partial_refund_api(client: AsyncClient, auth_headers: dict, setup_data, mock_razorpay, db_session):
    """Test partial refund via API."""
    tenant_id, product_id, customer_id = setup_data
    
    # Create and complete a Razorpay payment for 100.00
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 2}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "razorpay"}, headers=auth_headers)
    order_id = res.json()["sales_order"]["id"]
    
    # Verify payment
    await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_mock123",
            "razorpay_payment_id": "pay_mock123",
            "razorpay_signature": "sig_mock123",
        },
        headers=auth_headers
    )
    
    # Get the payment record
    payment_res = await db_session.execute(select(Payment).where(Payment.sales_order_id == uuid.UUID(order_id)))
    payment = payment_res.scalar_one()
    assert payment.status == PaymentStatus.COMPLETED
    assert payment.amount == 100.00
    
    # Test partial refund (50.00 out of 100.00)
    refund_res = await client.post(
        "/api/v1/payments/refund",
        json={
            "provider_payment_id": "pay_mock123",
            "amount": 50.00,
            "reason": "Partial return"
        },
        headers=auth_headers
    )
    assert refund_res.status_code == 200
    
    # Verify payment status stays COMPLETED (partial refund)
    await db_session.refresh(payment)
    assert payment.status == PaymentStatus.COMPLETED  # Not fully refunded
    assert payment.metadata_json["refund_response"]["id"] == "rfnd_mock123"
    
    # Order status should not change for partial refund
    order_res = await client.get(f"/api/v1/orders/{order_id}", headers=auth_headers)
    assert order_res.json()["status"] == "processing"  # Still processing


async def test_refund_api_errors(client: AsyncClient, auth_headers: dict, setup_data, mock_razorpay, db_session):
    """Test refund API error cases."""
    tenant_id, product_id, customer_id = setup_data
    
    # Create and complete a Razorpay payment
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "razorpay"}, headers=auth_headers)
    order_id = res.json()["sales_order"]["id"]
    
    # Verify payment
    await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_mock123",
            "razorpay_payment_id": "pay_mock123",
            "razorpay_signature": "sig_mock123",
        },
        headers=auth_headers
    )
    
    # 1. Refund amount exceeds payment amount
    refund_res = await client.post(
        "/api/v1/payments/refund",
        json={
            "provider_payment_id": "pay_mock123",
            "amount": 100.00,  # Payment is only 50.00
            "reason": "Too much"
        },
        headers=auth_headers
    )
    assert refund_res.status_code == 400
    assert "exceed" in refund_res.json()["detail"].lower()
    
    # 2. Refund non-existent payment
    refund_res = await client.post(
        "/api/v1/payments/refund",
        json={
            "provider_payment_id": "pay_nonexistent",
            "amount": 50.00,
        },
        headers=auth_headers
    )
    assert refund_res.status_code == 404
    
    # 3. Refund COD payment (not supported)
    # Create COD order
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    res = await client.post("/api/v1/cart/checkout", json={"customer_id": str(customer_id), "payment_provider": "cod"}, headers=auth_headers)
    cod_order_id = res.json()["sales_order"]["id"]
    
    # Advance to delivered to complete payment
    for s in ["processing", "packed", "shipped", "delivered"]:
        await client.patch(f"/api/v1/orders/{cod_order_id}/status", json={"status": s}, headers=auth_headers)
    
    # Get COD payment
    cod_payment_res = await db_session.execute(select(Payment).where(Payment.sales_order_id == uuid.UUID(cod_order_id)))
    cod_payment = cod_payment_res.scalar_one()
    
    # Set a dummy provider_payment_id for COD so the validation passes
    # The API should still return 400 because COD is not Razorpay
    cod_payment.provider_payment_id = "cod_payment_123"
    await db_session.commit()
    
    refund_res = await client.post(
        "/api/v1/payments/refund",
        json={
            "provider_payment_id": cod_payment.provider_payment_id,
            "amount": 50.00,
        },
        headers=auth_headers
    )
    assert refund_res.status_code == 400
    assert "razorpay" in refund_res.json()["detail"].lower()
    
    # 4. Refund already refunded payment
    refund_res = await client.post(
        "/api/v1/payments/refund",
        json={
            "provider_payment_id": "pay_mock123",
            "amount": 50.00,
        },
        headers=auth_headers
    )
    # First refund succeeds
    assert refund_res.status_code == 200
    
    # Second refund should fail (already refunded)
    refund_res2 = await client.post(
        "/api/v1/payments/refund",
        json={
            "provider_payment_id": "pay_mock123",
            "amount": 50.00,
        },
        headers=auth_headers
    )
    assert refund_res2.status_code == 400
    assert "refunded" in refund_res2.json()["detail"].lower()



