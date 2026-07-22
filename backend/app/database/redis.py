from redis.asyncio import Redis, ConnectionPool
from app.core.config import settings


def get_redis_pool() -> ConnectionPool:
    """Create and return a Redis connection pool."""
    # In docker-compose, Redis is reachable via the service name `redis`.
    # If settings still default to localhost, override for container environments.
    redis_url = settings.REDIS_URL
    import os
    is_docker = os.path.exists("/.dockerenv") or "@db" in settings.DATABASE_URL
    if is_docker and ("localhost" in redis_url or "127.0.0.1" in redis_url):
        redis_url = redis_url.replace("localhost", "redis").replace("127.0.0.1", "redis")

    return ConnectionPool.from_url(
        redis_url,
        max_connections=settings.REDIS_MAX_CONNECTIONS,
        socket_timeout=settings.REDIS_SOCKET_TIMEOUT,
        socket_connect_timeout=settings.REDIS_SOCKET_CONNECT_TIMEOUT,
        decode_responses=True,
    )


_redis_pool: ConnectionPool | None = None


async def get_redis_client() -> Redis:
    """Get a Redis client from the pool."""
    global _redis_pool
    if _redis_pool is None:
        _redis_pool = get_redis_pool()
    return Redis(connection_pool=_redis_pool)


async def close_redis_pool() -> None:
    """Close the Redis connection pool."""
    global _redis_pool
    if _redis_pool:
        await _redis_pool.disconnect()
        _redis_pool = None


class CacheManager:
    """Simple async cache manager using Redis."""

    def __init__(self, client: Redis | None = None):
        self._client = client

    @property
    async def client(self) -> Redis:
        if self._client is None:
            self._client = await get_redis_client()
        return self._client

    async def get(self, key: str) -> str | None:
        client = await self.client
        res = await client.get(key)
        if isinstance(res, bytes):
            return res.decode("utf-8")
        return res

    async def set(self, key: str, value: str, expire: int = 300) -> bool:
        client = await self.client
        res = await client.set(key, value, ex=expire)
        return bool(res)

    async def delete(self, key: str) -> int:
        client = await self.client
        return await client.delete(key)

    async def exists(self, key: str) -> bool:
        client = await self.client
        return await client.exists(key) > 0

    async def increment(self, key: str, amount: int = 1) -> int:
        client = await self.client
        return await client.incrby(key, amount)

    async def expire(self, key: str, seconds: int) -> bool:
        client = await self.client
        return await client.expire(key, seconds)

    async def get_json(self, key: str) -> dict | list | None:
        import json
        value = await self.get(key)
        if value:
            return json.loads(value)
        return None

    async def set_json(self, key: str, value: dict | list, expire: int = 300) -> bool:
        import json
        return await self.set(key, json.dumps(value), expire)


cache_manager = CacheManager()