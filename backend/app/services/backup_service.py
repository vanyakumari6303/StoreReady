import uuid
from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.backup import BackupHistory

class BackupService:
    @staticmethod
    async def trigger_backup(db: AsyncSession, tenant_id: uuid.UUID, backup_type: str = "manual") -> BackupHistory:
        # Simulate database backup metadata generation
        timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
        file_name = f"backup_{tenant_id.hex}_{timestamp}.sql"
        
        # Create history record
        backup = BackupHistory(
            tenant_id=tenant_id,
            backup_type=backup_type,
            file_name=file_name,
            status="success"
        )
        db.add(backup)
        await db.flush()
        
        # Log to audit log
        from app.services.audit_log_service import create_audit_log
        await create_audit_log(
            db=db,
            tenant_id=tenant_id,
            user_id=uuid.UUID(int=0),  # System user
            action="database_backup",
            entity_type="backup",
            entity_id=backup.id,
            details={"file_name": file_name, "backup_type": backup_type}
        )
        
        return backup

    @staticmethod
    async def get_backup_history(db: AsyncSession, tenant_id: uuid.UUID) -> list[BackupHistory]:
        result = await db.execute(
            select(BackupHistory)
            .where(BackupHistory.tenant_id == tenant_id)
            .order_by(BackupHistory.created_at.desc())
        )
        return list(result.scalars().all())
