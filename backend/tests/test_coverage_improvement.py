import pytest
import pytest_asyncio
import uuid
from datetime import datetime, timezone, timedelta
from decimal import Decimal
from unittest.mock import MagicMock, AsyncMock, patch

from fastapi import HTTPException, status
from httpx import AsyncClient
from sqlalchemy import select, insert, text
from sqlalchemy.ext.asyncio import AsyncSession

# Models
from app.models.tenant import Tenant
from app.models.customer import Customer
from app.models.product import Product
from app.models.supplier import Supplier
from app.models.sales_order import SalesOrder
from app.models.sales_order_item import SalesOrderItem
from app.models.purchase_order import PurchaseOrder
from app.models.purchase_order_item import PurchaseOrderItem
from app.models.payment import Payment
from app.models.inventory_transaction import InventoryTransaction
from app.models.alert import Alert
from app.models.audit_log import AuditLog
from app.models.shipment import Shipment, ShipmentEvent
from app.models.notification import Notification
from app.models.job import JobExecution

# Enums
from app.models.enums import (
    SalesOrderStatus,
    PurchaseOrderStatus,
    PaymentStatus,
    PaymentProvider,
    TransactionType,
    AlertStatus,
    AlertSeverity,
    AlertType,
    ShipmentStatus,
    NotificationStatus,
    NotificationType,
)

# Schemas
from app.schemas.sales_order import SalesOrderCreate, SalesOrderItemCreate
from app.schemas.purchase_order import PurchaseOrderCreate, PurchaseOrderItemCreate

# Service Layer
from app.services.order_management_service import (
    list_orders,
    get_order,
    update_order_status,
    get_customer_order_history,
)
from app.services.sales_order_service import (
    create_sales_order,
    list_sales_orders,
    get_sales_order,
    complete_sales_order,
    cancel_sales_order,
)
from app.services.purchase_order_service import (
    create_purchase_order,
    list_purchase_orders,
    get_purchase_order,
    receive_purchase_order,
    cancel_purchase_order,
)
from app.services.dashboard_service import get_dashboard_summary

pytestmark = pytest.mark.asyncio


# ---------------------------------------------------------
# Fixtures
# ---------------------------------------------------------

@pytest_asyncio.fixture
async def setup_tenant_a(db_session: AsyncSession) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"Tenant A {unique_id}",
        slug=f"tenant-a-{unique_id}",
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant


@pytest_asyncio.fixture
async def setup_tenant_b(db_session: AsyncSession) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"Tenant B {unique_id}",
        slug=f"tenant-b-{unique_id}",
    )
    db_session.add(tenant)
    await db_session.commit()
    await db_session.refresh(tenant)
    return tenant


@pytest_asyncio.fixture
async def auth_headers_a(client: AsyncClient, setup_tenant_a: Tenant) -> dict:
    unique_id = uuid.uuid4().hex[:6]
    headers = {"X-Tenant-ID": str(setup_tenant_a.id)}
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
        "X-Tenant-ID": str(setup_tenant_a.id),
        "Authorization": f"Bearer {token}",
    }


@pytest.fixture
def mock_payment_provider():
    with patch("app.services.payment_provider.MockRazorpayProvider") as mock_cls:
        mock_provider = MagicMock()
        mock_cls.return_value = mock_provider
        
        mock_provider.create_order = AsyncMock(return_value={
            "provider_order_id": "order_mock123",
            "amount": 5000,
            "currency": "INR",
            "receipt": "rec_12345",
            "raw_response": {"status": "created"}
        })
        mock_provider.verify_payment = AsyncMock(return_value=True)
        mock_provider.verify_webhook_signature = AsyncMock(return_value=True)
        mock_provider.refund_payment = AsyncMock(return_value={
            "provider_refund_id": "rfnd_mock123",
            "status": "processed",
            "raw_response": {"id": "rfnd_mock123", "status": "processed"}
        })
        mock_provider.check_order_status = AsyncMock(return_value={
            "status": "pending",
            "raw_response": {"status": "created"}
        })
        yield mock_provider


# ---------------------------------------------------------
# order_management_service.py Tests
# ---------------------------------------------------------

async def test_order_management_get_order_not_found(db_session: AsyncSession, setup_tenant_a: Tenant):
    with pytest.raises(HTTPException) as exc_info:
        await get_order(db_session, setup_tenant_a.id, uuid.uuid4())
    assert exc_info.value.status_code == 404
    assert "Order not found" in exc_info.value.detail


