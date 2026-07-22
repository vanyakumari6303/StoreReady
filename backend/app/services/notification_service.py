import uuid
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.notification import Notification, TenantNotificationSettings
from app.models.enums import NotificationChannel, NotificationStatus, NotificationType
from app.services.notification_templates import format_template
from app.core.config import settings


class BaseEmailProvider:
    async def send(self, recipient: str, subject: str, message: str) -> dict:
        raise NotImplementedError()


class MockEmailProvider(BaseEmailProvider):
    def __init__(self):
        self.fail_all = False

    async def send(self, recipient: str, subject: str, message: str) -> dict:
        if self.fail_all or "_fail" in recipient:
            return {"provider": "mock_email", "status": "failed", "error": "Simulated delivery failure"}
        return {"provider": "mock_email", "status": "success", "message_id": str(uuid.uuid4())}


class SendGridEmailProvider(BaseEmailProvider):
    def __init__(self, api_key: str, sender: str):
        self.api_key = api_key
        self.sender = sender

    async def send(self, recipient: str, subject: str, message: str) -> dict:
        import httpx
        url = "https://api.sendgrid.com/v3/mail/send"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        payload = {
            "personalizations": [{"to": [{"email": recipient}]}],
            "from": {"email": self.sender},
            "subject": subject,
            "content": [{"type": "text/html", "value": message}]
        }
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(url, json=payload, headers=headers)
                if response.status_code in (200, 201, 202):
                    return {"provider": "sendgrid", "status": "success", "message_id": str(uuid.uuid4())}
                error_text = response.text
                return {"provider": "sendgrid", "status": "failed", "error": f"HTTP {response.status_code}: {error_text}"}
        except Exception as e:
            return {"provider": "sendgrid", "status": "failed", "error": str(e)}


class SMTPEmailProvider(BaseEmailProvider):
    def __init__(self, host: str, port: int, username: str | None, password: str | None, sender: str, use_tls: bool = True):
        self.host = host
        self.port = port
        self.username = username
        self.password = password
        self.sender = sender
        self.use_tls = use_tls

    def _sync_send(self, recipient: str, subject: str, message: str) -> None:
        import smtplib
        from email.mime.text import MIMEText
        from email.mime.multipart import MIMEMultipart
        
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = self.sender
        msg["To"] = recipient
        
        part = MIMEText(message, "html")
        msg.attach(part)
        
        server = smtplib.SMTP(self.host, self.port, timeout=10)
        try:
            if self.use_tls:
                server.starttls()
            if self.username and self.password:
                server.login(self.username, self.password)
            server.sendmail(self.sender, [recipient], msg.as_string())
        finally:
            server.quit()

    async def send(self, recipient: str, subject: str, message: str) -> dict:
        import asyncio
        try:
            await asyncio.to_thread(self._sync_send, recipient, subject, message)
            return {"provider": "smtp", "status": "success", "message_id": str(uuid.uuid4())}
        except Exception as e:
            return {"provider": "smtp", "status": "failed", "error": str(e)}


class MockSMSProvider:
    def __init__(self):
        self.fail_all = False

    async def send(self, recipient: str, message: str) -> dict:
        if self.fail_all or "_fail" in recipient:
            return {"provider": "mock_sms", "status": "failed", "error": "Simulated delivery failure"}
        return {"provider": "mock_sms", "status": "success", "message_id": str(uuid.uuid4())}


class TwilioSMSProvider:
    def __init__(self, account_sid: str, auth_token: str, from_number: str):
        self.account_sid = account_sid
        self.auth_token = auth_token
        self.from_number = from_number

    async def send(self, recipient: str, message: str) -> dict:
        import httpx
        url = f"https://api.twilio.com/2010-04-01/Accounts/{self.account_sid}/Messages.json"
        data = {"From": self.from_number, "To": recipient, "Body": message}
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(url, auth=(self.account_sid, self.auth_token), data=data)
                if response.status_code in (200, 201):
                    return {"provider": "twilio", "status": "success", "message_id": response.json().get("sid")}
                return {"provider": "twilio", "status": "failed", "error": f"HTTP {response.status_code}: {response.text}"}
        except Exception as e:
            return {"provider": "twilio", "status": "failed", "error": str(e)}


