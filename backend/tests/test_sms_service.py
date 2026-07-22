import pytest
from unittest.mock import MagicMock
from app.services.sms_service import SmsService
from app.providers.sms.base import ISmsProvider


def test_sms_service_delegates_to_provider():
    mock_provider = MagicMock(spec=ISmsProvider)
    mock_provider.verify_code.return_value = True

    service = SmsService(provider=mock_provider)

    service.sendOtp("+919876543210")
    mock_provider.send_verification.assert_called_once_with("+919876543210")

    result = service.verifyOtp("+919876543210", "123456")
    assert result is True
    mock_provider.verify_code.assert_called_once_with("+919876543210", "123456")


def test_sms_service_transactional_notifications():
    mock_provider = MagicMock(spec=ISmsProvider)
    service = SmsService(provider=mock_provider)

    service.sendOrderConfirmation("+919876543210", "ORD-101")
    mock_provider.send_message.assert_called_once()
    assert "ORD-101" in mock_provider.send_message.call_args[0][1]
