from abc import ABC, abstractmethod


class ISmsProvider(ABC):
    """
    Abstract Base Class / Interface for SMS Providers.
    Decouples business logic from specific vendor SDKs (e.g. Twilio, AWS SNS).
    """

    @abstractmethod
    def send_verification(self, phone: str) -> None:
        """Sends an OTP verification code to the target phone number."""
        pass

    @abstractmethod
    def verify_code(self, phone: str, code: str) -> bool:
        """Verifies the OTP code for the target phone number."""
        pass

    @abstractmethod
    def send_message(self, phone: str, message: str) -> None:
        """Sends a transactional SMS message to the target phone number."""
        pass
