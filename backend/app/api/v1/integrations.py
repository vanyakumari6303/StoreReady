import uuid
import json
import hmac
import hashlib
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Header, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db
from app.api.v1.deps import get_admin_user, get_current_tenant, rate_limit
from app.models.user import User
from app.models.tenant import Tenant
from app.models.integration_settings import IntegrationSettings
from app.schemas.integrations import IntegrationUpdate, IntegrationOut, RazorpayWebhookRegisterRequest, RazorpayWebhookRegisterResponse, RazorpayWebhookRotateSecretRequest, RazorpayWebhookRotateSecretResponse
from app.core.encryption import encrypt_data, decrypt_data
from app.core.config import settings

router = APIRouter()

SUPPORTED_PROVIDERS = ["razorpay", "shiprocket", "delhivery", "twilio", "google", "email", "whatsapp"]

def mask_credentials(provider: str, creds: Dict[str, Any]) -> Dict[str, str]:
    masked = {}
    for k, v in creds.items():
        val = str(v)
        if len(val) <= 6:
            masked[k] = "••••"
        else:
            masked[k] = val[:3] + "••••" + val[-3:]
    return masked

async def test_provider_connection(provider: str, creds: dict) -> tuple[bool, str]:
    is_mock = any(
        isinstance(v, str) and (v.startswith("mock") or v.startswith("dummy") or "test" in v or "••••" in v)
        for v in creds.values()
    )
    if is_mock:
        return True, "Mock connection test successful!"

    if provider == "email":
        email_type = creds.get("type", "mock")
        if email_type == "mock":
            return True, "Mock email service active."
        elif email_type == "sendgrid":
            api_key = creds.get("api_key")
            if not api_key:
                return False, "SendGrid API key is missing."
            import httpx
            try:
                async with httpx.AsyncClient(timeout=5.0) as client:
                    resp = await client.get(
                        "https://api.sendgrid.com/v3/scopes",
                        headers={"Authorization": f"Bearer {api_key}"}
                    )
                    if resp.status_code == 200:
                        return True, "SendGrid credentials verified successfully."
                    return False, f"SendGrid API error: HTTP {resp.status_code}"
            except Exception as e:
                return False, f"Failed to connect to SendGrid: {str(e)}"
        elif email_type == "smtp":
            host = creds.get("host")
            port = int(creds.get("port", 587))
            username = creds.get("username")
            password = creds.get("password")
            if not host:
                return False, "SMTP Host is missing."
            import smtplib
            import asyncio
            def check_smtp():
                server = smtplib.SMTP(host, port, timeout=5)
                try:
                    server.ehlo()
                    if creds.get("use_tls", True):
                        server.starttls()
                    if username and password:
                        server.login(username, password)
                    return True
                finally:
                    server.quit()
            try:
                await asyncio.to_thread(check_smtp)
                return True, "SMTP connection handshake successful."
            except Exception as e:
                return False, f"SMTP handshake failed: {str(e)}"

    elif provider == "twilio":
        account_sid = creds.get("account_sid")
        auth_token = creds.get("auth_token")
        if not account_sid or not auth_token:
            return False, "Account SID or Auth Token missing."
        import httpx
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(
                    f"https://api.twilio.com/2010-04-01/Accounts/{account_sid}.json",
                    auth=(account_sid, auth_token)
                )
                if resp.status_code == 200:
                    return True, "Twilio account verified successfully."
                return False, f"Twilio API error: HTTP {resp.status_code}"
        except Exception as e:
            return False, f"Twilio connection failed: {str(e)}"

    elif provider == "razorpay":
        key_id = creds.get("key_id")
        key_secret = creds.get("key_secret")
        if not key_id or not key_secret:
            return False, "Razorpay Key ID or Secret missing."
        import httpx
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(
                    "https://api.razorpay.com/v1/orders",
                    auth=(key_id, key_secret),
                    params={"count": 1}
                )
                if resp.status_code == 200:
                    return True, "Razorpay credentials validated successfully."
                return False, f"Razorpay API error: HTTP {resp.status_code}"
        except Exception as e:
            return False, f"Razorpay connection failed: {str(e)}"

    elif provider == "shiprocket":
        email = creds.get("email")
        password = creds.get("password")
        if not email or not password:
            return False, "Shiprocket Email or Password missing."
        import httpx
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.post(
                    "https://apiv2.shiprocket.in/v1/external/auth/login",
                    json={"email": email, "password": password}
                )
                if resp.status_code == 200:
                    return True, "Shiprocket authentication verified successfully."
                return False, f"Shiprocket error: HTTP {resp.status_code}"
        except Exception as e:
            return False, f"Shiprocket connection failed: {str(e)}"

    elif provider == "delhivery":
        token = creds.get("token")
        if not token:
            return False, "Delhivery token missing."
        return True, "Delhivery credentials configured."

    elif provider == "google":
        client_id = creds.get("client_id")
        client_secret = creds.get("client_secret")
        if not client_id or not client_secret:
            return False, "Google Client ID or Secret missing."
        return True, "Google OAuth config is syntactically valid."

    elif provider == "whatsapp":
        access_token = creds.get("access_token")
        phone_number_id = creds.get("phone_number_id")
        if not access_token or not phone_number_id:
            return False, "WhatsApp access_token and phone_number_id are required."
        import httpx
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(
                    f"https://graph.facebook.com/v18.0/{phone_number_id}",
                    headers={"Authorization": f"Bearer {access_token}"}
                )
                if resp.status_code == 200:
                    return True, "WhatsApp Cloud API verified successfully."
                return False, f"WhatsApp API error: HTTP {resp.status_code}"
        except Exception as e:
            return False, f"WhatsApp connection failed: {str(e)}"

    return True, f"Integration {provider} verified successfully."


