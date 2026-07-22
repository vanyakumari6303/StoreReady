from __future__ import annotations
import enum
from sqlalchemy import Enum as SQLEnum

class UserRole(str, enum.Enum):
    OWNER = "owner"
    MANAGER = "manager"
    STAFF = "staff"
    CUSTOMER = "customer"

class StoreStatus(str, enum.Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    SUSPENDED = "suspended"

class TransactionType(str, enum.Enum):
    IN = "in"
    OUT = "out"

class PurchaseOrderStatus(str, enum.Enum):
    PENDING = "pending"
    RECEIVED = "received"
    CANCELLED = "cancelled"

class SalesOrderStatus(str, enum.Enum):
    PENDING = "pending"  # legacy
    PENDING_PAYMENT = "pending_payment"
    PROCESSING = "processing"
    PACKED = "packed"
    SHIPPED = "shipped"
    DELIVERED = "delivered"
    COMPLETED = "completed"  # legacy
    CANCELLED = "cancelled"
    REFUNDED = "refunded"

class PaymentStatus(str, enum.Enum):
    PENDING = "pending"
    COMPLETED = "completed"
    FAILED = "failed"
    REFUNDED = "refunded"

class PaymentProvider(str, enum.Enum):
    COD = "cod"
    RAZORPAY = "razorpay"

class CourierProvider(str, enum.Enum):
    SHIPROCKET = "shiprocket"
    DELHIVERY = "delhivery"
    FEDEX = "fedex"
    CUSTOM = "custom"

class ShipmentStatus(str, enum.Enum):
    PENDING = "pending"
    LABEL_CREATED = "label_created"
    PICKED_UP = "picked_up"
    IN_TRANSIT = "in_transit"
    OUT_FOR_DELIVERY = "out_for_delivery"
    DELIVERED = "delivered"
    FAILED_DELIVERY = "failed_delivery"
    RETURNED = "returned"

class AlertSeverity(str, enum.Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"
    INFO = "info"

class AlertType(str, enum.Enum):
    NEGATIVE_STOCK = "negative_stock"
    OUT_OF_STOCK = "out_of_stock"
    LOW_STOCK = "low_stock"
    STALE_PRODUCT = "stale_product"
    PENDING_PO_OVERDUE = "pending_po_overdue"

class AlertStatus(str, enum.Enum):
    OPEN = "open"
    RESOLVED = "resolved"
    DISMISSED = "dismissed"

class NotificationChannel(str, enum.Enum):
    EMAIL = "email"
    SMS = "sms"
    WHATSAPP = "whatsapp"

class NotificationStatus(str, enum.Enum):
    PENDING = "pending"
    SENT = "sent"
    FAILED = "failed"

class NotificationType(str, enum.Enum):
    ORDER_CREATED = "order_created"
    PAYMENT_INITIATED = "payment_initiated"
    PAYMENT_COMPLETED = "payment_completed"
    PAYMENT_FAILED = "payment_failed"
    ORDER_PROCESSING = "order_processing"
    ORDER_SHIPPED = "order_shipped"
    ORDER_DELIVERED = "order_delivered"
    ORDER_CANCELLED = "order_cancelled"
    ORDER_REFUNDED = "order_refunded"
    SHIPMENT_DISPATCHED = "shipment_dispatched"
    OUT_FOR_DELIVERY = "out_for_delivery"
    LOW_STOCK = "low_stock"
    OUT_OF_STOCK = "out_of_stock"
    PURCHASE_ORDER_RECEIVED = "purchase_order_received"
    PORTAL_ACCESS_GRANTED = "portal_access_granted"


class SettlementStatus(str, enum.Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    SETTLED = "settled"
    FAILED = "failed"
    CANCELLED = "cancelled"


class IdentityProvider(str, enum.Enum):
    LOCAL = "LOCAL"
    GOOGLE = "GOOGLE"
    PHONE = "PHONE"
    APPLE = "APPLE"
    MICROSOFT = "MICROSOFT"
    GITHUB = "GITHUB"