async def test_order_management_tenant_isolation(db_session: AsyncSession, setup_tenant_a: Tenant, setup_tenant_b: Tenant):
    cust_id = uuid.uuid4()
    prod_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust A", email="a@cust.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Product).values(
            id=prod_id, tenant_id=setup_tenant_a.id, name="Prod A", price=10.00, stock_quantity=10,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.PENDING,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-2026-000001", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        await get_order(db_session, setup_tenant_b.id, order_id)
    assert exc_info.value.status_code == 404

    with pytest.raises(HTTPException) as exc_info:
        await update_order_status(db_session, setup_tenant_b.id, order_id, SalesOrderStatus.PROCESSING, uuid.uuid4())
    assert exc_info.value.status_code == 404


async def test_order_management_same_status_transition(db_session: AsyncSession, setup_tenant_a: Tenant):
    cust_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust A", email="a@cust.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.PENDING,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-2026-000002", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    order = await update_order_status(db_session, setup_tenant_a.id, order_id, SalesOrderStatus.PENDING, uuid.uuid4())
    assert order.status == SalesOrderStatus.PENDING


async def test_order_management_invalid_status_transitions(db_session: AsyncSession, setup_tenant_a: Tenant):
    cust_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust A", email="a@cust.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.PENDING_PAYMENT,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-2026-000003", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        await update_order_status(db_session, setup_tenant_a.id, order_id, SalesOrderStatus.PACKED, uuid.uuid4())
    assert exc_info.value.status_code == 400
    assert "Invalid transition" in exc_info.value.detail


async def test_order_management_refund_prepaid_order(db_session: AsyncSession, setup_tenant_a: Tenant, mock_payment_provider):
    cust_id = uuid.uuid4()
    prod_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust A", email="a@cust.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Product).values(
            id=prod_id, tenant_id=setup_tenant_a.id, name="Prod A", price=10.00, stock_quantity=10,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.PROCESSING,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-2026-000004", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(InventoryTransaction).values(
            id=uuid.uuid4(), tenant_id=setup_tenant_a.id, product_id=prod_id, sales_order_id=order_id,
            transaction_type=TransactionType.OUT, quantity=2, created_at=datetime.now(timezone.utc)
        )
    )
    payment_id = uuid.uuid4()
    await db_session.execute(
        insert(Payment).values(
            id=payment_id, tenant_id=setup_tenant_a.id, sales_order_id=order_id, amount=10.00,
            provider=PaymentProvider.RAZORPAY, status=PaymentStatus.COMPLETED, provider_payment_id="pay_mock_123",
            metadata_json={"raw_response": {}}, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    with patch("app.services.payment_provider.get_payment_provider") as mock_get_provider:
        mock_prov = MagicMock()
        mock_get_provider.return_value = mock_prov
        mock_prov.refund_payment = AsyncMock(return_value={"provider_refund_id": "rfnd_123", "status": "processed"})

        order = await update_order_status(db_session, setup_tenant_a.id, order_id, SalesOrderStatus.CANCELLED, uuid.uuid4())
        
        assert order.status == SalesOrderStatus.CANCELLED
        mock_prov.refund_payment.assert_called_once_with(setup_tenant_a.id, "pay_mock_123", Decimal("10.00"))

        pmt = (await db_session.execute(select(Payment).where(Payment.id == payment_id))).scalar_one()
        assert pmt.status == PaymentStatus.REFUNDED
        assert pmt.metadata_json["refund_response"] == {"provider_refund_id": "rfnd_123", "status": "processed"}

        stmt_tx = select(InventoryTransaction).where(
            InventoryTransaction.sales_order_id == order_id,
            InventoryTransaction.transaction_type == TransactionType.IN
        )
        tx = (await db_session.execute(stmt_tx)).scalars().all()
        assert len(tx) == 1
        assert tx[0].quantity == 2


async def test_order_management_cancel_pending_payment(db_session: AsyncSession, setup_tenant_a: Tenant):
    cust_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust A", email="a@cust.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.PENDING_PAYMENT,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-2026-000005", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    payment_id = uuid.uuid4()
    await db_session.execute(
        insert(Payment).values(
            id=payment_id, tenant_id=setup_tenant_a.id, sales_order_id=order_id, amount=10.00,
            provider=PaymentProvider.RAZORPAY, status=PaymentStatus.PENDING, created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    order = await update_order_status(db_session, setup_tenant_a.id, order_id, SalesOrderStatus.CANCELLED, uuid.uuid4())
    assert order.status == SalesOrderStatus.CANCELLED

    pmt = (await db_session.execute(select(Payment).where(Payment.id == payment_id))).scalar_one()
    assert pmt.status == PaymentStatus.FAILED


async def test_order_management_transition_to_shipped_creates_shipment(db_session: AsyncSession, setup_tenant_a: Tenant):
    cust_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust A", email="a@cust.com", is_active=True, address="123 Test St",
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.PROCESSING,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-2026-000006", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    # Transition to PACKED first, then to SHIPPED
    await update_order_status(db_session, setup_tenant_a.id, order_id, SalesOrderStatus.PACKED, uuid.uuid4())
    order = await update_order_status(db_session, setup_tenant_a.id, order_id, SalesOrderStatus.SHIPPED, uuid.uuid4())
    assert order.status == SalesOrderStatus.SHIPPED

    # Verify Shipment and ShipmentEvent created
    stmt_ship = select(Shipment).where(Shipment.sales_order_id == order_id)
    shipment = (await db_session.execute(stmt_ship)).scalar_one()
    assert shipment.status == ShipmentStatus.LABEL_CREATED
    assert shipment.recipient_name == "Cust A"
    assert shipment.shipping_address == "123 Test St"

    stmt_event = select(ShipmentEvent).where(ShipmentEvent.shipment_id == shipment.id)
    event = (await db_session.execute(stmt_event)).scalar_one()
    assert event.status == ShipmentStatus.LABEL_CREATED


async def test_order_management_transition_to_delivered_completes_cod(db_session: AsyncSession, setup_tenant_a: Tenant):
    cust_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust A", email="a@cust.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.SHIPPED,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-2026-000007", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    # COD Payment
    payment_id = uuid.uuid4()
    await db_session.execute(
        insert(Payment).values(
            id=payment_id, tenant_id=setup_tenant_a.id, sales_order_id=order_id, amount=10.00,
            provider=PaymentProvider.COD, status=PaymentStatus.PENDING, created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
    )
    # Shipment
    shipment_id = uuid.uuid4()
    await db_session.execute(
        insert(Shipment).values(
            id=shipment_id, tenant_id=setup_tenant_a.id, sales_order_id=order_id, tracking_number="TRACK123",
            provider="custom", status=ShipmentStatus.IN_TRANSIT, recipient_name="Cust A", shipping_address="St",
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    # Transition to DELIVERED
    order = await update_order_status(db_session, setup_tenant_a.id, order_id, SalesOrderStatus.DELIVERED, uuid.uuid4())
    assert order.status == SalesOrderStatus.DELIVERED

    # Assert COD payment completes
    pmt = (await db_session.execute(select(Payment).where(Payment.id == payment_id))).scalar_one()
    assert pmt.status == PaymentStatus.COMPLETED
    assert pmt.payment_method == "cash"


async def test_order_management_list_orders_and_history(db_session: AsyncSession, setup_tenant_a: Tenant):
    cust_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust A", email="a@cust.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.PENDING,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-2026-000008", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    orders = await list_orders(db_session, setup_tenant_a.id, order_status=SalesOrderStatus.PENDING, customer_id=cust_id)
    assert len(orders) == 1

    history = await get_customer_order_history(db_session, setup_tenant_a.id, cust_id)
    assert len(history) == 1


# ---------------------------------------------------------
# sales_order_service.py Tests
# ---------------------------------------------------------

async def test_sales_order_create_missing_customer(db_session: AsyncSession, setup_tenant_a: Tenant):
    prod_id = uuid.uuid4()
    await db_session.execute(
        insert(Product).values(
            id=prod_id, tenant_id=setup_tenant_a.id, name="Prod", price=10.00, stock_quantity=10,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    data = SalesOrderCreate(
        customer_id=uuid.uuid4(),
        tax_amount=Decimal("0.0"),
        discount_amount=Decimal("0.0"),
        items=[SalesOrderItemCreate(product_id=prod_id, quantity=2, unit_price=Decimal("10.00"))]
    )

    with pytest.raises(HTTPException) as exc_info:
        await create_sales_order(db_session, setup_tenant_a.id, data, uuid.uuid4())
    assert exc_info.value.status_code == 400


async def test_sales_order_create_missing_product(db_session: AsyncSession, setup_tenant_a: Tenant):
    cust_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust", email="c@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    data = SalesOrderCreate(
        customer_id=cust_id,
        items=[SalesOrderItemCreate(product_id=uuid.uuid4(), quantity=2, unit_price=Decimal("10.00"))]
    )

    with pytest.raises(HTTPException) as exc_info:
        await create_sales_order(db_session, setup_tenant_a.id, data, uuid.uuid4())
    assert exc_info.value.status_code == 400


async def test_sales_order_create_cross_tenant_customer(db_session: AsyncSession, setup_tenant_a: Tenant, setup_tenant_b: Tenant):
    cust_b_id = uuid.uuid4()
    prod_a_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_b_id, tenant_id=setup_tenant_b.id, name="Cust B", email="b@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Product).values(
            id=prod_a_id, tenant_id=setup_tenant_a.id, name="Prod A", price=10.00, stock_quantity=10,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    data = SalesOrderCreate(
        customer_id=cust_b_id,
        items=[SalesOrderItemCreate(product_id=prod_a_id, quantity=2, unit_price=Decimal("10.00"))]
    )

    with pytest.raises(HTTPException) as exc_info:
        await create_sales_order(db_session, setup_tenant_a.id, data, uuid.uuid4())
    assert exc_info.value.status_code == 400


async def test_sales_order_create_cross_tenant_product(db_session: AsyncSession, setup_tenant_a: Tenant, setup_tenant_b: Tenant):
    cust_a_id = uuid.uuid4()
    prod_b_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_a_id, tenant_id=setup_tenant_a.id, name="Cust A", email="a@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Product).values(
            id=prod_b_id, tenant_id=setup_tenant_b.id, name="Prod B", price=10.00, stock_quantity=10,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    data = SalesOrderCreate(
        customer_id=cust_a_id,
        items=[SalesOrderItemCreate(product_id=prod_b_id, quantity=2, unit_price=Decimal("10.00"))]
    )

    with pytest.raises(HTTPException) as exc_info:
        await create_sales_order(db_session, setup_tenant_a.id, data, uuid.uuid4())
    assert exc_info.value.status_code == 400


async def test_sales_order_create_invalid_quantity_or_price(db_session: AsyncSession, setup_tenant_a: Tenant):
    cust_id = uuid.uuid4()
    prod_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust", email="c@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Product).values(
            id=prod_id, tenant_id=setup_tenant_a.id, name="Prod", price=10.00, stock_quantity=10,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    # 1. Invalid quantity in database model context (Pydantic protects it on API level, but we test service guards)
    # Simulate service validation for items
    class DummyItem:
        product_id = prod_id
        quantity = 0  # Invalid
        unit_price = Decimal("10.00")
        
    class DummyData:
        customer_id = cust_id
        items = [DummyItem()]
        tax_amount = Decimal("0.00")
        discount_amount = Decimal("0.00")

    with pytest.raises(HTTPException) as exc_info:
        await create_sales_order(db_session, setup_tenant_a.id, DummyData(), uuid.uuid4())
    assert exc_info.value.status_code == 400

    # 2. Invalid price
    DummyItem.quantity = 2
    DummyItem.unit_price = Decimal("-1.00")  # Invalid
    with pytest.raises(HTTPException) as exc_info:
        await create_sales_order(db_session, setup_tenant_a.id, DummyData(), uuid.uuid4())
    assert exc_info.value.status_code == 400


async def test_sales_order_create_negative_total(db_session: AsyncSession, setup_tenant_a: Tenant):
    cust_id = uuid.uuid4()
    prod_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust", email="c@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Product).values(
            id=prod_id, tenant_id=setup_tenant_a.id, name="Prod", price=10.00, stock_quantity=10,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    data = SalesOrderCreate(
        customer_id=cust_id,
        tax_amount=Decimal("0.0"),
        discount_amount=Decimal("50.00"),
        items=[SalesOrderItemCreate(product_id=prod_id, quantity=2, unit_price=Decimal("10.00"))]
    )

    with pytest.raises(HTTPException) as exc_info:
        await create_sales_order(db_session, setup_tenant_a.id, data, uuid.uuid4())
    assert exc_info.value.status_code == 400


async def test_sales_order_number_edge_cases(db_session: AsyncSession, setup_tenant_a: Tenant):
    cust_id = uuid.uuid4()
    prod_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust", email="c@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Product).values(
            id=prod_id, tenant_id=setup_tenant_a.id, name="Prod", price=10.00, stock_quantity=10,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    # Malformed existing sales order numbers
    await db_session.execute(
        insert(SalesOrder).values(
            id=uuid.uuid4(), tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.PENDING,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-ABC", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(SalesOrder).values(
            id=uuid.uuid4(), tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.PENDING,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    data = SalesOrderCreate(
        customer_id=cust_id,
        items=[SalesOrderItemCreate(product_id=prod_id, quantity=1, unit_price=Decimal("10.00"))]
    )

    so = await create_sales_order(db_session, setup_tenant_a.id, data, uuid.uuid4())
    assert so.order_number is not None


async def test_sales_order_complete_insufficient_stock(db_session: AsyncSession, setup_tenant_a: Tenant):
    cust_id = uuid.uuid4()
    prod_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust", email="c@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Product).values(
            id=prod_id, tenant_id=setup_tenant_a.id, name="Prod", price=10.00, stock_quantity=2,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.PENDING,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-2026-000006", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(SalesOrderItem).values(
            id=uuid.uuid4(), sales_order_id=order_id, product_id=prod_id, quantity=5, unit_price=Decimal("10.00")
        )
    )
    await db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        await complete_sales_order(db_session, setup_tenant_a.id, order_id, uuid.uuid4())
    assert exc_info.value.status_code == 400


async def test_sales_order_complete_invalid_status(db_session: AsyncSession, setup_tenant_a: Tenant):
    cust_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust", email="c@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.COMPLETED,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-2026-000007", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        await complete_sales_order(db_session, setup_tenant_a.id, order_id, uuid.uuid4())
    assert exc_info.value.status_code == 400


async def test_sales_order_cancel_invalid_status(db_session: AsyncSession, setup_tenant_a: Tenant):
    cust_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust", email="c@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.CANCELLED,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-2026-000008", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        await cancel_sales_order(db_session, setup_tenant_a.id, order_id, uuid.uuid4())
    assert exc_info.value.status_code == 400


async def test_sales_order_get_not_found(db_session: AsyncSession, setup_tenant_a: Tenant):
    with pytest.raises(HTTPException) as exc_info:
        await get_sales_order(db_session, setup_tenant_a.id, uuid.uuid4())
    assert exc_info.value.status_code == 404


# ---------------------------------------------------------
# purchase_order_service.py Tests
# ---------------------------------------------------------

async def test_purchase_order_create_missing_supplier(db_session: AsyncSession, setup_tenant_a: Tenant):
    prod_id = uuid.uuid4()
    await db_session.execute(
        insert(Product).values(
            id=prod_id, tenant_id=setup_tenant_a.id, name="Prod", price=10.00, stock_quantity=10,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    data = PurchaseOrderCreate(
        supplier_id=uuid.uuid4(),
        items=[PurchaseOrderItemCreate(product_id=prod_id, quantity=2, unit_price=Decimal("10.00"))]
    )

    with pytest.raises(HTTPException) as exc_info:
        await create_purchase_order(db_session, setup_tenant_a.id, data, uuid.uuid4())
    assert exc_info.value.status_code == 400


async def test_purchase_order_create_cross_tenant_supplier(db_session: AsyncSession, setup_tenant_a: Tenant, setup_tenant_b: Tenant):
    supp_b_id = uuid.uuid4()
    prod_a_id = uuid.uuid4()
    await db_session.execute(
        insert(Supplier).values(
            id=supp_b_id, tenant_id=setup_tenant_b.id, name="Supplier B", is_verified=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Product).values(
            id=prod_a_id, tenant_id=setup_tenant_a.id, name="Product A", price=10.00, stock_quantity=10,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    data = PurchaseOrderCreate(
        supplier_id=supp_b_id,
        items=[PurchaseOrderItemCreate(product_id=prod_a_id, quantity=2, unit_price=Decimal("10.00"))]
    )

    with pytest.raises(HTTPException) as exc_info:
        await create_purchase_order(db_session, setup_tenant_a.id, data, uuid.uuid4())
    assert exc_info.value.status_code == 400


async def test_purchase_order_create_cross_tenant_product(db_session: AsyncSession, setup_tenant_a: Tenant, setup_tenant_b: Tenant):
    supp_a_id = uuid.uuid4()
    prod_b_id = uuid.uuid4()
    await db_session.execute(
        insert(Supplier).values(
            id=supp_a_id, tenant_id=setup_tenant_a.id, name="Supplier A", is_verified=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Product).values(
            id=prod_b_id, tenant_id=setup_tenant_b.id, name="Product B", price=10.00, stock_quantity=10,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    data = PurchaseOrderCreate(
        supplier_id=supp_a_id,
        items=[PurchaseOrderItemCreate(product_id=prod_b_id, quantity=2, unit_price=Decimal("10.00"))]
    )

    with pytest.raises(HTTPException) as exc_info:
        await create_purchase_order(db_session, setup_tenant_a.id, data, uuid.uuid4())
    assert exc_info.value.status_code == 400


async def test_purchase_order_create_invalid_quantity_or_price(db_session: AsyncSession, setup_tenant_a: Tenant):
    supp_id = uuid.uuid4()
    prod_id = uuid.uuid4()
    await db_session.execute(
        insert(Supplier).values(
            id=supp_id, tenant_id=setup_tenant_a.id, name="Supplier", is_verified=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Product).values(
            id=prod_id, tenant_id=setup_tenant_a.id, name="Product", price=10.00, stock_quantity=10,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    class DummyItem:
        product_id = prod_id
        quantity = -5  # Invalid
        unit_price = Decimal("10.00")
        
    class DummyData:
        supplier_id = supp_id
        items = [DummyItem()]

    with pytest.raises(HTTPException) as exc_info:
        await create_purchase_order(db_session, setup_tenant_a.id, DummyData(), uuid.uuid4())
    assert exc_info.value.status_code == 400


async def test_purchase_order_number_edge_cases(db_session: AsyncSession, setup_tenant_a: Tenant):
    supp_id = uuid.uuid4()
    prod_id = uuid.uuid4()
    await db_session.execute(
        insert(Supplier).values(
            id=supp_id, tenant_id=setup_tenant_a.id, name="Supplier", is_verified=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Product).values(
            id=prod_id, tenant_id=setup_tenant_a.id, name="Prod", price=10.00, stock_quantity=10,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(PurchaseOrder).values(
            id=uuid.uuid4(), tenant_id=setup_tenant_a.id, supplier_id=supp_id, status=PurchaseOrderStatus.PENDING,
            total_amount=10.00, po_number="PO-XYZ", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(PurchaseOrder).values(
            id=uuid.uuid4(), tenant_id=setup_tenant_a.id, supplier_id=supp_id, status=PurchaseOrderStatus.PENDING,
            total_amount=10.00, po_number="PO-", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    data = PurchaseOrderCreate(
        supplier_id=supp_id,
        items=[PurchaseOrderItemCreate(product_id=prod_id, quantity=1, unit_price=Decimal("10.00"))]
    )

    po = await create_purchase_order(db_session, setup_tenant_a.id, data, uuid.uuid4())
    assert po.po_number is not None


async def test_purchase_order_receive_invalid_status(db_session: AsyncSession, setup_tenant_a: Tenant):
    supp_id = uuid.uuid4()
    await db_session.execute(
        insert(Supplier).values(
            id=supp_id, tenant_id=setup_tenant_a.id, name="Supplier", is_verified=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    po_id = uuid.uuid4()
    await db_session.execute(
        insert(PurchaseOrder).values(
            id=po_id, tenant_id=setup_tenant_a.id, supplier_id=supp_id, status=PurchaseOrderStatus.RECEIVED,
            total_amount=10.00, po_number="PO-2026-000001", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        await receive_purchase_order(db_session, setup_tenant_a.id, po_id, uuid.uuid4())
    assert exc_info.value.status_code == 400


async def test_purchase_order_receive_missing_product(db_session: AsyncSession, setup_tenant_a: Tenant):
    # Temporarily disable foreign keys to allow inserting PurchaseOrderItem pointing to a non-existent product ID
    await db_session.execute(text("PRAGMA foreign_keys=OFF"))
    supp_id = uuid.uuid4()
    await db_session.execute(
        insert(Supplier).values(
            id=supp_id, tenant_id=setup_tenant_a.id, name="Supplier", is_verified=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    po_id = uuid.uuid4()
    await db_session.execute(
        insert(PurchaseOrder).values(
            id=po_id, tenant_id=setup_tenant_a.id, supplier_id=supp_id, status=PurchaseOrderStatus.PENDING,
            total_amount=10.00, po_number="PO-2026-000002", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(PurchaseOrderItem).values(
            id=uuid.uuid4(), purchase_order_id=po_id, product_id=uuid.uuid4(), quantity=2, unit_price=Decimal("5.00")
        )
    )
    await db_session.commit()
    # Re-enable foreign keys
    await db_session.execute(text("PRAGMA foreign_keys=ON"))

    with pytest.raises(HTTPException) as exc_info:
        await receive_purchase_order(db_session, setup_tenant_a.id, po_id, uuid.uuid4())
    assert exc_info.value.status_code == 404


async def test_purchase_order_receive_success(db_session: AsyncSession, setup_tenant_a: Tenant):
    from app.models.user import User
    from app.models.enums import UserRole
    
    staff_user_id = uuid.uuid4()
    # Create an active STAFF user for setup_tenant_a so they receive notifications
    await db_session.execute(
        insert(User).values(
            id=staff_user_id, tenant_id=setup_tenant_a.id, full_name="Staff A",
            email="staff@tenant.com", hashed_password="hashedpassword123",
            role=UserRole.STAFF, is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    
    supp_id = uuid.uuid4()
    prod_id = uuid.uuid4()
    await db_session.execute(
        insert(Supplier).values(
            id=supp_id, tenant_id=setup_tenant_a.id, name="Supplier", is_verified=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Product).values(
            id=prod_id, tenant_id=setup_tenant_a.id, name="Product", price=10.00, stock_quantity=10,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    po_id = uuid.uuid4()
    await db_session.execute(
        insert(PurchaseOrder).values(
            id=po_id, tenant_id=setup_tenant_a.id, supplier_id=supp_id, status=PurchaseOrderStatus.PENDING,
            total_amount=150.00, po_number="PO-2026-000004", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(PurchaseOrderItem).values(
            id=uuid.uuid4(), purchase_order_id=po_id, product_id=prod_id, quantity=15, unit_price=Decimal("10.00")
        )
    )
    await db_session.commit()

    from app.services.notification_service import NotificationService
    with patch("app.services.notification_service.NotificationService.trigger_staff_notification", wraps=NotificationService.trigger_staff_notification) as mock_trigger:
        # Receive PO
        po = await receive_purchase_order(db_session, setup_tenant_a.id, po_id, staff_user_id)
        
        # Verify notification service invocation
        mock_trigger.assert_called_once()
        called_kwargs = mock_trigger.call_args[1]
        assert called_kwargs["tenant_id"] == setup_tenant_a.id
        assert called_kwargs["notification_type"] == NotificationType.PURCHASE_ORDER_RECEIVED
        assert called_kwargs["placeholders"]["po_number"] == "PO-2026-000004"
        assert called_kwargs["placeholders"]["amount"] == "150.00"
        assert called_kwargs["related_entity_id"] == po_id

    assert po.status == PurchaseOrderStatus.RECEIVED
    assert po.received_at is not None

    # Check stock incremented (10 + 15 = 25)
    stmt_prod = select(Product).where(Product.id == prod_id)
    product = (await db_session.execute(stmt_prod)).scalar_one()
    assert product.stock_quantity == 25

    # Check IN Transaction created
    stmt_tx = select(InventoryTransaction).where(
        InventoryTransaction.purchase_order_id == po_id,
        InventoryTransaction.transaction_type == TransactionType.IN
    )
    tx = (await db_session.execute(stmt_tx)).scalar_one()
    assert tx.quantity == 15

    # Verify notification created in database and payload correctness
    stmt_notif = select(Notification).where(
        Notification.tenant_id == setup_tenant_a.id,
        Notification.notification_type == NotificationType.PURCHASE_ORDER_RECEIVED
    )
    notif = (await db_session.execute(stmt_notif)).scalar_one()
    assert notif.status in (NotificationStatus.PENDING, NotificationStatus.SENT)
    assert "PO-2026-000004" in notif.message


async def test_purchase_order_cancel_invalid_status(db_session: AsyncSession, setup_tenant_a: Tenant):
    supp_id = uuid.uuid4()
    po_id = uuid.uuid4()
    await db_session.execute(
        insert(Supplier).values(
            id=supp_id, tenant_id=setup_tenant_a.id, name="Supplier", is_verified=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(PurchaseOrder).values(
            id=po_id, tenant_id=setup_tenant_a.id, supplier_id=supp_id, status=PurchaseOrderStatus.CANCELLED,
            total_amount=10.00, po_number="PO-2026-000003", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    with pytest.raises(HTTPException) as exc_info:
        await cancel_purchase_order(db_session, setup_tenant_a.id, po_id, uuid.uuid4())
    assert exc_info.value.status_code == 400


async def test_purchase_order_get_not_found(db_session: AsyncSession, setup_tenant_a: Tenant):
    with pytest.raises(HTTPException) as exc_info:
        await get_purchase_order(db_session, setup_tenant_a.id, uuid.uuid4())
    assert exc_info.value.status_code == 404


# ---------------------------------------------------------
# dashboard_service.py Tests (Enhancement 3)
# ---------------------------------------------------------

async def test_dashboard_empty_dataset(db_session: AsyncSession, setup_tenant_a: Tenant):
    summary = await get_dashboard_summary(db_session, setup_tenant_a.id)
    kpis = summary.kpis
    # total_orders == 0
    assert kpis.orders_today == 0
    assert kpis.pending_sales_orders == 0
    assert kpis.processing_orders == 0
    assert kpis.shipped_orders == 0
    assert kpis.delivered_orders == 0
    # total_revenue == 0
    assert kpis.total_revenue == Decimal("0.00")
    assert kpis.monthly_revenue == Decimal("0.00")
    assert kpis.today_revenue == Decimal("0.00")
    # pending_orders == 0
    assert kpis.pending_sales_orders == 0
    assert kpis.pending_purchase_orders == 0
    # low_stock_alerts == 0
    assert kpis.low_stock_count == 0
    assert kpis.open_alert_count == 0
    assert kpis.critical_alert_count == 0
    assert kpis.out_of_stock_count == 0
    # Other metrics
    assert kpis.total_products == 0
    assert kpis.inventory_value == Decimal("0.00")
    assert kpis.total_customers == 0
    assert kpis.total_suppliers == 0


async def test_dashboard_single_tenant_dataset(db_session: AsyncSession, setup_tenant_a: Tenant):
    # Setup single tenant dataset
    prod1_id = uuid.uuid4()
    prod2_id = uuid.uuid4()
    prod3_id = uuid.uuid4()
    await db_session.execute(
        insert(Product).values(
            id=prod1_id, tenant_id=setup_tenant_a.id, name="Prod 1", price=Decimal("10.00"), stock_quantity=5,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Product).values(
            id=prod2_id, tenant_id=setup_tenant_a.id, name="Prod 2", price=Decimal("20.00"), stock_quantity=15,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Product).values(
            id=prod3_id, tenant_id=setup_tenant_a.id, name="Prod 3", price=Decimal("15.00"), stock_quantity=20,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )

    cust1_id = uuid.uuid4()
    cust2_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust1_id, tenant_id=setup_tenant_a.id, name="Cust 1", email="c1@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Customer).values(
            id=cust2_id, tenant_id=setup_tenant_a.id, name="Cust 2", email="c2@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )

    supp_id = uuid.uuid4()
    await db_session.execute(
        insert(Supplier).values(
            id=supp_id, tenant_id=setup_tenant_a.id, name="Supplier 1", is_verified=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )

    order1_id = uuid.uuid4()
    order2_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order1_id, tenant_id=setup_tenant_a.id, customer_id=cust1_id, status=SalesOrderStatus.COMPLETED,
            subtotal_amount=Decimal("50.00"), tax_amount=Decimal("0.00"), discount_amount=Decimal("0.00"),
            total_amount=Decimal("50.00"), order_number="SO-1", completed_at=datetime.now(timezone.utc),
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(SalesOrder).values(
            id=order2_id, tenant_id=setup_tenant_a.id, customer_id=cust1_id, status=SalesOrderStatus.PENDING,
            subtotal_amount=Decimal("30.00"), tax_amount=Decimal("0.00"), discount_amount=Decimal("0.00"),
            total_amount=Decimal("30.00"), order_number="SO-2",
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )

    # Completed order has completed payment
    await db_session.execute(
        insert(Payment).values(
            id=uuid.uuid4(), tenant_id=setup_tenant_a.id, sales_order_id=order1_id, amount=Decimal("50.00"),
            provider=PaymentProvider.RAZORPAY, status=PaymentStatus.COMPLETED, provider_order_id="po_1",
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    summary = await get_dashboard_summary(db_session, setup_tenant_a.id)
    kpis = summary.kpis

    # KPI aggregation correctness
    assert kpis.total_products == 3
    # inventory_value == 5*10.00 + 15*20.00 + 20*15.00 = 50 + 300 + 300 = 650.00
    assert kpis.inventory_value == Decimal("650.00")
    assert kpis.total_customers == 2
    assert kpis.total_suppliers == 1
    assert kpis.low_stock_count == 1  # Prod 1 stock <= 10
    
    # Revenue calculations
    assert kpis.total_revenue == Decimal("50.00")
    assert kpis.monthly_revenue == Decimal("50.00")
    assert kpis.today_revenue == Decimal("50.00")

    # Order counts
    assert kpis.orders_today == 2
    assert kpis.pending_sales_orders == 1
    assert kpis.delivered_orders == 0


async def test_dashboard_multi_tenant_dataset(db_session: AsyncSession, setup_tenant_a: Tenant, setup_tenant_b: Tenant):
    # Setup tenant A items
    prod_a_id = uuid.uuid4()
    cust_a_id = uuid.uuid4()
    await db_session.execute(
        insert(Product).values(
            id=prod_a_id, tenant_id=setup_tenant_a.id, name="Prod A", price=Decimal("10.00"), stock_quantity=15,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Customer).values(
            id=cust_a_id, tenant_id=setup_tenant_a.id, name="Cust A", email="a@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_a_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_a_id, tenant_id=setup_tenant_a.id, customer_id=cust_a_id, status=SalesOrderStatus.COMPLETED,
            subtotal_amount=Decimal("40.00"), tax_amount=Decimal("0.00"), discount_amount=Decimal("0.00"),
            total_amount=Decimal("40.00"), order_number="SO-A-1", completed_at=datetime.now(timezone.utc),
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    # Completed payment for A
    await db_session.execute(
        insert(Payment).values(
            id=uuid.uuid4(), tenant_id=setup_tenant_a.id, sales_order_id=order_a_id, amount=Decimal("40.00"),
            provider=PaymentProvider.RAZORPAY, status=PaymentStatus.COMPLETED, provider_order_id="po_a",
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    # Alert for A
    alert_a_id = uuid.uuid4()
    await db_session.execute(
        insert(Alert).values(
            id=alert_a_id, tenant_id=setup_tenant_a.id, entity_id=prod_a_id, entity_type="product",
            alert_type=AlertType.LOW_STOCK, severity=AlertSeverity.CRITICAL, status=AlertStatus.OPEN,
            message="Alert A", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    # Audit log for A
    await db_session.execute(
        insert(AuditLog).values(
            id=uuid.uuid4(), tenant_id=setup_tenant_a.id, user_id=None, action="audit_a",
            entity_type="product", entity_id=prod_a_id, details={}, created_at=datetime.now(timezone.utc)
        )
    )

    # Setup tenant B items
    prod_b_id = uuid.uuid4()
    cust_b_id = uuid.uuid4()
    await db_session.execute(
        insert(Product).values(
            id=prod_b_id, tenant_id=setup_tenant_b.id, name="Prod B", price=Decimal("100.00"), stock_quantity=5,
            reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Customer).values(
            id=cust_b_id, tenant_id=setup_tenant_b.id, name="Cust B", email="b@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_b_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_b_id, tenant_id=setup_tenant_b.id, customer_id=cust_b_id, status=SalesOrderStatus.COMPLETED,
            subtotal_amount=Decimal("100.00"), tax_amount=Decimal("0.00"), discount_amount=Decimal("0.00"),
            total_amount=Decimal("100.00"), order_number="SO-B-1", completed_at=datetime.now(timezone.utc),
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    # Completed payment for B
    await db_session.execute(
        insert(Payment).values(
            id=uuid.uuid4(), tenant_id=setup_tenant_b.id, sales_order_id=order_b_id, amount=Decimal("100.00"),
            provider=PaymentProvider.RAZORPAY, status=PaymentStatus.COMPLETED, provider_order_id="po_b",
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    # Get Tenant A Summary and assert Tenant B isolation
    summary_a = await get_dashboard_summary(db_session, setup_tenant_a.id)
    kpis_a = summary_a.kpis
    assert kpis_a.total_products == 1  # Only Prod A
    assert kpis_a.total_revenue == Decimal("40.00")  # Tenant A only
    assert kpis_a.open_alert_count == 1  # Alert counts are tenant isolated
    assert len(summary_a.recent_activity) == 1  # Recent activities are tenant isolated
    assert summary_a.recent_activity[0].action == "audit_a"

    # Get Tenant B Summary and assert Tenant A isolation
    summary_b = await get_dashboard_summary(db_session, setup_tenant_b.id)
    kpis_b = summary_b.kpis
    assert kpis_b.total_products == 1  # Only Prod B
    assert kpis_b.total_revenue == Decimal("100.00")  # Tenant B only
    assert kpis_b.open_alert_count == 0  # No Alert A in B
    assert len(summary_b.recent_activity) == 0


async def test_dashboard_large_dataset_scenario(db_session: AsyncSession, setup_tenant_a: Tenant):
    # Create large dataset for Tenant A
    # 50 products: each price 5.00, stock 10. Expected inventory_value = 2500.00
    for i in range(50):
        await db_session.execute(
            insert(Product).values(
                id=uuid.uuid4(), tenant_id=setup_tenant_a.id, name=f"Product {i}", price=Decimal("5.00"), stock_quantity=10,
                reorder_level=2, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
            )
        )

    # 25 customers
    cust_id = uuid.uuid4()
    for i in range(25):
        c_id = uuid.uuid4()
        if i == 0:
            cust_id = c_id
        await db_session.execute(
            insert(Customer).values(
                id=c_id, tenant_id=setup_tenant_a.id, name=f"Cust {i}", email=f"c_{i}@test.com", is_active=True,
                created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
            )
        )

    # 10 completed orders, each with total_amount 100.00. Expected total_revenue = 1000.00
    for i in range(10):
        order_id = uuid.uuid4()
        await db_session.execute(
            insert(SalesOrder).values(
                id=order_id, tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.COMPLETED,
                subtotal_amount=Decimal("100.00"), tax_amount=Decimal("0.00"), discount_amount=Decimal("0.00"),
                total_amount=Decimal("100.00"), order_number=f"SO-L-{i}", completed_at=datetime.now(timezone.utc),
                created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
            )
        )
        await db_session.execute(
            insert(Payment).values(
                id=uuid.uuid4(), tenant_id=setup_tenant_a.id, sales_order_id=order_id, amount=Decimal("100.00"),
                provider=PaymentProvider.RAZORPAY, status=PaymentStatus.COMPLETED, provider_order_id=f"po_l_{i}",
                created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
            )
        )

    await db_session.commit()

    summary = await get_dashboard_summary(db_session, setup_tenant_a.id)
    kpis = summary.kpis

    # Verify KPI aggregation is correct and summary values remain accurate
    assert kpis.total_products == 50
    assert kpis.inventory_value == Decimal("2500.00")
    assert kpis.total_customers == 25
    assert kpis.total_revenue == Decimal("1000.00")
    assert kpis.low_stock_count == 50  # All stocks are 10 <= 10
    assert kpis.orders_today == 10



# ---------------------------------------------------------
# api/v1/payments.py Tests
# ---------------------------------------------------------

async def test_payments_verify_payment_not_found(client: AsyncClient, auth_headers_a: dict):
    res = await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_missing",
            "razorpay_payment_id": "pay_123",
            "razorpay_signature": "sig_123",
        },
        headers=auth_headers_a
    )
    assert res.status_code == 404
    assert "Payment record not found" in res.json()["detail"]


async def test_payments_verify_payment_already_completed(client: AsyncClient, auth_headers_a: dict, db_session: AsyncSession, setup_tenant_a: Tenant):
    cust_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust", email="c@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.PROCESSING,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-2026-000009", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    payment_id = uuid.uuid4()
    await db_session.execute(
        insert(Payment).values(
            id=payment_id, tenant_id=setup_tenant_a.id, sales_order_id=order_id, amount=10.00,
            provider=PaymentProvider.RAZORPAY, status=PaymentStatus.COMPLETED, provider_order_id="order_completed_123",
            provider_payment_id="pay_123", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    res = await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_completed_123",
            "razorpay_payment_id": "pay_123",
            "razorpay_signature": "sig_123",
        },
        headers=auth_headers_a
    )
    assert res.status_code == 200
    assert res.json()["status"] == "completed"


async def test_payments_verify_payment_cross_tenant(client: AsyncClient, auth_headers_a: dict, db_session: AsyncSession, setup_tenant_b: Tenant):
    cust_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_b.id, name="Cust", email="c@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant_b.id, customer_id=cust_id, status=SalesOrderStatus.PENDING_PAYMENT,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-B-10", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.execute(
        insert(Payment).values(
            id=uuid.uuid4(), tenant_id=setup_tenant_b.id, sales_order_id=order_id, amount=10.00,
            provider=PaymentProvider.RAZORPAY, status=PaymentStatus.PENDING, provider_order_id="order_b_123",
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    res = await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_b_123",
            "razorpay_payment_id": "pay_123",
            "razorpay_signature": "sig_123",
        },
        headers=auth_headers_a
    )
    assert res.status_code == 404
    assert "Payment record not found" in res.json()["detail"]


async def test_payments_verify_payment_signature_failure(client: AsyncClient, auth_headers_a: dict, db_session: AsyncSession, setup_tenant_a: Tenant, mock_payment_provider):
    cust_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust", email="c@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.PENDING_PAYMENT,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-2026-000010", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    payment_id = uuid.uuid4()
    await db_session.execute(
        insert(Payment).values(
            id=payment_id, tenant_id=setup_tenant_a.id, sales_order_id=order_id, amount=10.00,
            provider=PaymentProvider.RAZORPAY, status=PaymentStatus.PENDING, provider_order_id="order_fail_123",
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    mock_payment_provider.verify_payment.return_value = False

    res = await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": "order_fail_123",
            "razorpay_payment_id": "pay_123",
            "razorpay_signature": "sig_fail_123",
        },
        headers=auth_headers_a
    )
    assert res.status_code == 400
    assert "Payment verification failed" in res.json()["detail"]

    pmt = (await db_session.execute(select(Payment).where(Payment.id == payment_id))).scalar_one()
    assert pmt.status == PaymentStatus.FAILED
    assert pmt.metadata_json["verification_response"]["error"] == "Signature verification failed"


async def test_payments_webhook_signature_required(client: AsyncClient, mock_payment_provider):
    with patch("app.api.v1.payments.settings") as mock_settings:
        mock_settings.RAZORPAY_ENABLED = True
        mock_settings.RATE_LIMIT_WEBHOOK_MAX = 1000
        mock_settings.RATE_LIMIT_WEBHOOK_WINDOW = 60

        res = await client.post(
            "/api/v1/payments/webhook",
            json={"event": "payment.captured", "payload": {}}
        )
        assert res.status_code == 400
        assert "Missing X-Razorpay-Signature header" in res.json()["detail"]


async def test_payments_webhook_invalid_json(client: AsyncClient):
    res = await client.post(
        "/api/v1/payments/webhook",
        content="invalid json body"
    )
    assert res.status_code == 400
    assert "Invalid JSON body" in res.json()["detail"]


async def test_payments_webhook_signature_invalid(client: AsyncClient, mock_payment_provider):
    with patch("app.api.v1.payments.settings") as mock_settings:
        mock_settings.RAZORPAY_ENABLED = True
        mock_settings.RATE_LIMIT_WEBHOOK_MAX = 1000
        mock_settings.RATE_LIMIT_WEBHOOK_WINDOW = 60

        mock_payment_provider.verify_webhook_signature.return_value = False

        res = await client.post(
            "/api/v1/payments/webhook",
            json={"event": "payment.captured", "payload": {}},
            headers={"X-Razorpay-Signature": "invalid_sig"}
        )
        assert res.status_code == 400
        assert "Invalid webhook signature" in res.json()["detail"]


async def test_payments_webhook_idempotency(client: AsyncClient, db_session: AsyncSession, setup_tenant_a: Tenant, mock_payment_provider):
    cust_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust", email="c@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.PENDING_PAYMENT,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-2026-000011", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    payment_id = uuid.uuid4()
    await db_session.execute(
        insert(Payment).values(
            id=payment_id, tenant_id=setup_tenant_a.id, sales_order_id=order_id, amount=10.00,
            provider=PaymentProvider.RAZORPAY, status=PaymentStatus.PENDING, provider_order_id="order_webhook_123",
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    payload = {
        "id": "evt_capture_123",
        "event": "payment.captured",
        "payload": {
            "payment": {
                "entity": {
                    "id": "pay_mock_captured",
                    "order_id": "order_webhook_123",
                    "method": "card"
                }
            }
        }
    }

    res1 = await client.post(
        "/api/v1/payments/webhook",
        json=payload,
        headers={"X-Razorpay-Signature": "sig_mock123"}
    )
    assert res1.status_code == 200

    pmt = (await db_session.execute(select(Payment).where(Payment.id == payment_id))).scalar_one()
    assert pmt.status == PaymentStatus.COMPLETED
    assert len(pmt.metadata_json["webhook_events"]) == 1

    res2 = await client.post(
        "/api/v1/payments/webhook",
        json=payload,
        headers={"X-Razorpay-Signature": "sig_mock123"}
    )
    assert res2.status_code == 200
    await db_session.refresh(pmt)
    assert len(pmt.metadata_json["webhook_events"]) == 1


async def test_payments_webhook_payment_failed_and_refund(client: AsyncClient, db_session: AsyncSession, setup_tenant_a: Tenant, mock_payment_provider):
    cust_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=cust_id, tenant_id=setup_tenant_a.id, name="Cust", email="c@test.com", is_active=True,
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    order_id = uuid.uuid4()
    await db_session.execute(
        insert(SalesOrder).values(
            id=order_id, tenant_id=setup_tenant_a.id, customer_id=cust_id, status=SalesOrderStatus.PENDING_PAYMENT,
            subtotal_amount=10.00, tax_amount=0.0, discount_amount=0.0, total_amount=10.00,
            order_number="SO-2026-000012", created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    payment_id = uuid.uuid4()
    await db_session.execute(
        insert(Payment).values(
            id=payment_id, tenant_id=setup_tenant_a.id, sales_order_id=order_id, amount=10.00,
            provider=PaymentProvider.RAZORPAY, status=PaymentStatus.PENDING, provider_order_id="order_webhook_fail",
            created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    payload_failed = {
        "id": "evt_fail_123",
        "event": "payment.failed",
        "payload": {
            "payment": {
                "entity": {
                    "id": "pay_failed_456",
                    "order_id": "order_webhook_fail"
                }
            }
        }
    }
    res_fail = await client.post("/api/v1/payments/webhook", json=payload_failed, headers={"X-Razorpay-Signature": "sig"})
    assert res_fail.status_code == 200

    pmt = (await db_session.execute(select(Payment).where(Payment.id == payment_id))).scalar_one()
    assert pmt.status == PaymentStatus.FAILED

    pmt.status = PaymentStatus.COMPLETED
    pmt.provider_payment_id = "pay_completed_456"
    from sqlalchemy import update
    await db_session.execute(
        update(SalesOrder).where(SalesOrder.id == order_id).values(status=SalesOrderStatus.PROCESSING)
    )
    await db_session.commit()

    payload_refund = {
        "id": "evt_refund_123",
        "event": "refund.processed",
        "payload": {
            "refund": {
                "entity": {
                    "id": "rfnd_processed_123",
                    "payment_id": "pay_completed_456",
                    "amount": 1000
                }
            }
        }
    }
    res_rfnd = await client.post("/api/v1/payments/webhook", json=payload_refund, headers={"X-Razorpay-Signature": "sig"})
    assert res_rfnd.status_code == 200

    await db_session.refresh(pmt)
    assert pmt.status == PaymentStatus.REFUNDED
