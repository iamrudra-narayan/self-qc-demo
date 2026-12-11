"""Async PostgreSQL connection pool (asyncpg only).

Usage:
    async with DBHelper.acquire() as conn:
        row = await conn.fetchrow("SELECT ...", arg)

    async with DBHelper.transaction() as conn:
        await conn.execute("INSERT ...", arg)

Initialise the pool once from the FastAPI lifespan (`init_pool`) and close it on
shutdown (`close_pool`). Connections are always returned to the pool automatically.
"""

import asyncio
import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import ClassVar

import asyncpg

from common.config import settings

logger = logging.getLogger(__name__)

ACQUIRE_TIMEOUT_SECONDS = 10.0
CLOSE_TIMEOUT_SECONDS = 10.0
MAX_INACTIVE_CONNECTION_LIFETIME_SECONDS = 300.0


class DBHelper:
    """Process-wide asyncpg pool manager (singleton via class-level state)."""

    _pool: ClassVar[asyncpg.Pool | None] = None
    _lock: ClassVar[asyncio.Lock | None] = None

    @classmethod
    def is_configured(cls) -> bool:
        return bool(settings.POSTGRES_HOST and settings.POSTGRES_DATABASE and settings.POSTGRES_USER)

    @classmethod
    def _get_lock(cls) -> asyncio.Lock:
        # Created lazily so the lock binds to the running event loop, not at import time.
        if cls._lock is None:
            cls._lock = asyncio.Lock()
        return cls._lock

    @classmethod
    async def init_pool(cls) -> asyncpg.Pool:
        """Create the pool once (double-checked under a lock). Safe to call repeatedly."""
        if cls._pool is not None:
            return cls._pool

        async with cls._get_lock():
            if cls._pool is None:
                if not cls.is_configured():
                    raise RuntimeError(
                        "PostgreSQL is not configured. Set POSTGRES_HOST, POSTGRES_DATABASE and POSTGRES_USER."
                    )
                cls._pool = await asyncpg.create_pool(
                    host=settings.POSTGRES_HOST,
                    port=settings.POSTGRES_PORT,
                    database=settings.POSTGRES_DATABASE,
                    user=settings.POSTGRES_USER,
                    password=settings.POSTGRES_PASSWORD,
                    ssl=settings.POSTGRES_SSL_MODE,
                    min_size=settings.DB_POOL_MIN_SIZE,
                    max_size=settings.DB_POOL_MAX_SIZE,
                    command_timeout=settings.DB_COMMAND_TIMEOUT,
                    max_inactive_connection_lifetime=MAX_INACTIVE_CONNECTION_LIFETIME_SECONDS,
                    statement_cache_size=settings.DB_STATEMENT_CACHE_SIZE,
                )
                logger.info(
                    "PostgreSQL pool ready (min=%s, max=%s)",
                    settings.DB_POOL_MIN_SIZE,
                    settings.DB_POOL_MAX_SIZE,
                )
        return cls._pool

    @classmethod
    async def get_pool(cls) -> asyncpg.Pool:
        """Return the shared pool, initialising it lazily if startup did not."""
        if cls._pool is None:
            return await cls.init_pool()
        return cls._pool

    @classmethod
    async def close_pool(cls) -> None:
        """Gracefully close the pool; force-terminate if connections do not close in time."""
        async with cls._get_lock():
            pool, cls._pool = cls._pool, None
            if pool is None:
                return
            try:
                await asyncio.wait_for(pool.close(), timeout=CLOSE_TIMEOUT_SECONDS)
            except TimeoutError:
                logger.warning("PostgreSQL pool did not close in %ss; terminating.", CLOSE_TIMEOUT_SECONDS)
                pool.terminate()
            logger.info("PostgreSQL pool closed.")

    @classmethod
    @asynccontextmanager
    async def acquire(cls) -> AsyncIterator[asyncpg.Connection]:
        """Borrow a connection from the pool and release it automatically."""
        pool = await cls.get_pool()
        async with pool.acquire(timeout=ACQUIRE_TIMEOUT_SECONDS) as conn:
            yield conn

    @classmethod
    @asynccontextmanager
    async def transaction(cls, isolation: str | None = None) -> AsyncIterator[asyncpg.Connection]:
        """Borrow a connection and wrap the block in a transaction (commit on exit, rollback on error)."""
        async with cls.acquire() as conn:
            async with conn.transaction(isolation=isolation):
                yield conn

    @classmethod
    async def health_check(cls) -> bool:
        """Lightweight connectivity check. Never raises."""
        if not cls.is_configured():
            return False
        try:
            async with cls.acquire() as conn:
                return await conn.fetchval("SELECT 1") == 1
        except Exception:
            logger.warning("Database health check failed.", exc_info=True)
            return False
