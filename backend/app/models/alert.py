from __future__ import annotations
import uuid
from typing import TYPE_CHECKING
from sqlalchemy import DateTime, ForeignKey, Index, String, Text, text, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base_class import BaseModel
from app.models.enums import AlertSeverity, AlertType, AlertStatus

if TYPE_CHECKING:
    from app.models.tenant import Tenant


class Alert(BaseModel):
    """
    Alert represents an actionable notification for a Tenant regarding inventory issues.
    """
    tenant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("tenants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    entity_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        nullable=True,
        index=True,
    )
    entity_type: Mapped[str] = mapped_column(String(50), nullable=True)

    alert_type: Mapped[AlertType] = mapped_column(Enum(AlertType, native_enum=False, length=50), nullable=False, index=True)
    severity: Mapped[AlertSeverity] = mapped_column(Enum(AlertSeverity, native_enum=False, length=50), nullable=False, index=True)
    status: Mapped[AlertStatus] = mapped_column(Enum(AlertStatus, native_enum=False, length=50), default=AlertStatus.OPEN, nullable=False, index=True)

    message: Mapped[str] = mapped_column(Text, nullable=False)
    resolved_at: Mapped[DateTime] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    tenant: Mapped["Tenant"] = relationship(  # noqa: F821
        "Tenant", back_populates="alerts"
    )

    __table_args__ = (
        Index(
            "ix_unique_open_alert",
            "tenant_id",
            "alert_type",
            "entity_id",
            unique=True,
            postgresql_where=text("status = 'OPEN'"),
        ),
    )

