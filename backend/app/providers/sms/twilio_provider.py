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
        """Sends an OTP code via Twilio Messages API with our custom branded message.
        Always uses locally-generated OTP so send and verify are always in sync.
        """
        from app.services.redis_otp_service import generate_otp, store_otp_memory
        otp = generate_otp()
        store_otp_memory(phone, otp)

        if not self.client:
            logger.warning(f"Twilio client not configured. Local OTP for {phone}: {otp}")
            return

        # Use Messages API with our custom branded message
        # (Twilio Verify Service is NOT used — it sends its own OTP that we can't control)
        from_number = self.from_phone_number
        if not from_number:
            logger.warning(f"TWILIO_PHONE_NUMBER not configured. Local OTP for {phone}: {otp}")
            return

        try:
            msg_body = (
                f"Sent from your Twilio trial account - "
                f"Your StoreReady verification code is: {otp}. "
                f"Valid for 10 minutes. Do not share this code."
            )
            msg = self.client.messages.create(
                body=msg_body,
                from_=from_number,
                to=phone
            )
            logger.info(f"Twilio SMS message sent to {phone}: sid={msg.sid}, code={otp}")
        except Exception as e:
            logger.error(f"Twilio Messages API failed for {phone}: {e}")
            if getattr(settings, "ENVIRONMENT", "development") in ("development", "staging"):
                logger.warning(f"[Twilio Fallback] OTP for {phone}: {otp}")
                return
            raise SmsProviderException(f"Failed to send SMS verification.", details=str(e)) from e

    def verify_code(self, phone: str, code: str) -> bool:
        """Verifies an OTP code against the local in-memory OTP store."""
        # Check local memory OTP store (which matches what was sent via Messages API)
        from app.services.redis_otp_service import verify_otp_memory
        if verify_otp_memory(phone, code):
            logger.info(f"OTP code verified via local store for {phone}")
            return True

        logger.warning(f"OTP verification failed for {phone}: code mismatch or expired")
        return False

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
