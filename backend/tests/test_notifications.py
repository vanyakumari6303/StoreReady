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
from app.models.shipment import Shipment
from app.models.notification import Notification, TenantNotificationSettings
from app.models.enums import (
    SalesOrderStatus, PaymentStatus, PaymentProvider,
    ShipmentStatus, CourierProvider, NotificationChannel,
    NotificationStatus, NotificationType, PurchaseOrderStatus
)
from app.services.notification_service import email_provider, sms_provider, whatsapp_provider, WhatsAppCloudProvider, get_whatsapp_provider
from app.services.alert_service import AlertService
from app.core.config import settings

import pytest_asyncio

pytestmark = pytest.mark.asyncio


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
async def setup_tenant(db_session) -> Tenant:
    unique_id = uuid.uuid4().hex[:6]
    tenant = Tenant(
        name=f"Notification Business {unique_id}",
        slug=f"notif-business-{unique_id}",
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
        "full_name": "Notif Owner",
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
async def customer_headers(client: AsyncClient, setup_tenant: Tenant, auth_headers: dict, db_session) -> dict:
    unique_id = uuid.uuid4().hex[:6]
    headers = {"X-Tenant-ID": str(setup_tenant.id)}
    
    # Create Customer
    customer_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=customer_id, tenant_id=setup_tenant.id, name="Notif Customer", email=f"cust_{unique_id}@example.com",
            phone="+919999999999", is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    # Register customer user
    reg_payload = {
        "email": f"cust_{unique_id}@example.com",
        "password": "StrongPassword123",
        "full_name": "Notif Customer",
    }
    await client.post(f"/api/v1/customers/{customer_id}/portal-access", json=reg_payload, headers=auth_headers)
    
    # Login
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": reg_payload["email"], "password": reg_payload["password"]},
        headers=headers,
    )
    token = login_res.json()["access_token"]
    return {
        "X-Tenant-ID": str(setup_tenant.id),
        "Authorization": f"Bearer {token}",
        "customer_id": customer_id
    }


