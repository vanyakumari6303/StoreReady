import logging
from app.providers.sms.base import ISmsProvider
from app.providers.sms.twilio_provider import TwilioSmsProvider

logger = logging.getLogger(__name__)


class SmsService:
    """
    High-level SMS Service exposing transactional methods.
    Uses dependency injection of ISmsProvider (defaults to TwilioSmsProvider).
    Does NOT depend directly on Twilio SDK.
    """

    def __init__(self, provider: ISmsProvider | None = None):
        self.provider = provider or TwilioSmsProvider()

    def sendOtp(self, phone: str) -> None:
        """Sends OTP verification code via configured SMS provider."""
        logger.info(f"SmsService.sendOtp requested for phone: {phone}")
        self.provider.send_verification(phone)

    def verifyOtp(self, phone: str, code: str) -> bool:
        """Verifies OTP verification code via configured SMS provider."""
        logger.info(f"SmsService.verifyOtp requested for phone: {phone}")
        return self.provider.verify_code(phone, code)

    def sendOrderConfirmation(self, phone: str, order_id: str) -> None:
        """Sends transactional order confirmation SMS."""
        msg = f"StoreReady: Your order #{order_id} has been confirmed. Thank you for shopping with us!"
        self.provider.send_message(phone, msg)

    def sendShipmentNotification(self, phone: str, tracking_number: str) -> None:
        """Sends transactional shipment notification SMS."""
        msg = f"StoreReady: Your package has shipped! Tracking #: {tracking_number}."
        self.provider.send_message(phone, msg)

    def sendDeliveryNotification(self, phone: str, order_id: str) -> None:
        """Sends transactional delivery notification SMS."""
        msg = f"StoreReady: Your order #{order_id} has been delivered. Enjoy!"
        self.provider.send_message(phone, msg)

    def sendRefundNotification(self, phone: str, amount: str) -> None:
        """Sends transactional refund notification SMS."""
        msg = f"StoreReady: A refund of {amount} has been processed for your recent order."
        self.provider.send_message(phone, msg)
