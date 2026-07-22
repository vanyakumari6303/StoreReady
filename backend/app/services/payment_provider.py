import abc
import uuid
import hmac
import hashlib
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any, Dict
import razorpay
from fastapi import HTTPException, status
from app.core.config import settings
from app.models.enums import PaymentProvider

class PaymentProviderService(abc.ABC):
    @abc.abstractmethod
    async def create_order(self, tenant_id: uuid.UUID, amount: Decimal, currency: str = "INR") -> Dict[str, Any]:
        """
        Creates a payment order with the provider.
        """
        pass

    @abc.abstractmethod
    async def verify_payment(self, tenant_id: uuid.UUID, data: Dict[str, Any]) -> bool:
        """
        Verifies the signature/payload of the completed payment.
        """
        pass

    @abc.abstractmethod
    async def refund_payment(self, tenant_id: uuid.UUID, provider_payment_id: str, amount: Decimal) -> Dict[str, Any]:
        """
        Refunds a payment through the provider.
        """
        pass

    @abc.abstractmethod
    async def verify_webhook_signature(self, body: bytes, signature: str) -> bool:
        """
        Verifies the signature of a webhook payload.
        """
        pass

    @abc.abstractmethod
    async def check_order_status(self, tenant_id: uuid.UUID, provider_order_id: str) -> Dict[str, Any]:
        """
        Checks the status of an order/payment with the gateway.
        """
        pass


class RealRazorpayProvider(PaymentProviderService):
    def __init__(self):
        self.key_id = settings.RAZORPAY_KEY_ID
        self.key_secret = settings.RAZORPAY_KEY_SECRET

    def _get_client(self) -> razorpay.Client:
        if not self.key_id or not self.key_secret:
            raise ValueError("Razorpay credentials are not configured.")
        return razorpay.Client(auth=(self.key_id, self.key_secret))

    async def create_order(self, tenant_id: uuid.UUID, amount: Decimal, currency: str = "INR") -> Dict[str, Any]:
        try:
            client = self._get_client()
            amount_paise = int(amount * 100)
            receipt = f"rec_{uuid.uuid4().hex[:12]}"
            order_data = {
                "amount": amount_paise,
                "currency": currency,
                "receipt": receipt,
            }
            order = client.order.create(data=order_data)
            return {
                "provider_order_id": order["id"],
                "amount": order["amount"],
                "currency": order["currency"],
                "receipt": order["receipt"],
                "raw_response": order,
            }
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Failed to create Razorpay order: {str(e)}"
            )

    async def verify_payment(self, tenant_id: uuid.UUID, data: Dict[str, Any]) -> bool:
        order_id = data.get("razorpay_order_id")
        payment_id = data.get("razorpay_payment_id")
        signature = data.get("razorpay_signature")

        if not order_id or not payment_id or not signature:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Missing Razorpay signature fields (razorpay_order_id, razorpay_payment_id, razorpay_signature)"
            )

        try:
            client = self._get_client()
            params_dict = {
                'razorpay_order_id': order_id,
                'razorpay_payment_id': payment_id,
                'razorpay_signature': signature
            }
            client.utility.verify_payment_signature(params_dict)
            return True
        except Exception:
            return False

    async def refund_payment(self, tenant_id: uuid.UUID, provider_payment_id: str, amount: Decimal) -> Dict[str, Any]:
        try:
            client = self._get_client()
            amount_paise = int(amount * 100)
            refund_data = {
                "amount": amount_paise,
            }
            refund = client.payment.refund(provider_payment_id, refund_data)
            return {
                "provider_refund_id": refund.get("id"),
                "status": refund.get("status"),
                "raw_response": refund,
            }
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Failed to initiate Razorpay refund: {str(e)}"
            )

    async def verify_webhook_signature(self, body: bytes, signature: str) -> bool:
        try:
            client = self._get_client()
            client.utility.verify_webhook_signature(
                webhook_body=body,
                webhook_signature=signature,
                webhook_secret=settings.RAZORPAY_WEBHOOK_SECRET
            )
            return True
        except Exception:
            return False

    async def check_order_status(self, tenant_id: uuid.UUID, provider_order_id: str) -> Dict[str, Any]:
        try:
            client = self._get_client()
            payments_res = client.order.payments(provider_order_id)
            payments_list = payments_res.get("items", [])
            
            captured_payment = None
            failed_payment = None
            for p in payments_list:
                if p.get("status") == "captured":
                    captured_payment = p
                    break
                elif p.get("status") == "failed":
                    failed_payment = p

            if captured_payment:
                return {
                    "status": "completed",
                    "provider_payment_id": captured_payment.get("id"),
                    "payment_method": captured_payment.get("method"),
                    "raw_response": captured_payment,
                }
            elif failed_payment:
                return {
                    "status": "failed",
                    "provider_payment_id": failed_payment.get("id"),
                    "raw_response": failed_payment,
                }
            else:
                order = client.order.fetch(provider_order_id)
                if order.get("status") == "paid":
                    return {
                        "status": "completed",
                        "raw_response": order,
                    }
                return {
                    "status": "pending",
                    "raw_response": order,
                }
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Failed to check Razorpay order status: {str(e)}"
            )