@pytest_asyncio.fixture
async def setup_data(db_session, setup_tenant: Tenant):
    tenant_id = setup_tenant.id
    product_id = uuid.uuid4()
    customer_id = uuid.uuid4()

    # Create Product
    await db_session.execute(
        insert(Product).values(
            id=product_id, tenant_id=tenant_id, name="Magic Box", price=50.0,
            stock_quantity=10, reorder_level=5, is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    
    # Create Customer
    await db_session.execute(
        insert(Customer).values(
            id=customer_id, tenant_id=tenant_id, name="Test Customer", email="tcust@example.com",
            phone="+918888888888", is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )

    await db_session.commit()
    return tenant_id, product_id, customer_id


async def test_notification_creation_and_preferences(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, _, _ = setup_data
    from app.services.notification_service import NotificationService

    # 1. Verify standard creation and send
    email_notif = await NotificationService.send_email(
        db_session, tenant_id, "recipient@test.com", "Test Subject", "Test Body", NotificationType.ORDER_CREATED
    )
    assert email_notif is not None
    assert email_notif.status == NotificationStatus.SENT
    assert email_notif.recipient == "recipient@test.com"
    assert email_notif.channel == NotificationChannel.EMAIL

    # 2. Disable Email channel for the Tenant and verify it skips sending
    settings_res = await db_session.execute(
        select(TenantNotificationSettings).where(TenantNotificationSettings.tenant_id == tenant_id)
    )
    settings = settings_res.scalar_one_or_none()
    if not settings:
        settings = TenantNotificationSettings(
            tenant_id=tenant_id,
            email_enabled=False,
            sms_enabled=True,
            whatsapp_enabled=True
        )
        db_session.add(settings)
    else:
        settings.email_enabled = False
    await db_session.commit()

    email_notif_disabled = await NotificationService.send_email(
        db_session, tenant_id, "recipient@test.com", "Test Subject", "Test Body", NotificationType.ORDER_CREATED
    )
    assert email_notif_disabled is None


async def test_provider_failure_and_retries(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, _, _ = setup_data
    from app.services.notification_service import NotificationService

    # 1. Trigger simulated failure using _fail recipient
    notif = await NotificationService.send_email(
        db_session, tenant_id, "recipient_fail@test.com", "Fail Test", "Hello", NotificationType.ORDER_CREATED
    )
    assert notif is not None
    assert notif.status == NotificationStatus.FAILED
    assert notif.provider_response["status"] == "failed"

    # Retry should still fail since recipient still has _fail
    retried = await NotificationService.retry_failed_notifications(db_session, tenant_id)
    assert retried == 0

    # 2. Toggle provider-wide fail_all
    email_provider.fail_all = True
    notif2 = await NotificationService.send_email(
        db_session, tenant_id, "normal_recipient@test.com", "Fail All Test", "Hello", NotificationType.ORDER_CREATED
    )
    assert notif2 is not None
    assert notif2.status == NotificationStatus.FAILED

    # Toggle fail_all off, execute retry, verify transitions to SENT
    email_provider.fail_all = False
    retried_count = await NotificationService.retry_failed_notifications(db_session, tenant_id)
    assert retried_count == 1

    await db_session.refresh(notif2)
    assert notif2.status == NotificationStatus.SENT
    assert notif2.provider_response["status"] == "success"


async def test_order_and_payment_notification_events(client: AsyncClient, auth_headers: dict, setup_data, db_session, mock_razorpay):
    tenant_id, product_id, customer_id = setup_data

    # Add to cart
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    
    # Checkout (triggers ORDER_CREATED & PAYMENT_INITIATED)
    checkout_res = await client.post(
        "/api/v1/cart/checkout",
        json={"customer_id": str(customer_id), "payment_provider": "razorpay"},
        headers=auth_headers
    )
    assert checkout_res.status_code == 200
    order_id = checkout_res.json()["sales_order"]["id"]
    razorpay_order_id = checkout_res.json()["razorpay_order_id"]

    db_session.expire_all()

    # Query notifications
    res = await db_session.execute(
        select(Notification).where(
            Notification.tenant_id == tenant_id,
            Notification.related_entity_type == "sales_order",
            Notification.related_entity_id == uuid.UUID(order_id)
        )
    )
    notifications = res.scalars().all()
    types = {n.notification_type for n in notifications}
    assert NotificationType.ORDER_CREATED in types
    assert NotificationType.PAYMENT_INITIATED in types

    # Verify Payment (triggers PAYMENT_COMPLETED)
    verify_res = await client.post(
        "/api/v1/payments/verify",
        json={
            "razorpay_order_id": razorpay_order_id,
            "razorpay_payment_id": "pay_test123",
            "razorpay_signature": "valid_signature"
        },
        headers=auth_headers
    )
    assert verify_res.status_code == 200

    db_session.expire_all()

    res2 = await db_session.execute(
        select(Notification).where(
            Notification.tenant_id == tenant_id,
            Notification.notification_type == NotificationType.PAYMENT_COMPLETED
        )
    )
    assert len(res2.scalars().all()) > 0


async def test_shipping_events_notifications(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, product_id, customer_id = setup_data

    # Create SalesOrder and Shipment directly/via mock
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    checkout_res = await client.post(
        "/api/v1/cart/checkout",
        json={"customer_id": str(customer_id), "payment_provider": "cod"},
        headers=auth_headers
    )
    order_id = checkout_res.json()["sales_order"]["id"]

    # Dispatch to SHIPPED (triggers ORDER_SHIPPED)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "processing"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "packed"}, headers=auth_headers)
    await client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "shipped"}, headers=auth_headers)

    db_session.expire_all()

    ship_res = await db_session.execute(select(Shipment).where(Shipment.sales_order_id == uuid.UUID(order_id)))
    shipment = ship_res.scalar_one()

    # Manual checkpoint: IN_TRANSIT (triggers SHIPMENT_DISPATCHED)
    await client.post(
        f"/api/v1/shipments/{shipment.id}/events",
        json={"status": "in_transit", "description": "Dispatched from warehouse"},
        headers=auth_headers
    )

    # Manual checkpoint: OUT_FOR_DELIVERY (triggers OUT_FOR_DELIVERY)
    await client.post(
        f"/api/v1/shipments/{shipment.id}/events",
        json={"status": "out_for_delivery", "description": "Out for delivery"},
        headers=auth_headers
    )

    # Manual checkpoint: DELIVERED (triggers ORDER_DELIVERED)
    await client.post(
        f"/api/v1/shipments/{shipment.id}/events",
        json={"status": "delivered", "description": "Package delivered"},
        headers=auth_headers
    )

    db_session.expire_all()

    # Verify notifications
    notif_res = await db_session.execute(
        select(Notification).where(
            Notification.tenant_id == tenant_id,
            Notification.related_entity_type == "sales_order",
            Notification.related_entity_id == uuid.UUID(order_id)
        )
    )
    notifications = notif_res.scalars().all()
    types = {n.notification_type for n in notifications}
    assert NotificationType.ORDER_SHIPPED in types
    assert NotificationType.SHIPMENT_DISPATCHED in types
    assert NotificationType.OUT_FOR_DELIVERY in types
    assert NotificationType.ORDER_DELIVERED in types


async def test_portal_access_notification(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, _, customer_id = setup_data

    # Grant portal access (triggers PORTAL_ACCESS_GRANTED)
    grant_res = await client.post(
        f"/api/v1/customers/{customer_id}/portal-access",
        json={"email": "cust_access@example.com", "password": "StrongPortalPassword1!"},
        headers=auth_headers
    )
    assert grant_res.status_code == 200

    db_session.expire_all()

    # Check notification exists
    notif_res = await db_session.execute(
        select(Notification).where(
            Notification.tenant_id == tenant_id,
            Notification.notification_type == NotificationType.PORTAL_ACCESS_GRANTED
        )
    )
    assert len(notif_res.scalars().all()) > 0


async def test_alert_and_po_notifications(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, product_id, _ = setup_data

    # 1. Low Stock alert generation
    prod_res = await db_session.execute(select(Product).where(Product.id == product_id))
    product = prod_res.scalar_one()
    product.stock_quantity = 3 # Below reorder level of 5
    await db_session.commit()

    await AlertService.generate_alerts_for_tenant(db_session, tenant_id)

    db_session.expire_all()

    # Verify LOW_STOCK notification was created
    notif_res = await db_session.execute(
        select(Notification).where(
            Notification.tenant_id == tenant_id,
            Notification.notification_type == NotificationType.LOW_STOCK
        )
    )
    assert len(notif_res.scalars().all()) > 0


async def test_dashboard_notification_kpis(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, _, _ = setup_data
    from app.services.notification_service import NotificationService

    # Send one successful, one failed
    await NotificationService.send_email(
        db_session, tenant_id, "ok@test.com", "Subject", "Body", NotificationType.ORDER_CREATED
    )
    await NotificationService.send_email(
        db_session, tenant_id, "ok_fail@test.com", "Subject", "Body", NotificationType.ORDER_CREATED
    )
    await db_session.commit()

    # Query Dashboard
    dash_res = await client.get("/api/v1/dashboard/", headers=auth_headers)
    assert dash_res.status_code == 200
    kpis = dash_res.json()["kpis"]
    assert kpis["notifications_sent"] == 1
    assert kpis["notifications_failed"] == 1


async def test_customer_portal_isolation(client: AsyncClient, auth_headers: dict, customer_headers: dict, setup_data, db_session):
    tenant_id, product_id, _ = setup_data
    customer_id = customer_headers["customer_id"]
    headers = customer_headers.copy()
    headers.pop("customer_id")

    # Place order for this customer
    await client.post("/api/v1/cart/items", json={"product_id": str(product_id), "quantity": 1}, headers=auth_headers)
    checkout_res = await client.post(
        "/api/v1/cart/checkout",
        json={"customer_id": str(customer_id), "payment_provider": "cod"},
        headers=auth_headers
    )
    order_id = checkout_res.json()["sales_order"]["id"]

    db_session.expire_all()

    # 1. Customer A requests their own notifications -> succeeds
    get_res = await client.get(f"/api/v1/customer-portal/orders/{order_id}/notifications", headers=headers)
    assert get_res.status_code == 200
    data = get_res.json()
    assert len(data) > 0

    # 2. Register another customer (Customer B)
    unique_id = uuid.uuid4().hex[:6]
    other_cust_id = uuid.uuid4()
    await db_session.execute(
        insert(Customer).values(
            id=other_cust_id, tenant_id=tenant_id, name="Other Customer", email=f"other_{unique_id}@example.com",
            is_active=True, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)
        )
    )
    await db_session.commit()

    reg_payload = {"email": f"other_{unique_id}@example.com", "password": "StrongPassword123", "full_name": "Other Customer"}
    await client.post(f"/api/v1/customers/{other_cust_id}/portal-access", json=reg_payload, headers=auth_headers)
    
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": reg_payload["email"], "password": reg_payload["password"]},
        headers={"X-Tenant-ID": str(tenant_id)},
    )
    other_token = login_res.json()["access_token"]
    other_headers = {
        "X-Tenant-ID": str(tenant_id),
        "Authorization": f"Bearer {other_token}",
    }

    # Customer B requests Customer A's order notifications -> should return 403 Forbidden
    bad_res = await client.get(f"/api/v1/customer-portal/orders/{order_id}/notifications", headers=other_headers)
    assert bad_res.status_code == 403


async def test_admin_rbac_and_tenant_isolation(client: AsyncClient, auth_headers: dict, customer_headers: dict, setup_data, db_session):
    tenant_id, _, _ = setup_data
    headers = customer_headers.copy()
    headers.pop("customer_id")

    # 1. Customer role tries to list notifications -> should return 403 Forbidden
    rbac_res = await client.get("/api/v1/notifications/", headers=headers)
    assert rbac_res.status_code == 403

    # 2. Multi-tenant isolation verification
    # Create Tenant B
    unique_id = uuid.uuid4().hex[:6]
    other_tenant = Tenant(name=f"B_{unique_id}", slug=f"b-{unique_id}")
    db_session.add(other_tenant)
    await db_session.commit()
    await db_session.refresh(other_tenant)

    # Register admin for Tenant B
    await client.post("/api/v1/auth/register", json={
        "email": f"owner_{unique_id}@example.com", "password": "StrongPassword123", "full_name": "B Owner"
    }, headers={"X-Tenant-ID": str(other_tenant.id)})
    
    login_res = await client.post("/api/v1/auth/login", json={
        "email": f"owner_{unique_id}@example.com", "password": "StrongPassword123"
    }, headers={"X-Tenant-ID": str(other_tenant.id)})
    
    tenant_b_headers = {
        "X-Tenant-ID": str(other_tenant.id),
        "Authorization": f"Bearer {login_res.json()['access_token']}"
    }

    # Send a notification under Tenant A
    from app.services.notification_service import NotificationService
    notif = await NotificationService.send_email(
        db_session, tenant_id, "recipient@test.com", "Subject", "Body", NotificationType.ORDER_CREATED
    )
    await db_session.commit()

    # Tenant B tries to query Tenant A's notification details -> should return 404
    detail_res = await client.get(f"/api/v1/notifications/{notif.id}", headers=tenant_b_headers)
    assert detail_res.status_code == 404


async def test_admin_api_endpoints_success(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, _, _ = setup_data
    from app.services.notification_service import NotificationService
    
    # 1. Create a notification to fetch/list
    notif = await NotificationService.send_email(
        db_session, tenant_id, "admin_test@test.com", "Admin subject", "Admin body", NotificationType.ORDER_CREATED
    )
    await db_session.commit()

    # 2. GET /api/v1/notifications/
    list_res = await client.get("/api/v1/notifications/", headers=auth_headers)
    assert list_res.status_code == 200
    list_data = list_res.json()
    assert len(list_data) > 0
    assert any(item["id"] == str(notif.id) for item in list_data)

    # 3. GET /api/v1/notifications/{id}
    get_res = await client.get(f"/api/v1/notifications/{notif.id}", headers=auth_headers)
    assert get_res.status_code == 200
    assert get_res.json()["recipient"] == "admin_test@test.com"

    # 4. POST /api/v1/notifications/retry-failed
    # Create a failed notification
    failed_notif = await NotificationService.send_email(
        db_session, tenant_id, "fail_recipient_fail@test.com", "Failed Subj", "Failed Msg", NotificationType.ORDER_CREATED
    )
    await db_session.commit()

    retry_res = await client.post("/api/v1/notifications/retry-failed", headers=auth_headers)
    assert retry_res.status_code == 200
    # it fails since recipient has _fail, so retried_count = 0
    assert retry_res.json()["retried_count"] == 0

    # Toggle fail_all on normal recipient to fail, then toggle off and retry via API
    from app.services.notification_service import email_provider
    email_provider.fail_all = True
    notif_fail = await NotificationService.send_email(
        db_session, tenant_id, "temp_normal@test.com", "Temp Fail", "Body", NotificationType.ORDER_CREATED
    )
    await db_session.commit()
    email_provider.fail_all = False

    retry_res2 = await client.post("/api/v1/notifications/retry-failed", headers=auth_headers)
    assert retry_res2.status_code == 200
    assert retry_res2.json()["retried_count"] >= 1


async def test_sms_whatsapp_providers_and_channels(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, _, _ = setup_data
    from app.services.notification_service import NotificationService, sms_provider, whatsapp_provider

    # 1. Test standard SMS creation and send
    sms_notif = await NotificationService.send_sms(
        db_session, tenant_id, "+123456789", "SMS Message", NotificationType.ORDER_SHIPPED
    )
    assert sms_notif is not None
    assert sms_notif.status == NotificationStatus.SENT

    # Test SMS failure
    sms_fail = await NotificationService.send_sms(
        db_session, tenant_id, "fail_phone_fail", "Failed SMS", NotificationType.ORDER_SHIPPED
    )
    assert sms_fail is not None
    assert sms_fail.status == NotificationStatus.FAILED

    # Test standard WhatsApp creation and send
    wa_notif = await NotificationService.send_whatsapp(
        db_session, tenant_id, "+123456789", "WhatsApp Message", NotificationType.ORDER_DELIVERED
    )
    assert wa_notif is not None
    assert wa_notif.status == NotificationStatus.SENT

    # Test WhatsApp failure
    wa_fail = await NotificationService.send_whatsapp(
        db_session, tenant_id, "fail_wa_fail", "Failed WA", NotificationType.ORDER_DELIVERED
    )
    assert wa_fail is not None
    assert wa_fail.status == NotificationStatus.FAILED

    # 2. Test settings disabling SMS and WhatsApp channels
    settings_res = await db_session.execute(
        select(TenantNotificationSettings).where(TenantNotificationSettings.tenant_id == tenant_id)
    )
    settings = settings_res.scalar_one_or_none()
    if not settings:
        settings = TenantNotificationSettings(
            tenant_id=tenant_id, email_enabled=True, sms_enabled=False, whatsapp_enabled=False
        )
        db_session.add(settings)
    else:
        settings.sms_enabled = False
        settings.whatsapp_enabled = False
    await db_session.commit()

    sms_disabled = await NotificationService.send_sms(
        db_session, tenant_id, "+123456789", "SMS Message", NotificationType.ORDER_SHIPPED
    )
    assert sms_disabled is None

    wa_disabled = await NotificationService.send_whatsapp(
        db_session, tenant_id, "+123456789", "WhatsApp Message", NotificationType.ORDER_DELIVERED
    )
    assert wa_disabled is None

    # Retry failed when channel is disabled should skip them
    settings.sms_enabled = True
    await db_session.commit()
    sms_provider.fail_all = True
    sms_to_fail = await NotificationService.send_sms(
        db_session, tenant_id, "+123456789", "SMS Message", NotificationType.ORDER_SHIPPED
    )
    await db_session.commit()
    sms_provider.fail_all = False
    
    settings.sms_enabled = False
    await db_session.commit()

    # retry should skip retry of sms_to_fail
    retried = await NotificationService.retry_failed_notifications(db_session, tenant_id)
    assert retried == 0

    # retry with SMS enabled and verify it retries successfully
    settings.sms_enabled = True
    await db_session.commit()
    
    retried_sms = await NotificationService.retry_failed_notifications(db_session, tenant_id)
    assert retried_sms == 1
    
    await db_session.refresh(sms_to_fail)
    assert sms_to_fail.status == NotificationStatus.SENT

    # WhatsApp failed notification
    settings.whatsapp_enabled = True
    await db_session.commit()
    whatsapp_provider.fail_all = True
    wa_temp = await NotificationService.send_whatsapp(
        db_session, tenant_id, "+123456789", "WhatsApp Message", NotificationType.ORDER_DELIVERED
    )
    await db_session.commit()
    
    whatsapp_provider.fail_all = False
    retried_wa = await NotificationService.retry_failed_notifications(db_session, tenant_id)
    assert retried_wa == 1
    
    await db_session.refresh(wa_temp)
    assert wa_temp.status == NotificationStatus.SENT


async def test_whatsapp_cloud_provider_mock(monkeypatch, setup_tenant, db_session):
    """Test WhatsApp Cloud Provider integration with mocked HTTP calls."""
    from app.services.notification_service import WhatsAppCloudProvider, get_whatsapp_provider
    from app.core.config import settings
    
    # Mock the settings
    monkeypatch.setattr(settings, "WHATSAPP_CLOUD_API_TOKEN", "test_token_123")
    monkeypatch.setattr(settings, "WHATSAPP_CLOUD_PHONE_NUMBER_ID", "123456789")
    monkeypatch.setattr(settings, "WHATSAPP_APP_SECRET", "test_secret")
    
    # Clear any cached provider
    import app.services.notification_service as ns
    ns.whatsapp_cloud_provider = None
    
    provider = get_whatsapp_provider()
    assert isinstance(provider, WhatsAppCloudProvider)
    assert provider.access_token == "test_token_123"
    assert provider.phone_number_id == "123456789"


async def test_whatsapp_cloud_send_text_message(monkeypatch, setup_tenant, db_session):
    """Test sending text message via WhatsApp Cloud API with mocked httpx."""
    from app.services.notification_service import WhatsAppCloudProvider
    import httpx
    
    # Mock httpx client
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {
        "messages": [{"id": "wamid.123456789"}]
    }
    mock_response.content = True
    
    async def mock_post(*args, **kwargs):
        return mock_response
    
    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)
    
    provider = WhatsAppCloudProvider(
        access_token="test_token",
        phone_number_id="123456789",
        app_secret="test_secret"
    )
    
    result = await provider.send_text_message("+919876543210", "Test message")
    
    assert result["status"] == "success"
    assert result["provider"] == "whatsapp_cloud"
    assert result["message_id"] == "wamid.123456789"


async def test_whatsapp_cloud_send_template_message(monkeypatch, setup_tenant, db_session):
    """Test sending template message via WhatsApp Cloud API with mocked httpx."""
    from app.services.notification_service import WhatsAppCloudProvider
    import httpx
    
    # Mock httpx client
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {
        "messages": [{"id": "wamid.template123"}]
    }
    mock_response.content = True
    
    async def mock_post(*args, **kwargs):
        return mock_response
    
    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)
    
    provider = WhatsAppCloudProvider(
        access_token="test_token",
        phone_number_id="123456789",
        app_secret="test_secret"
    )
    
    result = await provider.send_template_message(
        recipient="+919876543210",
        template_name="order_confirmation",
        language_code="en_US",
        components=[{"type": "body", "parameters": [{"type": "text", "text": "SO-123"}]}]
    )
    
    assert result["status"] == "success"
    assert result["provider"] == "whatsapp_cloud"
    assert result["message_id"] == "wamid.template123"


async def test_whatsapp_cloud_error_handling(monkeypatch, setup_tenant, db_session):
    """Test WhatsApp Cloud API error handling."""
    from app.services.notification_service import WhatsAppCloudProvider
    import httpx
    
    # Mock httpx client with error response
    mock_response = MagicMock()
    mock_response.status_code = 400
    mock_response.json.return_value = {
        "error": {
            "message": "Invalid parameter",
            "code": 100
        }
    }
    mock_response.content = True
    
    async def mock_post(*args, **kwargs):
        return mock_response
    
    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)
    
    provider = WhatsAppCloudProvider(
        access_token="test_token",
        phone_number_id="123456789",
        app_secret="test_secret"
    )
    
    result = await provider.send_text_message("+919876543210", "Test message")
    
    assert result["status"] == "failed"
    assert result["provider"] == "whatsapp_cloud"
    assert "Invalid parameter" in result["error"]


async def test_notification_service_uses_whatsapp_cloud_provider(monkeypatch, setup_tenant, db_session):
    """Test that NotificationService uses WhatsAppCloudProvider when configured."""
    from app.services.notification_service import NotificationService, get_whatsapp_provider, WhatsAppCloudProvider
    from app.core.config import settings
    import httpx
    
    # Mock settings to enable WhatsApp Cloud
    monkeypatch.setattr(settings, "WHATSAPP_CLOUD_API_TOKEN", "test_token_123")
    monkeypatch.setattr(settings, "WHATSAPP_CLOUD_PHONE_NUMBER_ID", "123456789")
    monkeypatch.setattr(settings, "WHATSAPP_APP_SECRET", "test_secret")
    
    # Clear cached provider
    import app.services.notification_service as ns
    ns.whatsapp_cloud_provider = None
    
    # Mock httpx
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {
        "messages": [{"id": "wamid.test123"}]
    }
    mock_response.content = True
    
    async def mock_post(*args, **kwargs):
        return mock_response
    
    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)
    
    # Verify provider is WhatsAppCloudProvider
    provider = get_whatsapp_provider()
    assert isinstance(provider, WhatsAppCloudProvider)
    
    # Send notification through service
    notif = await NotificationService.send_whatsapp(
        db=db_session,
        tenant_id=setup_tenant.id,
        recipient="+919876543210",
        message="Test order notification",
        notification_type=NotificationType.ORDER_CREATED
    )
    
    assert notif is not None
    assert notif.status == NotificationStatus.SENT
    assert notif.provider_response["provider"] == "whatsapp_cloud"
    assert notif.provider_response["message_id"] == "wamid.test123"


async def test_purchase_order_and_staff_notifications(client: AsyncClient, auth_headers: dict, setup_data, db_session):
    tenant_id, _, _ = setup_data
    from app.services.notification_service import NotificationService
    
    # 1. Trigger purchase order received
    from unittest.mock import MagicMock
    mock_po = MagicMock()
    mock_po.id = uuid.uuid4()
    mock_po.po_number = "PO-2026-0001"
    mock_po.supplier = MagicMock()
    mock_po.supplier.name = "Supplier Test"
    mock_po.total_amount = 500.0
    
    # Trigger staff notification for PURCHASE_ORDER_RECEIVED
    from app.models.user import User
    from app.models.enums import UserRole
    staff_user = User(
        tenant_id=tenant_id,
        email="staff@store.com",
        hashed_password="hashed_password",
        full_name="Staff Person",
        role=UserRole.STAFF,
        is_active=True
    )
    db_session.add(staff_user)
    await db_session.commit()

    placeholders = {
        "po_number": mock_po.po_number,
        "supplier_name": mock_po.supplier.name,
        "amount": str(mock_po.total_amount),
        "store_name": "StoreReady"
    }

    await NotificationService.trigger_staff_notification(
        db=db_session,
        tenant_id=tenant_id,
        notification_type=NotificationType.PURCHASE_ORDER_RECEIVED,
        placeholders=placeholders,
        related_entity_type="purchase_order",
        related_entity_id=mock_po.id
    )

    db_session.expire_all()
    res = await db_session.execute(
        select(Notification).where(
            Notification.tenant_id == tenant_id,
            Notification.recipient == "staff@store.com",
            Notification.notification_type == NotificationType.PURCHASE_ORDER_RECEIVED
        )
    )
    assert len(res.scalars().all()) > 0


async def test_trigger_order_notification_direct(db_session, setup_data, setup_tenant):
    tenant_id, product_id, customer_id = setup_data
    from app.services.notification_service import NotificationService
    
    # Create a mock order with customer
    from unittest.mock import MagicMock
    mock_order = MagicMock()
    mock_order.id = uuid.uuid4()
    mock_order.order_number = "SO-2026-9999"
    mock_order.total_amount = 120.0
    mock_order.customer = MagicMock()
    mock_order.customer.name = "Direct Customer"
    mock_order.customer.email = "direct@test.com"
    mock_order.customer.phone = "+19999999999"

    # 1. Trigger order notification (covers ORDER_CREATED for Email, SMS, WhatsApp)
    await NotificationService.trigger_order_notification(
        db=db_session,
        tenant_id=tenant_id,
        order=mock_order,
        notification_type=NotificationType.ORDER_CREATED
    )

    # 2. Trigger portal access notification direct
    await NotificationService.trigger_portal_access_notification(
        db=db_session,
        tenant_id=tenant_id,
        customer=mock_order.customer,
        email="direct@test.com",
        password="TempPassword123!"
    )


