import pytest
import uuid
from decimal import Decimal
from datetime import datetime, timezone
from unittest.mock import MagicMock, patch, AsyncMock

from app.services.payment_provider import (
    RealRazorpayProvider,
    MockRazorpayProvider,
    CODProvider,
    get_payment_provider,
)
from app.models.enums import PaymentProvider


@pytest.fixture
def mock_razorpay_settings(monkeypatch):
    from app.core.config import settings
    monkeypatch.setattr(settings, "RAZORPAY_ENABLED", True)
    monkeypatch.setattr(settings, "RAZORPAY_KEY_ID", "rzp_test_mockkey")
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "mocksecret")
    monkeypatch.setattr(settings, "RAZORPAY_WEBHOOK_SECRET", "mockwebhooksecret")


class TestMockRazorpayProvider:
    """Unit tests for MockRazorpayProvider"""

    @pytest.mark.asyncio
    async def test_create_order(self):
        provider = MockRazorpayProvider()
        tenant_id = uuid.uuid4()
        amount = Decimal("100.00")

        result = await provider.create_order(tenant_id, amount)

        assert "provider_order_id" in result
        assert result["provider_order_id"].startswith("order_mock_")
        assert result["amount"] == 10000  # 100.00 * 100 paise
        assert result["currency"] == "INR"
        assert "receipt" in result
        assert "raw_response" in result

    @pytest.mark.asyncio
    async def test_verify_payment_valid(self):
        provider = MockRazorpayProvider()
        tenant_id = uuid.uuid4()
        data = {"razorpay_signature": "valid_sig"}

        result = await provider.verify_payment(tenant_id, data)

        assert result is True

    @pytest.mark.asyncio
    async def test_verify_payment_invalid(self):
        provider = MockRazorpayProvider()
        tenant_id = uuid.uuid4()
        data = {"razorpay_signature": "sig_mock_invalid"}

        result = await provider.verify_payment(tenant_id, data)

        assert result is False

    @pytest.mark.asyncio
    async def test_refund_payment(self):
        provider = MockRazorpayProvider()
        tenant_id = uuid.uuid4()
        payment_id = "pay_mock123"
        amount = Decimal("50.00")

        result = await provider.refund_payment(tenant_id, payment_id, amount)

        assert "provider_refund_id" in result
        assert result["provider_refund_id"].startswith("rfnd_mock_")
        assert result["status"] == "processed"
        assert "raw_response" in result

    @pytest.mark.asyncio
    async def test_verify_webhook_signature_valid(self):
        provider = MockRazorpayProvider()
        body = b'{"event": "payment.captured"}'
        signature = "valid_sig"

        result = await provider.verify_webhook_signature(body, signature)

        assert result is True

    @pytest.mark.asyncio
    async def test_verify_webhook_signature_invalid(self):
        provider = MockRazorpayProvider()
        body = b'{"event": "payment.captured"}'
        signature = "sig_mock_invalid"

        result = await provider.verify_webhook_signature(body, signature)

        assert result is False

    @pytest.mark.asyncio
    async def test_check_order_status_pending(self):
        provider = MockRazorpayProvider()
        tenant_id = uuid.uuid4()
        order_id = "order_mock_123"

        result = await provider.check_order_status(tenant_id, order_id)

        assert result["status"] == "pending"
        assert "raw_response" in result

    @pytest.mark.asyncio
    async def test_check_order_status_completed(self):
        provider = MockRazorpayProvider()
        tenant_id = uuid.uuid4()
        order_id = "order_reconcile_completed"

        result = await provider.check_order_status(tenant_id, order_id)

        assert result["status"] == "completed"
        assert result["provider_payment_id"] == "pay_reconciled_123"

    @pytest.mark.asyncio
    async def test_check_order_status_failed(self):
        provider = MockRazorpayProvider()
        tenant_id = uuid.uuid4()
        order_id = "order_reconcile_failed"

        result = await provider.check_order_status(tenant_id, order_id)

        assert result["status"] == "failed"
        assert result["provider_payment_id"] == "pay_reconciled_failed"