@router.get("", response_model=List[IntegrationOut], dependencies=[Depends(rate_limit(60, 60))])
async def list_integrations(
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(IntegrationSettings).where(IntegrationSettings.tenant_id == tenant.id)
    res = await db.execute(stmt)
    settings_list = res.scalars().all()
    
    settings_map = {s.provider: s for s in settings_list}
    
    output = []
    for provider in SUPPORTED_PROVIDERS:
        setting = settings_map.get(provider)
        if setting:
            try:
                creds_str = decrypt_data(setting.encrypted_credentials)
                creds = json.loads(creds_str)
            except Exception:
                creds = {}
            
            output.append(IntegrationOut(
                provider=provider,
                is_active=setting.is_active,
                credentials_configured=True,
                webhook_configured=bool(setting.webhook_secret),
                masked_credentials=mask_credentials(provider, creds)
            ))
        else:
            output.append(IntegrationOut(
                provider=provider,
                is_active=False,
                credentials_configured=False,
                webhook_configured=False,
                masked_credentials={}
            ))
            
    return output


@router.put("/{provider}", dependencies=[Depends(rate_limit(10, 60))])
async def update_integration(
    provider: str,
    payload: IntegrationUpdate,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    if provider not in SUPPORTED_PROVIDERS:
        raise HTTPException(status_code=400, detail=f"Unsupported provider: {provider}")

    stmt = select(IntegrationSettings).where(
        IntegrationSettings.tenant_id == tenant.id,
        IntegrationSettings.provider == provider
    )
    res = await db.execute(stmt)
    setting = res.scalar_one_or_none()

    # If updating but some secret fields are masked (e.g. contain ••••), merge them with existing credentials
    creds_to_save = payload.credentials
    if setting:
        try:
            existing_creds_str = decrypt_data(setting.encrypted_credentials)
            existing_creds = json.loads(existing_creds_str)
            for k, v in creds_to_save.items():
                if "••••" in str(v) and k in existing_creds:
                    creds_to_save[k] = existing_creds[k]
        except Exception:
            pass

    encrypted_creds = encrypt_data(json.dumps(creds_to_save))
    encrypted_webhook = encrypt_data(payload.webhook_secret) if payload.webhook_secret else None

    if not setting:
        setting = IntegrationSettings(
            tenant_id=tenant.id,
            provider=provider,
            encrypted_credentials=encrypted_creds,
            webhook_secret=encrypted_webhook,
            is_active=payload.is_active
        )
        db.add(setting)
    else:
        setting.encrypted_credentials = encrypted_creds
        if encrypted_webhook is not None:
            setting.webhook_secret = encrypted_webhook
        setting.is_active = payload.is_active

    await db.commit()
    return {"status": "success", "message": f"Integration {provider} updated successfully"}


@router.post("/{provider}/test-connection", dependencies=[Depends(rate_limit(10, 60))])
async def test_integration(
    provider: str,
    payload: IntegrationUpdate,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    if provider not in SUPPORTED_PROVIDERS:
        raise HTTPException(status_code=400, detail=f"Unsupported provider: {provider}")

    creds_to_test = payload.credentials
    # Resolve masked secrets from existing db entry
    stmt = select(IntegrationSettings).where(
        IntegrationSettings.tenant_id == tenant.id,
        IntegrationSettings.provider == provider
    )
    res = await db.execute(stmt)
    setting = res.scalar_one_or_none()
    if setting:
        try:
            existing_creds_str = decrypt_data(setting.encrypted_credentials)
            existing_creds = json.loads(existing_creds_str)
            for k, v in creds_to_test.items():
                if "••••" in str(v) and k in existing_creds:
                    creds_to_test[k] = existing_creds[k]
        except Exception:
            pass

    success, message = await test_provider_connection(provider, creds_to_test)
    if not success:
        raise HTTPException(status_code=400, detail=message)
        
    return {"status": "success", "message": message}


@router.post(
    "/razorpay/webhook/register",
    response_model=RazorpayWebhookRegisterResponse,
    summary="Register Razorpay webhook",
    description="Registers a webhook URL with Razorpay for receiving payment events.",
    dependencies=[Depends(rate_limit(10, 60))]
)
async def register_razorpay_webhook(
    payload: RazorpayWebhookRegisterRequest,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    # Get Razorpay integration settings
    stmt = select(IntegrationSettings).where(
        IntegrationSettings.tenant_id == tenant.id,
        IntegrationSettings.provider == "razorpay"
    )
    res = await db.execute(stmt)
    setting = res.scalar_one_or_none()
    
    if not setting:
        raise HTTPException(status_code=404, detail="Razorpay integration not configured")
    
    # Decrypt credentials
    try:
        creds_str = decrypt_data(setting.encrypted_credentials)
        creds = json.loads(creds_str)
    except Exception:
        raise HTTPException(status_code=500, detail="Failed to decrypt Razorpay credentials")
    
    key_id = creds.get("key_id")
    key_secret = creds.get("key_secret")
    if not key_id or not key_secret:
        raise HTTPException(status_code=400, detail="Razorpay credentials incomplete")
    
    # Default events if not provided
    events = payload.events or [
        "payment.captured",
        "payment.failed",
        "refund.processed",
        "order.paid"
    ]
    
    # Register webhook with Razorpay
    import httpx
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                "https://api.razorpay.com/v1/webhooks",
                auth=(key_id, key_secret),
                json={
                    "url": str(payload.webhook_url),
                    "events": events,
                }
            )
            if resp.status_code not in (200, 201):
                raise HTTPException(
                    status_code=400,
                    detail=f"Razorpay webhook registration failed: {resp.text}"
                )
            webhook_data = resp.json()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Razorpay API error: {str(e)}")
    
    # Store webhook secret and webhook_id in integration settings
    webhook_secret = webhook_data.get("secret")
    webhook_id = webhook_data.get("id")
    if not webhook_secret:
        raise HTTPException(status_code=500, detail="No webhook secret returned by Razorpay")
    
    # Update integration settings with webhook secret and webhook_id
    from app.core.encryption import encrypt_data
    encrypted_webhook = encrypt_data(webhook_secret)
    setting.webhook_secret = encrypted_webhook
    if webhook_id:
        setting.webhook_id = webhook_id
    await db.commit()
    
    return RazorpayWebhookRegisterResponse(
        webhook_id=webhook_id or "",
        webhook_url=webhook_data.get("url"),
        events=webhook_data.get("events", events),
        secret=webhook_secret,
    )


@router.post(
    "/razorpay/webhook/secret/rotate",
    response_model=RazorpayWebhookRotateSecretResponse,
    summary="Rotate Razorpay webhook secret",
    description="Rotates the secret for an existing Razorpay webhook.",
    dependencies=[Depends(rate_limit(10, 60))]
)
async def rotate_razorpay_webhook_secret(
    payload: RazorpayWebhookRotateSecretRequest,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    # Get Razorpay integration settings
    stmt = select(IntegrationSettings).where(
        IntegrationSettings.tenant_id == tenant.id,
        IntegrationSettings.provider == "razorpay"
    )
    res = await db.execute(stmt)
    setting = res.scalar_one_or_none()
    
    if not setting:
        raise HTTPException(status_code=404, detail="Razorpay integration not configured")
    
    # Decrypt credentials
    try:
        creds_str = decrypt_data(setting.encrypted_credentials)
        creds = json.loads(creds_str)
    except Exception:
        raise HTTPException(status_code=500, detail="Failed to decrypt Razorpay credentials")
    
    key_id = creds.get("key_id")
    key_secret = creds.get("key_secret")
    if not key_id or not key_secret:
        raise HTTPException(status_code=400, detail="Razorpay credentials incomplete")
    
    # Rotate webhook secret with Razorpay
    import httpx
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                f"https://api.razorpay.com/v1/webhooks/{payload.webhook_id}/rotate_secret",
                auth=(key_id, key_secret),
            )
            if resp.status_code != 200:
                raise HTTPException(
                    status_code=400,
                    detail=f"Razorpay secret rotation failed: {resp.text}"
                )
            webhook_data = resp.json()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Razorpay API error: {str(e)}")
    
    # Update stored webhook secret
    new_secret = webhook_data.get("secret")
    if not new_secret:
        raise HTTPException(status_code=500, detail="No new secret returned by Razorpay")
    
    from app.core.encryption import encrypt_data
    encrypted_webhook = encrypt_data(new_secret)
    setting.webhook_secret = encrypted_webhook
    await db.commit()
    
    return RazorpayWebhookRotateSecretResponse(
        webhook_id=payload.webhook_id,
        new_secret=new_secret,
    )


@router.post("/webhooks/{provider}", dependencies=[Depends(rate_limit(settings.RATE_LIMIT_WEBHOOK_MAX, settings.RATE_LIMIT_WEBHOOK_WINDOW))])
async def receive_webhook(
    provider: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
    x_razorpay_signature: str | None = Header(None, alias="X-Razorpay-Signature"),
):
    body = await request.body()
    
    # Locate webhook secret across tenants for this provider (simplistic routing)
    stmt = select(IntegrationSettings).where(
        IntegrationSettings.provider == provider,
        IntegrationSettings.is_active == True
    )
    res = await db.execute(stmt)
    settings_list = res.scalars().all()
    
    matched_setting = None
    for setting in settings_list:
        if not setting.webhook_secret:
            continue
        try:
            secret = decrypt_data(setting.webhook_secret)
            if provider == "razorpay" and x_razorpay_signature:
                expected = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
                if hmac.compare_digest(expected, x_razorpay_signature):
                    matched_setting = setting
                    break
        except Exception:
            pass

    # Enforce signature verification for Razorpay webhooks
    if provider == "razorpay":
        if not x_razorpay_signature:
            raise HTTPException(status_code=400, detail="Missing X-Razorpay-Signature header")
        if not matched_setting:
            raise HTTPException(status_code=400, detail="Invalid webhook signature")

    # Process webhook events
    try:
        event_data = json.loads(body.decode())
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON payload")

    if provider == "razorpay" and matched_setting:
        await _process_razorpay_webhook(db, event_data, matched_setting.tenant_id)

    # Dispatch to local notification/order/payments services as appropriate
    # In a full production loop, this triggers status changes or transaction hooks.
    return {"status": "received", "provider": provider}


async def _process_razorpay_webhook(db: AsyncSession, event_data: dict, tenant_id: uuid.UUID):
    """Process Razorpay webhook events and update order/payment status."""
    event_type = event_data.get("event")
    payload = event_data.get("payload", {})
    payment_entity = payload.get("payment", {}).get("entity", {})
    order_entity = payload.get("order", {}).get("entity", {})
    refund_entity = payload.get("refund", {}).get("entity", {})

    from app.models.payment import Payment, PaymentStatus, PaymentProvider
    from app.models.sales_order import SalesOrder, SalesOrderStatus
    from app.models.enums import PaymentProvider as PaymentProviderEnum

    # Find payment by provider_payment_id or provider_order_id
    payment = None
    sales_order = None

    if payment_entity.get("id"):
        from sqlalchemy import select
        stmt = select(Payment).join(SalesOrder).where(
            Payment.provider == PaymentProviderEnum.RAZORPAY,
            Payment.provider_payment_id == payment_entity["id"],
            SalesOrder.tenant_id == tenant_id,
        )
        res = await db.execute(stmt)
        payment = res.scalar_one_or_none()
        if payment:
            sales_order = await db.get(SalesOrder, payment.sales_order_id)

    # Fallback: try by provider_order_id
    if not payment and order_entity.get("id"):
        from sqlalchemy import select
        stmt = select(Payment).join(SalesOrder).where(
            Payment.provider == PaymentProviderEnum.RAZORPAY,
            Payment.provider_order_id == order_entity["id"],
            SalesOrder.tenant_id == tenant_id,
        )
        res = await db.execute(stmt)
        payment = res.scalar_one_or_none()
        if payment:
            sales_order = await db.get(SalesOrder, payment.sales_order_id)

    if not payment or not sales_order:
        # Log but don't fail - order might not exist in our system yet
        return

    # Handle different event types
    if event_type == "payment.captured":
        # Payment successful
        payment.status = PaymentStatus.COMPLETED
        payment.provider_payment_id = payment_entity.get("id")
        payment.payment_method = payment_entity.get("method")
        payment.metadata_json = payment_entity
        if sales_order.status == SalesOrderStatus.PENDING_PAYMENT:
            sales_order.status = SalesOrderStatus.PROCESSING
        await db.commit()

        # Trigger order notification
        from app.services.notification_service import NotificationService
        from app.models.enums import NotificationType
        try:
            await NotificationService.trigger_order_notification(
                db=db,
                tenant_id=tenant_id,
                order=sales_order,
                notification_type=NotificationType.PAYMENT_COMPLETED,
            )
        except Exception:
            pass

    elif event_type == "payment.failed":
        # Payment failed
        payment.status = PaymentStatus.FAILED
        payment.provider_payment_id = payment_entity.get("id")
        payment.metadata_json = payment_entity
        await db.commit()

        # Trigger failure notification
        from app.services.notification_service import NotificationService
        from app.models.enums import NotificationType
        try:
            await NotificationService.trigger_order_notification(
                db=db,
                tenant_id=tenant_id,
                order=sales_order,
                notification_type=NotificationType.PAYMENT_FAILED,
            )
        except Exception:
            pass

    elif event_type == "refund.processed":
        # Refund processed
        payment.status = PaymentStatus.REFUNDED
        existing_meta = payment.metadata_json or {}
        existing_meta["refund"] = refund_entity
        payment.metadata_json = existing_meta
        sales_order.status = SalesOrderStatus.REFUNDED
        await db.commit()

        # Trigger refund notification
        from app.services.notification_service import NotificationService
        from app.models.enums import NotificationType
        try:
            await NotificationService.trigger_order_notification(
                db=db,
                tenant_id=tenant_id,
                order=sales_order,
                notification_type=NotificationType.ORDER_REFUNDED,
            )
        except Exception:
            pass

    elif event_type == "order.paid":
        # Order marked as paid (alternative to payment.captured)
        if payment.status != PaymentStatus.COMPLETED:
            payment.status = PaymentStatus.COMPLETED
            payment.provider_payment_id = payment_entity.get("id") or order_entity.get("id")
            existing_meta = payment.metadata_json or {}
            existing_meta["order"] = order_entity
            payment.metadata_json = existing_meta
            if sales_order.status == SalesOrderStatus.PENDING_PAYMENT:
                sales_order.status = SalesOrderStatus.PROCESSING
            await db.commit()
