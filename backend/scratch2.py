from sqlalchemy import Enum
from app.models.enums import AlertStatus
from sqlalchemy.dialects.postgresql.asyncpg import PGDialect_asyncpg

enum_type = Enum(AlertStatus, native_enum=False)
dialect = PGDialect_asyncpg()
processor = enum_type.bind_processor(dialect)
print("Processed OPEN:", processor(AlertStatus.OPEN))
print("Processed RESOLVED:", processor(AlertStatus.RESOLVED))
