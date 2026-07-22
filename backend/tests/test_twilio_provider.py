import pytest
from unittest.mock import MagicMock
from app.providers.sms.twilio_provider import TwilioSmsProvider
from app.core.exceptions import SmsProviderException


def test_twilio_provider_send_verification_success():
    mock_client = MagicMock()
    mock_client.verify.v2.services.return_value.verifications.create.return_value.status = "pending"

    provider = TwilioSmsProvider(
        account_sid="AC_test",
        auth_token="token_test",
        verify_service_sid="VA_test",
        client=mock_client
    )

    provider.send_verification("+919876543210")
    mock_client.verify.v2.services.return_value.verifications.create.assert_called_once_with(
        to="+919876543210",
        channel="sms"
    )


def test_twilio_provider_verify_code_approved():
    mock_client = MagicMock()
    mock_client.verify.v2.services.return_value.verification_checks.create.return_value.status = "approved"

    provider = TwilioSmsProvider(
        account_sid="AC_test",
        auth_token="token_test",
        verify_service_sid="VA_test",
        client=mock_client
    )

    result = provider.verify_code("+919876543210", "123456")
    assert result is True
    mock_client.verify.v2.services.return_value.verification_checks.create.assert_called_once_with(
        to="+919876543210",
        code="123456"
    )


def test_twilio_provider_verify_code_denied():
    mock_client = MagicMock()
    mock_client.verify.v2.services.return_value.verification_checks.create.return_value.status = "pending"

    provider = TwilioSmsProvider(
        account_sid="AC_test",
        auth_token="token_test",
        verify_service_sid="VA_test",
        client=mock_client
    )

    result = provider.verify_code("+919876543210", "000000")
    assert result is False


def test_twilio_provider_exception_handling():
    mock_client = MagicMock()
    mock_client.verify.v2.services.return_value.verifications.create.side_effect = Exception("Twilio network timeout")

    provider = TwilioSmsProvider(
        account_sid="AC_test",
        auth_token="token_test",
        verify_service_sid="VA_test",
        client=mock_client
    )

    with pytest.raises(SmsProviderException) as exc_info:
        provider.send_verification("+919876543210")

    assert "Failed to send SMS verification via Twilio" in str(exc_info.value)