class MockWhatsAppProvider:
    def __init__(self):
        self.fail_all = False

    async def send(self, recipient: str, message: str) -> dict:
        if self.fail_all or "_fail" in recipient:
            return {"provider": "mock_whatsapp", "status": "failed", "error": "Simulated delivery failure"}
        return {"provider": "mock_whatsapp", "status": "success", "message_id": str(uuid.uuid4())}


class WhatsAppCloudProvider:
    """Production WhatsApp Cloud API provider using Meta's Graph API."""
    
    def __init__(
        self,
        access_token: str,
        phone_number_id: str,
        app_secret: Optional[str] = None
    ):
        self.access_token = access_token
        self.phone_number_id = phone_number_id
        self.app_secret = app_secret
        self.base_url = "https://graph.facebook.com/v18.0"
    
    async def send_text_message(self, recipient: str, message: str) -> dict:
        """Send a text message via WhatsApp Cloud API."""
        import httpx
        
        # Format phone number (remove + if present, ensure country code)
        formatted_recipient = recipient.lstrip("+")
        
        payload = {
            "messaging_product": "whatsapp",
            "to": formatted_recipient,
            "type": "text",
            "text": {"body": message}
        }
        
        headers = {
            "Authorization": f"Bearer {self.access_token}",
            "Content-Type": "application/json"
        }
        
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    f"{self.base_url}/{self.phone_number_id}/messages",
                    json=payload,
                    headers=headers
                )
                
                if response.status_code == 200:
                    data = response.json()
                    messages = data.get("messages", [])
                    if messages:
                        return {
                            "provider": "whatsapp_cloud",
                            "status": "success",
                            "message_id": messages[0].get("id"),
                            "raw_response": data
                        }
                
                # Handle error response
                error_data = response.json() if response.content else {}
                return {
                    "provider": "whatsapp_cloud",
                    "status": "failed",
                    "error": error_data.get("error", {}).get("message", f"HTTP {response.status_code}"),
                    "raw_response": error_data
                }
        except httpx.TimeoutException:
            return {
                "provider": "whatsapp_cloud",
                "status": "failed",
                "error": "Request timeout"
            }
        except Exception as e:
            return {
                "provider": "whatsapp_cloud",
                "status": "failed",
                "error": str(e)
            }
    
    async def send_template_message(
        self,
        recipient: str,
        template_name: str,
        language_code: str = "en_US",
        components: Optional[list[dict]] = None
    ) -> dict:
        """Send a template message via WhatsApp Cloud API."""
        import httpx
        
        formatted_recipient = recipient.lstrip("+")
        
        payload = {
            "messaging_product": "whatsapp",
            "to": formatted_recipient,
            "type": "template",
            "template": {
                "name": template_name,
                "language": {"code": language_code}
            }
        }
        
        if components:
            payload["template"]["components"] = components  # type: ignore[index]
        
        headers = {
            "Authorization": f"Bearer {self.access_token}",
            "Content-Type": "application/json"
        }
        
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    f"{self.base_url}/{self.phone_number_id}/messages",
                    json=payload,
                    headers=headers
                )
                
                if response.status_code == 200:
                    data = response.json()
                    messages = data.get("messages", [])
                    if messages:
                        return {
                            "provider": "whatsapp_cloud",
                            "status": "success",
                            "message_id": messages[0].get("id"),
                            "raw_response": data
                        }
                
                error_data = response.json() if response.content else {}
                return {
                    "provider": "whatsapp_cloud",
                    "status": "failed",
                    "error": error_data.get("error", {}).get("message", f"HTTP {response.status_code}"),
                    "raw_response": error_data
                }
        except Exception as e:
            return {
                "provider": "whatsapp_cloud",
                "status": "failed",
                "error": str(e)
            }


# Provider instances - will be initialized with config
email_provider = MockEmailProvider()
sms_provider = MockSMSProvider()
whatsapp_provider = MockWhatsAppProvider()
whatsapp_cloud_provider: Optional[WhatsAppCloudProvider] = None


