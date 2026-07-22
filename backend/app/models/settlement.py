from __future__ import annotations
import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import TYPE_CHECKING
from sqlalchemy import ForeignKey, String, Numeric, Enum, JSON, DateTime
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base_class import TenantBaseModel
from app.models.enums import SettlementStatus

if TYPE_CHECKING:
    from app.models.payment import Payment
    from app.models.tenant import Tenant


class Settlement(TenantBaseModel):
    """
    Settlement represents a Razorpay settlement (payout) for a tenant.
    Tracks T+2/T+3 disbursements from Razorpay to the merchant's bank account.
    """
    __tablename__ = "settlements"

    tenant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("tenants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    payment_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("payments.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    razorpay_settlement_id: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        unique=True,
        index=True,
    )
    razorpay_payment_id: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
        index=True,
    )
    amount: Mapped[Decimal] = mapped_column(
        Numeric(precision=12, scale=2),
        nullable=False,
    )
    fees: Mapped[Decimal] = mapped_column(
        Numeric(precision=12, scale=2),
        nullable=False,
        default=Decimal("0.00"),
    )
    currency: Mapped[str] = mapped_column(
        String(10),
        nullable=False,
        default="INR",
    )
    status: Mapped[SettlementStatus] = mapped_column(
        Enum(SettlementStatus, native_enum=False, length=50),
        nullable=False,
        default=SettlementStatus.PENDING,
        index=True,
    )
    utr: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )
    bank_reference: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )
    initiated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    settled_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    metadata_json: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True,
    )

    # Relationships
    tenant: Mapped["Tenant"] = relationship("Tenant", back_populates="settlements")
    payment: Mapped["Payment"] = relationship("Payment", back_populates="settlements")