class MockRazorpayProvider(PaymentProviderService):
    async def create_order(self, tenant_id: uuid.UUID, amount: Decimal, currency: str = "INR") -> Dict[str, Any]:
        receipt = f"rec_{uuid.uuid4().hex[:12]}"
        order_id = f"order_mock_{uuid.uuid4().hex[:12]}"
        return {
            "provider_order_id": order_id,
            "amount": int(amount * 100),
            "currency": currency,
            "receipt": receipt,
            "raw_response": {
                "id": order_id,
                "amount": int(amount * 100),
                "currency": currency,
                "receipt": receipt,
                "status": "created",
                "created_at": int(datetime.now(timezone.utc).timestamp())
            },
        }

    async def verify_payment(self, tenant_id: uuid.UUID, data: Dict[str, Any]) -> bool:
        signature = data.get("razorpay_signature")
        if signature == "sig_mock_invalid":
            return False
        return True

    async def refund_payment(self, tenant_id: uuid.UUID, provider_payment_id: str, amount: Decimal) -> Dict[str, Any]:
        return {
            "provider_refund_id": f"rfnd_mock_{uuid.uuid4().hex[:12]}",
            "status": "processed",
            "raw_response": {
                "id": f"rfnd_mock_{uuid.uuid4().hex[:12]}",
                "status": "processed",
                "amount": int(amount * 100),
                "payment_id": provider_payment_id
            },
        }

    async def verify_webhook_signature(self, body: bytes, signature: str) -> bool:
        if signature == "sig_mock_invalid":
            return False
        return True

    async def check_order_status(self, tenant_id: uuid.UUID, provider_order_id: str) -> Dict[str, Any]:
        if "reconcile_completed" in provider_order_id:
            return {
                "status": "completed",
                "provider_payment_id": "pay_reconciled_123",
                "payment_method": "reconciled_digital",
                "raw_response": {"message": "Mock reconciled payment captured"}
            }
        elif "reconcile_failed" in provider_order_id:
            return {
                "status": "failed",
                "provider_payment_id": "pay_reconciled_failed",
                "raw_response": {"message": "Mock reconciled payment failed"}
            }
        return {
            "status": "pending",
            "raw_response": {"status": "created"}
        }


class CODProvider(PaymentProviderService):
    async def create_order(self, tenant_id: uuid.UUID, amount: Decimal, currency: str = "INR") -> Dict[str, Any]:
        # No remote order needed for COD
        return {
            "provider_order_id": f"cod_ord_{uuid.uuid4().hex[:12]}",
            "amount": amount,
            "currency": currency,
            "receipt": f"cod_rec_{uuid.uuid4().hex[:12]}",
            "raw_response": {"message": "Cash on Delivery payment initialized"},
        }

    async def verify_payment(self, tenant_id: uuid.UUID, data: Dict[str, Any]) -> bool:
        # COD verify is simple or manual
        return True

    async def refund_payment(self, tenant_id: uuid.UUID, provider_payment_id: str, amount: Decimal) -> Dict[str, Any]:
        # COD refund is a manual journal entry
        return {
            "provider_refund_id": f"cod_ref_{uuid.uuid4().hex[:12]}",
            "status": "processed",
            "raw_response": {"message": "COD manual refund logged"},
        }

    async def verify_webhook_signature(self, body: bytes, signature: str) -> bool:
        return True

    async def check_order_status(self, tenant_id: uuid.UUID, provider_order_id: str) -> Dict[str, Any]:
        return {
            "status": "pending",
            "raw_response": {"message": "COD payment is offline"}
        }


def get_payment_provider(provider: PaymentProvider) -> PaymentProviderService:
    if provider == PaymentProvider.RAZORPAY:
        if settings.RAZORPAY_ENABLED:
            return RealRazorpayProvider()
        else:
            return MockRazorpayProvider()
    elif provider == PaymentProvider.COD:
        return CODProvider()
    else:
        raise ValueError(f"Unknown payment provider: {provider}")
