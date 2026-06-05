import re
import uuid
from datetime import datetime
from sqlalchemy import DateTime, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, declared_attr


def camel_to_snake(name: str) -> str:
    """
    Convert CamelCase strings to snake_case.
    e.g., TenantUser -> tenant_user
    """
    pattern = re.compile(r"(?<!^)(?=[A-Z])")
    return pattern.sub("_", name).lower()


class Base(DeclarativeBase):
    """
    SQLAlchemy Declarative Mapping base class.
    """
    pass


class BaseModel(Base):
    """
    Base model for non-tenant resources (e.g., Tenants).
    Includes UUID primary key and automatic timestamps.
    """
    __abstract__ = True

    @declared_attr.directive
    def __tablename__(cls) -> str:
        # Automatically generate __tablename__ based on class name
        # Append "s" for basic pluralization
        name = camel_to_snake(cls.__name__)
        if name.endswith("y"):
            return name[:-1] + "ies"
        elif name.endswith("s"):
            return name
        return name + "s"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
        unique=True,
        sort_order=-1,  # Place primary key first
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )


class TenantBaseModel(BaseModel):
    """
    Base model for tenant-scoped resources.
    Includes all BaseModel attributes plus tenant_id partition column.
    """
    __abstract__ = True

    tenant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        nullable=False,
        index=True,
    )
