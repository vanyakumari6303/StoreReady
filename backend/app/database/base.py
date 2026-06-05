# Import all models so Alembic autogenerate can detect the full schema.
# Order matters: parents before children.
from app.database.base_class import Base, BaseModel  # noqa: F401

from app.models.tenant import Tenant      # noqa: F401
from app.models.user import User          # noqa: F401
from app.models.store import Store        # noqa: F401
from app.models.supplier import Supplier  # noqa: F401
from app.models.product import Product    # noqa: F401
from app.models.inventory_transaction import InventoryTransaction  # noqa: F401
