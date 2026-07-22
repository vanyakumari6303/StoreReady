# Import all models so Alembic autogenerate can detect the full schema.
# Order matters: parents before children.
from app.database.base_class import Base, BaseModel  # noqa: F401

from app.models.tenant import Tenant      # noqa: F401
from app.models.user import User          # noqa: F401
from app.models.store import Store        # noqa: F401
from app.models.supplier import Supplier  # noqa: F401
from app.models.product import Product    # noqa: F401
from app.models.inventory_transaction import InventoryTransaction  # noqa: F401
from app.models.purchase_order import PurchaseOrder  # noqa: F401
from app.models.purchase_order_item import PurchaseOrderItem  # noqa: F401
from app.models.customer import Customer  # noqa: F401
from app.models.sales_order import SalesOrder  # noqa: F401
from app.models.sales_order_item import SalesOrderItem  # noqa: F401
from app.models.audit_log import AuditLog  # noqa: F401
from app.models.alert import Alert         # noqa: F401
from app.models.cart import Cart           # noqa: F401
from app.models.cart_item import CartItem  # noqa: F401
from app.models.payment import Payment      # noqa: F401
from app.models.shipment import Shipment, ShipmentEvent  # noqa: F401
from app.models.notification import Notification, TenantNotificationSettings  # noqa: F401
from app.models.job import JobExecution  # noqa: F401
from app.models.backup import BackupHistory  # noqa: F401
from app.models.integration_settings import IntegrationSettings  # noqa: F401
from app.models.customer_address import CustomerAddress          # noqa: F401
from app.models.product_review import ProductReview              # noqa: F401
from app.models.wishlist_item import WishlistItem                # noqa: F401
from app.models.product_image import ProductImage                # noqa: F401
from app.models.product_analytics import ProductAnalytics        # noqa: F401


