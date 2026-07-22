from __future__ import annotations
import uuid
from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column
from app.database.base_class import TenantBaseModel

class BackupHistory(TenantBaseModel):
    __tablename__ = "backup_history"

    backup_type: Mapped[str] = mapped_column(String(50), nullable=False)  # e.g., "manual", "scheduled"
    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    status: Mapped[str] = mapped_column(String(50), nullable=False)       # e.g., "pending", "success", "failed"

