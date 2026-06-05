import enum
from sqlalchemy import Enum as SQLEnum

class UserRole(str, enum.Enum):
    OWNER = "owner"
    MANAGER = "manager"
    STAFF = "staff"

class StoreStatus(str, enum.Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    SUSPENDED = "suspended"

class TransactionType(str, enum.Enum):
    IN = "in"
    OUT = "out"
