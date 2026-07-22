from app.models.enums import NotificationType, NotificationChannel
from typing import Any, Union

EmailTemplate = dict[str, str]
ChannelTemplate = Union[EmailTemplate, str]
TypeTemplates = dict[NotificationChannel, ChannelTemplate]
TEMPLATES: dict[NotificationType, TypeTemplates] = {
    NotificationType.ORDER_CREATED: {
        NotificationChannel.EMAIL: {
            "subject": "Order Confirmed: {order_number}",
            "body": "Hello {customer_name},\n\nYour order {order_number} has been successfully created at {store_name}. Amount: {amount}.\n\nThank you for shopping with us!"
        },
        NotificationChannel.SMS: "Order Confirmed: Your order {order_number} of {amount} has been created at {store_name}.",
        NotificationChannel.WHATSAPP: "Order Confirmed: Your order {order_number} of {amount} has been created at {store_name}."
    },
    NotificationType.PAYMENT_INITIATED: {
        NotificationChannel.EMAIL: {
            "subject": "Payment Initiated: {order_number}",
            "body": "Hello {customer_name},\n\nPayment has been initiated for your order {order_number} at {store_name}. Amount: {amount}.\n\nPlease complete the payment."
        },
        NotificationChannel.SMS: "Payment Initiated: Please complete the payment of {amount} for order {order_number} at {store_name}.",
        NotificationChannel.WHATSAPP: "Payment Initiated: Please complete the payment of {amount} for order {order_number} at {store_name}."
    },
    NotificationType.PAYMENT_COMPLETED: {
        NotificationChannel.EMAIL: {
            "subject": "Payment Successful: {order_number}",
            "body": "Hello {customer_name},\n\nWe have received payment of {amount} for your order {order_number} at {store_name}. Your order will be processed shortly."
        },
        NotificationChannel.SMS: "Payment Successful: Received {amount} for order {order_number} at {store_name}.",
        NotificationChannel.WHATSAPP: "Payment Successful: Received {amount} for order {order_number} at {store_name}."
    },
    NotificationType.PAYMENT_FAILED: {
        NotificationChannel.EMAIL: {
            "subject": "Payment Failed: {order_number}",
            "body": "Hello {customer_name},\n\nPayment for your order {order_number} at {store_name} has failed. Amount: {amount}.\n\nPlease try again or use another payment method."
        },
        NotificationChannel.SMS: "Payment Failed: Payment for order {order_number} of {amount} at {store_name} has failed.",
        NotificationChannel.WHATSAPP: "Payment Failed: Payment for order {order_number} of {amount} at {store_name} has failed."
    },
    NotificationType.ORDER_PROCESSING: {
        NotificationChannel.EMAIL: {
            "subject": "Order Processing: {order_number}",
            "body": "Hello {customer_name},\n\nYour order {order_number} is now being processed at {store_name}."
        },
        NotificationChannel.SMS: "Order Processing: Your order {order_number} is now being processed at {store_name}.",
        NotificationChannel.WHATSAPP: "Order Processing: Your order {order_number} is now being processed at {store_name}."
    },
    NotificationType.ORDER_SHIPPED: {
        NotificationChannel.EMAIL: {
            "subject": "Order Shipped: {order_number}",
            "body": "Hello {customer_name},\n\nYour order {order_number} from {store_name} has been shipped. Tracking Number: {tracking_number}."
        },
        NotificationChannel.SMS: "Order Shipped: Your order {order_number} from {store_name} has been shipped. Tracking: {tracking_number}.",
        NotificationChannel.WHATSAPP: "Order Shipped: Your order {order_number} from {store_name} has been shipped. Tracking: {tracking_number}."
    },
    NotificationType.SHIPMENT_DISPATCHED: {
        NotificationChannel.EMAIL: {
            "subject": "Shipment Dispatched: {order_number}",
            "body": "Hello {customer_name},\n\nYour order {order_number} has been dispatched. Courier: {courier_provider}, Tracking Number: {tracking_number}."
        },
        NotificationChannel.SMS: "Shipment Dispatched: Order {order_number} has been dispatched. Tracking: {tracking_number}.",
        NotificationChannel.WHATSAPP: "Shipment Dispatched: Order {order_number} has been dispatched. Tracking: {tracking_number}."
    },
    NotificationType.OUT_FOR_DELIVERY: {
        NotificationChannel.EMAIL: {
            "subject": "Out for Delivery: {order_number}",
            "body": "Hello {customer_name},\n\nYour order {order_number} is out for delivery. Tracking Number: {tracking_number}."
        },
        NotificationChannel.SMS: "Out for Delivery: Order {order_number} is out for delivery. Tracking: {tracking_number}.",
        NotificationChannel.WHATSAPP: "Out for Delivery: Order {order_number} is out for delivery. Tracking: {tracking_number}."
    },
    NotificationType.ORDER_DELIVERED: {
        NotificationChannel.EMAIL: {
            "subject": "Order Delivered: {order_number}",
            "body": "Hello {customer_name},\n\nYour order {order_number} has been delivered. Thank you for shopping with {store_name}!"
        },
        NotificationChannel.SMS: "Order Delivered: Your order {order_number} has been delivered by {store_name}.",
        NotificationChannel.WHATSAPP: "Order Delivered: Your order {order_number} has been delivered by {store_name}."
    },
    NotificationType.ORDER_CANCELLED: {
        NotificationChannel.EMAIL: {
            "subject": "Order Cancelled: {order_number}",
            "body": "Hello {customer_name},\n\nYour order {order_number} at {store_name} has been cancelled."
        },
        NotificationChannel.SMS: "Order Cancelled: Your order {order_number} at {store_name} has been cancelled.",
        NotificationChannel.WHATSAPP: "Order Cancelled: Your order {order_number} at {store_name} has been cancelled."
    },
    NotificationType.ORDER_REFUNDED: {
        NotificationChannel.EMAIL: {
            "subject": "Order Refunded: {order_number}",
            "body": "Hello {customer_name},\n\nYour order {order_number} at {store_name} has been refunded. Refund amount: {amount}."
        },
        NotificationChannel.SMS: "Order Refunded: Your order {order_number} of {amount} has been refunded by {store_name}.",
        NotificationChannel.WHATSAPP: "Order Refunded: Your order {order_number} of {amount} has been refunded by {store_name}."
    },
    NotificationType.LOW_STOCK: {
        NotificationChannel.EMAIL: {
            "subject": "Low Stock Alert: {product_name}",
            "body": "Product '{product_name}' (ID: {product_id}) stock is low. Current quantity: {stock_quantity}. Reorder level: {reorder_level}."
        },
        NotificationChannel.SMS: "Low Stock Alert: Product '{product_name}' stock is {stock_quantity} (reorder level: {reorder_level}).",
        NotificationChannel.WHATSAPP: "Low Stock Alert: Product '{product_name}' stock is {stock_quantity} (reorder level: {reorder_level})."
    },
    NotificationType.OUT_OF_STOCK: {
        NotificationChannel.EMAIL: {
            "subject": "Out of Stock Alert: {product_name}",
            "body": "Product '{product_name}' (ID: {product_id}) is out of stock! Current quantity: 0."
        },
        NotificationChannel.SMS: "Out of Stock Alert: Product '{product_name}' is out of stock!",
        NotificationChannel.WHATSAPP: "Out of Stock Alert: Product '{product_name}' is out of stock!"
    },
    NotificationType.PURCHASE_ORDER_RECEIVED: {
        NotificationChannel.EMAIL: {
            "subject": "Purchase Order Received: {po_number}",
            "body": "Purchase Order {po_number} has been marked as RECEIVED. Total amount: {amount}."
        },
        NotificationChannel.SMS: "Purchase Order Received: PO {po_number} of {amount} received.",
        NotificationChannel.WHATSAPP: "Purchase Order Received: PO {po_number} of {amount} received."
    },
    NotificationType.PORTAL_ACCESS_GRANTED: {
        NotificationChannel.EMAIL: {
            "subject": "Customer Portal Access Granted",
            "body": "Hello {customer_name},\n\nYou have been granted access to the Customer Portal.\nEmail: {email}\nPassword: {password}\n\nYou can now log in to view and track your orders."
        },
        NotificationChannel.SMS: "Portal Access Granted: Login to our customer portal with email {email}.",
        NotificationChannel.WHATSAPP: "Portal Access Granted: Login to our customer portal with email {email}."
    }
}