class TestCODProvider:
    """Unit tests for CODProvider"""

    @pytest.mark.asyncio
    async def test_create_order(self):
        provider = CODProvider()
        tenant_id = uuid.uuid4()
        amount = Decimal("200.00")

        result = await provider.create_order(tenant_id, amount)

        assert "provider_order_id" in result
        assert result["provider_order_id"].startswith("cod_ord_")
        assert result["amount"] == amount
        assert result["currency"] == "INR"
        assert "receipt" in result

    @pytest.mark.asyncio
    async def test_verify_payment(self):
        provider = CODProvider()
        tenant_id = uuid.uuid4()
        data = {}

        result = await provider.verify_payment(tenant_id, data)

        assert result is True

    @pytest.mark.asyncio
    async def test_refund_payment(self):
        provider = CODProvider()
        tenant_id = uuid.uuid4()
        payment_id = "cod_pay_123"
        amount = Decimal("100.00")

        result = await provider.refund_payment(tenant_id, payment_id, amount)

        assert "provider_refund_id" in result
        assert result["provider_refund_id"].startswith("cod_ref_")
        assert result["status"] == "processed"

    @pytest.mark.asyncio
    async def test_verify_webhook_signature(self):
        provider = CODProvider()
        body = b'{"event": "payment.captured"}'
        signature = "any_sig"

        result = await provider.verify_webhook_signature(body, signature)

        assert result is True

    @pytest.mark.asyncio
    async def test_check_order_status(self):
        provider = CODProvider()
        tenant_id = uuid.uuid4()
        order_id = "cod_ord_123"

        result = await provider.check_order_status(tenant_id, order_id)

        assert result["status"] == "pending"
        assert "raw_response" in result