def get_whatsapp_provider() -> WhatsAppCloudProvider | MockWhatsAppProvider:
    """Get WhatsApp provider - production or mock based on configuration."""
    global whatsapp_cloud_provider
    
    # Initialize from global settings if available
    if settings.WHATSAPP_CLOUD_API_TOKEN and settings.WHATSAPP_CLOUD_PHONE_NUMBER_ID:
        if whatsapp_cloud_provider is None:
            whatsapp_cloud_provider = WhatsAppCloudProvider(
                access_token=settings.WHATSAPP_CLOUD_API_TOKEN,
                phone_number_id=settings.WHATSAPP_CLOUD_PHONE_NUMBER_ID,
                app_secret=settings.WHATSAPP_APP_SECRET
            )
        return whatsapp_cloud_provider
    
    return whatsapp_provider


class NotificationService:
    @staticmethod
    async def get_tenant_settings(db: AsyncSession, tenant_id: uuid.UUID) -> TenantNotificationSettings:
        res = await db.execute(
            select(TenantNotificationSettings).where(TenantNotificationSettings.tenant_id == tenant_id)
        )
        settings = res.scalar_one_or_none()
        if not settings:
            # Default settings (all enabled)
            settings = TenantNotificationSettings(
                tenant_id=tenant_id,
                email_enabled=True,
                sms_enabled=True,
                whatsapp_enabled=True
            )
        return settings

    @staticmethod
    async def is_channel_enabled(db: AsyncSession, tenant_id: uuid.UUID, channel: NotificationChannel) -> bool:
        settings = await NotificationService.get_tenant_settings(db, tenant_id)
        if channel == NotificationChannel.EMAIL:
            return settings.email_enabled
        elif channel == NotificationChannel.SMS:
            return settings.sms_enabled
        elif channel == NotificationChannel.WHATSAPP:
            return settings.whatsapp_enabled
        return True

    @staticmethod
    async def create_notification(
        db: AsyncSession,
        tenant_id: uuid.UUID,
        recipient: str,
        subject: str | None,
        message: str,
        channel: NotificationChannel,
        notification_type: NotificationType,
        status: NotificationStatus = NotificationStatus.PENDING,
        related_entity_type: str | None = None,
        related_entity_id: uuid.UUID | None = None,
        provider_response: dict | None = None,
        sent_at: datetime | None = None
    ) -> Notification:
        notification = Notification(
            tenant_id=tenant_id,
            recipient=recipient,
            subject=subject,
            message=message,
            channel=channel,
            notification_type=notification_type,
            status=status,
            related_entity_type=related_entity_type,
            related_entity_id=related_entity_id,
            provider_response=provider_response,
            sent_at=sent_at
        )
        db.add(notification)
        await db.flush()
        return notification

    @staticmethod
    async def get_email_provider(db: AsyncSession, tenant_id: uuid.UUID) -> BaseEmailProvider:
        from app.models.integration_settings import IntegrationSettings
        from app.core.encryption import decrypt_data
        import json

        stmt = select(IntegrationSettings).where(
            IntegrationSettings.tenant_id == tenant_id,
            IntegrationSettings.provider == "email",
            IntegrationSettings.is_active == True
        )
        res = await db.execute(stmt)
        setting = res.scalar_one_or_none()
        if not setting:
            return email_provider

        try:
            creds_str = decrypt_data(setting.encrypted_credentials)
            creds = json.loads(creds_str)
            email_type = creds.get("type", "mock")
            if email_type == "sendgrid":
                return SendGridEmailProvider(api_key=creds.get("api_key"), sender=creds.get("sender"))
            elif email_type == "smtp":
                return SMTPEmailProvider(
                    host=creds.get("host"),
                    port=int(creds.get("port", 587)),
                    username=creds.get("username"),
                    password=creds.get("password"),
                    sender=creds.get("sender"),
                    use_tls=bool(creds.get("use_tls", True))
                )
        except Exception:
            pass
        return email_provider

    @staticmethod
    async def get_sms_provider(db: AsyncSession, tenant_id: uuid.UUID) -> MockSMSProvider | TwilioSMSProvider:
        from app.models.integration_settings import IntegrationSettings
        from app.core.encryption import decrypt_data
        import json

        stmt = select(IntegrationSettings).where(
            IntegrationSettings.tenant_id == tenant_id,
            IntegrationSettings.provider == "twilio",
            IntegrationSettings.is_active == True
        )
        res = await db.execute(stmt)
        setting = res.scalar_one_or_none()
        if not setting:
            return sms_provider

        try:
            creds_str = decrypt_data(setting.encrypted_credentials)
            creds = json.loads(creds_str)
            account_sid = creds.get("account_sid")
            auth_token = creds.get("auth_token")
            from_number = creds.get("from_number")
            if account_sid and auth_token and from_number:
                return TwilioSMSProvider(account_sid, auth_token, from_number)
        except Exception:
            pass
        return sms_provider

    @staticmethod
    async def get_whatsapp_provider_tenant(db: AsyncSession, tenant_id: uuid.UUID):
        from app.models.integration_settings import IntegrationSettings
        from app.core.encryption import decrypt_data
        import json

        stmt = select(IntegrationSettings).where(
            IntegrationSettings.tenant_id == tenant_id,
            IntegrationSettings.provider == "whatsapp",
            IntegrationSettings.is_active == True
        )
        res = await db.execute(stmt)
        setting = res.scalar_one_or_none()
        if not setting:
            return get_whatsapp_provider()

        try:
            creds_str = decrypt_data(setting.encrypted_credentials)
            creds = json.loads(creds_str)
            access_token = creds.get("access_token")
            phone_number_id = creds.get("phone_number_id")
            app_secret = creds.get("app_secret")
            if access_token and phone_number_id:
                return WhatsAppCloudProvider(access_token=access_token, phone_number_id=phone_number_id, app_secret=app_secret)
        except Exception:
            pass
        return get_whatsapp_provider()

    @staticmethod
    async def send_email(
        db: AsyncSession,
        tenant_id: uuid.UUID,
        recipient: str,
        subject: str,
        message: str,
        notification_type: NotificationType,
        related_entity_type: str | None = None,
        related_entity_id: uuid.UUID | None = None
    ) -> Notification | None:
        if not await NotificationService.is_channel_enabled(db, tenant_id, NotificationChannel.EMAIL):
            return None

        provider = await NotificationService.get_email_provider(db, tenant_id)
        resp = await provider.send(recipient, subject, message)
        status = NotificationStatus.SENT if resp.get("status") == "success" else NotificationStatus.FAILED
        sent_at = datetime.now(timezone.utc) if status == NotificationStatus.SENT else None

        return await NotificationService.create_notification(
            db=db,
            tenant_id=tenant_id,
            recipient=recipient,
            subject=subject,
            message=message,
            channel=NotificationChannel.EMAIL,
            notification_type=notification_type,
            status=status,
            related_entity_type=related_entity_type,
            related_entity_id=related_entity_id,
            provider_response=resp,
            sent_at=sent_at
        )

    @staticmethod
    async def send_sms(
        db: AsyncSession,
        tenant_id: uuid.UUID,
        recipient: str,
        message: str,
        notification_type: NotificationType,
        related_entity_type: str | None = None,
        related_entity_id: uuid.UUID | None = None
    ) -> Notification | None:
        if not await NotificationService.is_channel_enabled(db, tenant_id, NotificationChannel.SMS):
            return None

        provider = await NotificationService.get_sms_provider(db, tenant_id)
        resp = await provider.send(recipient, message)
        status = NotificationStatus.SENT if resp.get("status") == "success" else NotificationStatus.FAILED
        sent_at = datetime.now(timezone.utc) if status == NotificationStatus.SENT else None

        return await NotificationService.create_notification(
            db=db,
            tenant_id=tenant_id,
            recipient=recipient,
            subject=None,
            message=message,
            channel=NotificationChannel.SMS,
            notification_type=notification_type,
            status=status,
            related_entity_type=related_entity_type,
            related_entity_id=related_entity_id,
            provider_response=resp,
            sent_at=sent_at
        )

    @staticmethod
    async def send_whatsapp(
        db: AsyncSession,
        tenant_id: uuid.UUID,
        recipient: str,
        message: str,
        notification_type: NotificationType,
        related_entity_type: str | None = None,
        related_entity_id: uuid.UUID | None = None
    ) -> Notification | None:
        if not await NotificationService.is_channel_enabled(db, tenant_id, NotificationChannel.WHATSAPP):
            return None

        provider = await NotificationService.get_whatsapp_provider_tenant(db, tenant_id)
        if isinstance(provider, WhatsAppCloudProvider):
            resp = await provider.send_text_message(recipient, message)
        else:
            resp = await provider.send(recipient, message)
            
        status = NotificationStatus.SENT if resp.get("status") == "success" else NotificationStatus.FAILED
        sent_at = datetime.now(timezone.utc) if status == NotificationStatus.SENT else None

        return await NotificationService.create_notification(
            db=db,
            tenant_id=tenant_id,
            recipient=recipient,
            subject=None,
            message=message,
            channel=NotificationChannel.WHATSAPP,
            notification_type=notification_type,
            status=status,
            related_entity_type=related_entity_type,
            related_entity_id=related_entity_id,
            provider_response=resp,
            sent_at=sent_at
        )

    @staticmethod
    async def retry_failed_notifications(db: AsyncSession, tenant_id: uuid.UUID) -> int:
        res = await db.execute(
            select(Notification).where(
                Notification.tenant_id == tenant_id,
                Notification.status == NotificationStatus.FAILED
            ).with_for_update()
        )
        failed_notifications = res.scalars().all()
        retried_count = 0

        for notif in failed_notifications:
            if not await NotificationService.is_channel_enabled(db, tenant_id, notif.channel):
                continue

            resp = {}
            if notif.channel == NotificationChannel.EMAIL:
                provider = await NotificationService.get_email_provider(db, tenant_id)
                resp = await provider.send(notif.recipient, notif.subject or "", notif.message)
            elif notif.channel == NotificationChannel.SMS:
                provider = await NotificationService.get_sms_provider(db, tenant_id)
                resp = await provider.send(notif.recipient, notif.message)
            elif notif.channel == NotificationChannel.WHATSAPP:
                provider = await NotificationService.get_whatsapp_provider_tenant(db, tenant_id)
                if isinstance(provider, WhatsAppCloudProvider):
                    resp = await provider.send_text_message(notif.recipient, notif.message)
                else:
                    resp = await provider.send(notif.recipient, notif.message)

            if resp.get("status") == "success":
                notif.status = NotificationStatus.SENT
                notif.sent_at = datetime.now(timezone.utc)
                notif.provider_response = resp
                retried_count += 1
            else:
                notif.provider_response = resp
            
            notif.updated_at = datetime.now(timezone.utc)

        await db.flush()
        return retried_count

    @staticmethod
    async def trigger_order_notification(
        db: AsyncSession,
        tenant_id: uuid.UUID,
        order,
        notification_type: NotificationType,
        tracking_number: str | None = None,
        courier_provider: str | None = None
    ):
        customer_name = order.customer.name if order.customer else "Valued Customer"
        recipient_email = order.customer.email if order.customer else None
        recipient_phone = order.customer.phone if order.customer else None

        from app.models.tenant import Tenant
        tenant_res = await db.execute(select(Tenant).where(Tenant.id == tenant_id))
        tenant = tenant_res.scalar_one_or_none()
        store_name = tenant.name if tenant else "StoreReady"

        placeholders = {
            "customer_name": customer_name,
            "order_number": order.order_number,
            "tracking_number": tracking_number or "",
            "amount": str(order.total_amount),
            "store_name": store_name,
            "courier_provider": courier_provider or ""
        }

        # Send Email
        if recipient_email:
            try:
                subject, body = format_template(notification_type, NotificationChannel.EMAIL, **placeholders)
                assert subject is not None, "Email subject must not be None"
                await NotificationService.send_email(
                    db=db,
                    tenant_id=tenant_id,
                    recipient=recipient_email,
                    subject=subject,
                    message=body,
                    notification_type=notification_type,
                    related_entity_type="sales_order",
                    related_entity_id=order.id
                )
            except Exception:
                pass

        # Send SMS/WhatsApp
        if recipient_phone:
            try:
                _, body = format_template(notification_type, NotificationChannel.SMS, **placeholders)
                await NotificationService.send_sms(
                    db=db,
                    tenant_id=tenant_id,
                    recipient=recipient_phone,
                    message=body,
                    notification_type=notification_type,
                    related_entity_type="sales_order",
                    related_entity_id=order.id
                )
            except Exception:
                pass

            try:
                _, body = format_template(notification_type, NotificationChannel.WHATSAPP, **placeholders)
                await NotificationService.send_whatsapp(
                    db=db,
                    tenant_id=tenant_id,
                    recipient=recipient_phone,
                    message=body,
                    notification_type=notification_type,
                    related_entity_type="sales_order",
                    related_entity_id=order.id
                )
            except Exception:
                pass

    @staticmethod
    async def trigger_staff_notification(
        db: AsyncSession,
        tenant_id: uuid.UUID,
        notification_type: NotificationType,
        placeholders: dict,
        related_entity_type: str | None = None,
        related_entity_id: uuid.UUID | None = None
    ):
        from app.models.user import User
        from app.models.enums import UserRole
        res = await db.execute(
            select(User).where(
                User.tenant_id == tenant_id,
                User.is_active == True,
                User.role.in_([UserRole.OWNER, UserRole.MANAGER, UserRole.STAFF])
            )
        )
        staff_users = res.scalars().all()

        for user in staff_users:
            if user.email:
                try:
                    subject, body = format_template(notification_type, NotificationChannel.EMAIL, **placeholders)
                    assert subject is not None, "Email subject must not be None"
                    await NotificationService.send_email(
                        db=db,
                        tenant_id=tenant_id,
                        recipient=user.email,
                        subject=subject,
                        message=body,
                        notification_type=notification_type,
                        related_entity_type=related_entity_type,
                        related_entity_id=related_entity_id
                    )
                except Exception:
                    pass

    @staticmethod
    async def trigger_portal_access_notification(
        db: AsyncSession,
        tenant_id: uuid.UUID,
        customer,
        email: str,
        password: str
    ):
        placeholders = {
            "customer_name": customer.name,
            "email": email,
            "password": password
        }

        try:
            subject, body = format_template(NotificationType.PORTAL_ACCESS_GRANTED, NotificationChannel.EMAIL, **placeholders)
            assert subject is not None, "Email subject must not be None"
            await NotificationService.send_email(
                db=db,
                tenant_id=tenant_id,
                recipient=email,
                subject=subject,
                message=body,
                notification_type=NotificationType.PORTAL_ACCESS_GRANTED,
                related_entity_type="customer",
                related_entity_id=customer.id
            )
        except Exception:
            pass

        if customer.phone:
            try:
                _, body = format_template(NotificationType.PORTAL_ACCESS_GRANTED, NotificationChannel.SMS, **placeholders)
                await NotificationService.send_sms(
                    db=db,
                    tenant_id=tenant_id,
                    recipient=customer.phone,
                    message=body,
                    notification_type=NotificationType.PORTAL_ACCESS_GRANTED,
                    related_entity_type="customer",
                    related_entity_id=customer.id
                )
            except Exception:
                pass

            try:
                _, body = format_template(NotificationType.PORTAL_ACCESS_GRANTED, NotificationChannel.WHATSAPP, **placeholders)
                await NotificationService.send_whatsapp(
                    db=db,
                    tenant_id=tenant_id,
                    recipient=customer.phone,
                    message=body,
                    notification_type=NotificationType.PORTAL_ACCESS_GRANTED,
                    related_entity_type="customer",
                    related_entity_id=customer.id
                )
            except Exception:
                pass
