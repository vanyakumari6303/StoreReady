from collections.abc import AsyncGenerator
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from app.core.config import settings

# Determine if engine logs SQL statements
echo_sql = settings.ENVIRONMENT == "development"

# Connection pooling configurations (suitable for production PostgreSQL instances)
pool_config = {}
if not settings.DATABASE_URL.startswith("sqlite"):
    pool_config = {
        "pool_size": 20,
        "max_overflow": 10,
        "pool_timeout": 30,
        "pool_recycle": 1800,  # recycle connections after 30 minutes
        "pool_pre_ping": True,  # test connection validity before use
    }

# Create asynchronous database engine
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=echo_sql,
    future=True,
    **pool_config,
)

# Async session factory
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """
    FastAPI dependency yielding a scoped database session per request.
    Closes the session upon request completion.
    """
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
