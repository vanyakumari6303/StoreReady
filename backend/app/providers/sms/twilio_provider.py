import logging
from app.providers.sms.base import ISmsProvider
from app.core.config import settings
from app.core.exceptions import SmsProviderException, DomainException

logger = logging.getLogger(__name__)


class TwilioSmsProvider(ISmsProvider):
    """
    Twilio implementation of ISmsProvider.
    Uses Twilio Verify API v2 for OTP verification and Messages API for transactional SMS.
    """

    def __init__(
        self,
        account_sid: str | None = None,
        auth_token: str | None = None,
        verify_service_sid: str | None = None,
        from_phone_number: str | None = None,
        client: any = None,
    ):
        self.account_sid = account_sid or getattr(settings, "TWILIO_ACCOUNT_SID", None)
        self.auth_token = auth_token or getattr(settings, "TWILIO_AUTH_TOKEN", None)
        self.verify_service_sid = verify_service_sid or getattr(settings, "TWILIO_VERIFY_SERVICE_SID", None)
        self.from_phone_number = from_phone_number or getattr(settings, "TWILIO_PHONE_NUMBER", None)

        if client:
            self.client = client
        else:
            if not self.account_sid or not self.auth_token:
                logger.warning("Twilio credentials not configured.")
                self.client = None
            else:
                try:
                    from twilio.rest import Client
                    self.client = Client(self.account_sid, self.auth_token)
                except Exception as e:
                    logger.error(f"Failed to initialize Twilio client: {e}")
                    self.client = None

    def send_verification(self, phone: str) -> None:
        """Sends an OTP code via Twilio Verify Service."""
        if not self.client or not self.verify_service_sid:
            raise SmsProviderException("Twilio Verify service is not properly configured.")

        try:
            verification = self.client.verify.v2.services(
                self.verify_service_sid
            ).verifications.create(to=phone, channel="sms")
            logger.info(f"Twilio verification initiated for {phone}: status={verification.status}")
        except Exception as e:
            logger.error(f"Twilio send_verification exception for {phone}: {e}")
            raise SmsProviderException(f"Failed to send SMS verification via Twilio.", details=str(e)) from e

    def verify_code(self, phone: str, code: str) -> bool:
        """Verifies an OTP code via Twilio Verify Service."""
        if not self.client or not self.verify_service_sid:
            raise SmsProviderException("Twilio Verify service is not properly configured.")

        try:
            check = self.client.verify.v2.services(
                self.verify_service_sid
            ).verification_checks.create(to=phone, code=code)
            logger.info(f"Twilio verification check for {phone}: status={check.status}")
            return check.status == "approved"
        except Exception as e:
            logger.error(f"Twilio verify_code exception for {phone}: {e}")
            raise SmsProviderException(f"Verification check failed via Twilio.", details=str(e)) from e

    def send_message(self, phone: str, message: str) -> None:
        """Sends a transactional SMS message via Twilio Messages API."""
        if not self.client:
            raise SmsProviderException("Twilio client is not properly configured.")

        try:
            msg = self.client.messages.create(
                body=message,
                from_=self.from_phone_number,
                to=phone
            )
            logger.info(f"Twilio message sent to {phone}: sid={msg.sid}")
        except Exception as e:
            logger.error(f"Twilio send_message exception for {phone}: {e}")
            raise SmsProviderException(f"Failed to send transactional SMS message.", details=str(e)) from e