class SafeFormatter:
    """
    A safe formatter that ignores extra keywords and gracefully formats empty values
    instead of throwing KeyError.
    """
    def __init__(self, **kwargs: Any):
        self.kwargs: dict[str, str] = {k: (str(v) if v is not None else "") for k, v in kwargs.items()}

    def format(self, text: str) -> str:
        try:
            return text.format(**self.kwargs)
        except Exception:
            # Fallback to key recovery
            formatted = text
            for k, v in self.kwargs.items():
                formatted = formatted.replace(f"{{{k}}}", v)
            return formatted

def format_template(notification_type: NotificationType, channel: NotificationChannel, **kwargs: Any) -> tuple[str | None, str]:
    """
    Returns (subject, body) for Email channel, or (None, body) for SMS/WhatsApp.
    """
    type_templates = TEMPLATES.get(notification_type)
    if not type_templates:
        raise ValueError(f"No templates defined for notification type: {notification_type}")

    channel_template = type_templates.get(channel)
    if channel_template is None:
        raise ValueError(f"No template defined for channel {channel} on type {notification_type}")

    formatter = SafeFormatter(**kwargs)

    if channel == NotificationChannel.EMAIL:
        # channel_template is a dict with subject and body
        email_template: EmailTemplate = channel_template  # type: ignore[assignment]
        subject = formatter.format(email_template["subject"])
        body = formatter.format(email_template["body"])
        return subject, body
    else:
        # channel_template is a string
        body_template: str = channel_template  # type: ignore[assignment]
        body = formatter.format(body_template)
        return None, body