class TestRealRazorpayProvider:
    """Unit tests for RealRazorpayProvider with mocked Razorpay client"""

    @pytest.mark.asyncio
    async def test_create_order_success(self, mock_razorpay_settings):
        with patch("app.services.payment_provider.razorpay.Client") as mock_client_cls:
            mock_client = MagicMock()
            mock_client_cls.return_value = mock_client
            
            mock_client.order.create.return_value = {
                "id": "order_real123",
                "amount": 5000,
                "currency": "INR",
                "receipt": "rec_abc123",
            }

            provider = RealRazorpayProvider()
            tenant_id = uuid.uuid4()
            amount = Decimal("50.00")

            result = await provider.create_order(tenant_id, amount)

            assert result["provider_order_id"] == "order_real123"
            assert result["amount"] == 5000
            assert result["currency"] == "INR"
            assert result["receipt"] == "rec_abc123"
            mock_client.order.create.assert_called_once()

    @pytest.mark.asyncio
    async def test_create_order_failure(self, mock_razorpay_settings):
        with patch("app.services.payment_provider.razorpay.Client") as mock_client_cls:
            mock_client = MagicMock()
            mock_client_cls.return_value = mock_client
            
            mock_client.order.create.side_effect = Exception("API Error")

            provider = RealRazorpayProvider()
            tenant_id = uuid.uuid4()
            amount = Decimal("50.00")

            with pytest.raises(Exception) as exc_info:
                await provider.create_order(tenant_id, amount)
            
            assert "Failed to create Razorpay order" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_verify_payment_success(self, mock_razorpay_settings):
        with patch("app.services.payment_provider.razorpay.Client") as mock_client_cls:
            mock_client = MagicMock()
            mock_client_cls.return_value = mock_client
            mock_client.utility.verify_payment_signature.return_value = None

            provider = RealRazorpayProvider()
            tenant_id = uuid.uuid4()
            data = {
                "razorpay_order_id": "order_123",
                "razorpay_payment_id": "pay_123",
                "razorpay_signature": "sig_123",
            }

            result = await provider.verify_payment(tenant_id, data)

            assert result is True
            mock_client.utility.verify_payment_signature.assert_called_once()

    @pytest.mark.asyncio
    async def test_verify_payment_failure(self, mock_razorpay_settings):
        with patch("app.services.payment_provider.razorpay.Client") as mock_client_cls:
            mock_client = MagicMock()
            mock_client_cls.return_value = mock_client
            mock_client.utility.verify_payment_signature.side_effect = Exception("Invalid signature")

            provider = RealRazorpayProvider()
            tenant_id = uuid.uuid4()
            data = {
                "razorpay_order_id": "order_123",
                "razorpay_payment_id": "pay_123",
                "razorpay_signature": "sig_invalid",
            }

            result = await provider.verify_payment(tenant_id, data)

            assert result is False

    @pytest.mark.asyncio
    async def test_verify_payment_missing_fields(self, mock_razorpay_settings):
        provider = RealRazorpayProvider()
        tenant_id = uuid.uuid4()
        data = {
            "razorpay_order_id": "order_123",
            # missing payment_id and signature
        }

        with pytest.raises(Exception) as exc_info:
            await provider.verify_payment(tenant_id, data)
        
        assert "Missing Razorpay signature fields" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_refund_payment_success(self, mock_razorpay_settings):
        with patch("app.services.payment_provider.razorpay.Client") as mock_client_cls:
            mock_client = MagicMock()
            mock_client_cls.return_value = mock_client
            
            mock_client.payment.refund.return_value = {
                "id": "rfnd_real123",
                "status": "processed",
                "amount": 2500,
            }

            provider = RealRazorpayProvider()
            tenant_id = uuid.uuid4()
            payment_id = "pay_123"
            amount = Decimal("25.00")

            result = await provider.refund_payment(tenant_id, payment_id, amount)

            assert result["provider_refund_id"] == "rfnd_real123"
            assert result["status"] == "processed"
            mock_client.payment.refund.assert_called_once()

    @pytest.mark.asyncio
    async def test_verify_webhook_signature_success(self, mock_razorpay_settings):
        with patch("app.services.payment_provider.razorpay.Client") as mock_client_cls:
            mock_client = MagicMock()
            mock_client_cls.return_value = mock_client
            mock_client.utility.verify_webhook_signature.return_value = None

            provider = RealRazorpayProvider()
            body = b'{"event": "payment.captured"}'
            signature = "valid_sig"

            result = await provider.verify_webhook_signature(body, signature)

            assert result is True
            mock_client.utility.verify_webhook_signature.assert_called_once()

    @pytest.mark.asyncio
    async def test_verify_webhook_signature_failure(self, mock_razorpay_settings):
        with patch("app.services.payment_provider.razorpay.Client") as mock_client_cls:
            mock_client = MagicMock()
            mock_client_cls.return_value = mock_client
            mock_client.utility.verify_webhook_signature.side_effect = Exception("Invalid webhook signature")

            provider = RealRazorpayProvider()
            body = b'{"event": "payment.captured"}'
            signature = "invalid_sig"

            result = await provider.verify_webhook_signature(body, signature)

            assert result is False

    @pytest.mark.asyncio
    async def test_check_order_status_completed(self, mock_razorpay_settings):
        with patch("app.services.payment_provider.razorpay.Client") as mock_client_cls:
            mock_client = MagicMock()
            mock_client_cls.return_value = mock_client
            
            mock_client.order.payments.return_value = {
                "items": [
                    {"id": "pay_123", "status": "captured", "method": "upi"}
                ]
            }

            provider = RealRazorpayProvider()
            tenant_id = uuid.uuid4()
            order_id = "order_123"

            result = await provider.check_order_status(tenant_id, order_id)

            assert result["status"] == "completed"
            assert result["provider_payment_id"] == "pay_123"
            assert result["payment_method"] == "upi"

    @pytest.mark.asyncio
    async def test_check_order_status_failed(self, mock_razorpay_settings):
        with patch("app.services.payment_provider.razorpay.Client") as mock_client_cls:
            mock_client = MagicMock()
            mock_client_cls.return_value = mock_client
            
            mock_client.order.payments.return_value = {
                "items": [
                    {"id": "pay_123", "status": "failed", "method": "card"}
                ]
            }

            provider = RealRazorpayProvider()
            tenant_id = uuid.uuid4()
            order_id = "order_123"

            result = await provider.check_order_status(tenant_id, order_id)

            assert result["status"] == "failed"
            assert result["provider_payment_id"] == "pay_123"

    @pytest.mark.asyncio
    async def test_check_order_status_paid_via_fetch(self, mock_razorpay_settings):
        with patch("app.services.payment_provider.razorpay.Client") as mock_client_cls:
            mock_client = MagicMock()
            mock_client_cls.return_value = mock_client
            
            mock_client.order.payments.return_value = {"items": []}
            mock_client.order.fetch.return_value = {"status": "paid"}

            provider = RealRazorpayProvider()
            tenant_id = uuid.uuid4()
            order_id = "order_123"

            result = await provider.check_order_status(tenant_id, order_id)

            assert result["status"] == "completed"
            mock_client.order.fetch.assert_called_once_with(order_id)

    @pytest.mark.asyncio
    async def test_check_order_status_pending(self, mock_razorpay_settings):
        with patch("app.services.payment_provider.razorpay.Client") as mock_client_cls:
            mock_client = MagicMock()
            mock_client_cls.return_value = mock_client
            
            mock_client.order.payments.return_value = {"items": []}
            mock_client.order.fetch.return_value = {"status": "created"}

            provider = RealRazorpayProvider()
            tenant_id = uuid.uuid4()
            order_id = "order_123"

            result = await provider.check_order_status(tenant_id, order_id)

            assert result["status"] == "pending"


class TestGetPaymentProvider:
    """Tests for the get_payment_provider factory function"""

    def test_get_razorpay_enabled_real(self, monkeypatch):
        from app.core.config import settings
        monkeypatch.setattr(settings, "RAZORPAY_ENABLED", True)
        
        provider = get_payment_provider(PaymentProvider.RAZORPAY)
        assert isinstance(provider, RealRazorpayProvider)

    def test_get_razorpay_disabled_mock(self, monkeypatch):
        from app.core.config import settings
        monkeypatch.setattr(settings, "RAZORPAY_ENABLED", False)
        
        provider = get_payment_provider(PaymentProvider.RAZORPAY)
        assert isinstance(provider, MockRazorpayProvider)

    def test_get_cod_provider(self):
        provider = get_payment_provider(PaymentProvider.COD)
        assert isinstance(provider, CODProvider)

    def test_get_unknown_provider(self):
        with pytest.raises(ValueError) as exc_info:
            get_payment_provider("unknown")
        assert "Unknown payment provider" in str(exc_info.value)