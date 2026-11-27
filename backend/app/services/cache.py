from __future__ import annotations

import json
import logging
import time

from redis.asyncio import Redis
from redis.exceptions import RedisError

from app.core.config import settings

logger = logging.getLogger(__name__)
_redis: Redis | None = None


class TTLCache:
    def __init__(self, ttl_seconds: int = 300, max_entries: int = 128) -> None:
        self.ttl_seconds = ttl_seconds
        self.max_entries = max_entries
        self._items: dict[str, tuple[float, str]] = {}

    @property
    def items(self) -> dict[str, tuple[float, str]]:
        return self._items

    def delete(self, key: str) -> None:
        self._items.pop(key, None)

    def get(self, key: str) -> str | None:
        cached = self._items.get(key)
        if cached is None:
            return None
        expires, value = cached
        if expires <= time.monotonic():
            self._items.pop(key, None)
            return None
        return value

    def set(self, key: str, value: str) -> None:
        now = time.monotonic()
        for old_key, (expiry, _) in list(self._items.items()):
            if expiry <= now:
                self._items.pop(old_key, None)
        if key not in self._items and len(self._items) >= self.max_entries:
            oldest = min(self._items, key=lambda item: self._items[item][0])
            self._items.pop(oldest, None)
        self._items[key] = (now + self.ttl_seconds, value)


class SharedTTLCache:
    def __init__(self, namespace: str, ttl_seconds: int, max_entries: int = 128) -> None:
        self.namespace = namespace
        self.ttl_seconds = ttl_seconds
        self._local = TTLCache(ttl_seconds, max_entries)

    @property
    def _items(self) -> dict[str, tuple[float, str]]:
        return self._local.items

    def _key(self, key: str) -> str:
        return f"breathewise:{self.namespace}:{key}"

    async def get(self, key: str) -> object | None:
        redis = _redis
        if redis is not None:
            try:
                value = await redis.get(self._key(key))
                if value is not None:
                    return json.loads(value)
            except (RedisError, json.JSONDecodeError, TypeError):
                logger.warning("Shared cache read failed; using the local cache.")
        value = self._local.get(key)
        if value is None:
            return None
        try:
            return json.loads(value)
        except json.JSONDecodeError:
            self._local.delete(key)
            return None

    async def set(self, key: str, value: object) -> None:
        serialized = json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
        self._local.set(key, serialized)
        redis = _redis
        if redis is not None:
            try:
                await redis.set(self._key(key), serialized, ex=self.ttl_seconds)
            except RedisError:
                logger.warning("Shared cache write failed; retaining the local cache entry.")


async def connect_shared_store() -> None:
    global _redis
    if not settings.redis_url:
        return
    candidate = Redis.from_url(
        settings.redis_url,
        decode_responses=True,
        socket_connect_timeout=2,
        socket_timeout=2,
        health_check_interval=30,
        max_connections=32,
    )
    try:
        await candidate.ping()
    except RedisError as exc:
        await candidate.aclose()
        if settings.app_env == "production":
            raise RuntimeError("The shared Redis service is unavailable.") from exc
        logger.warning(
            "Redis is unavailable; development uses process-local cache and rate limits."
        )
        return
    _redis = candidate


async def close_shared_store() -> None:
    global _redis
    if _redis is not None:
        await _redis.aclose()
        _redis = None


def get_redis_client() -> Redis | None:
    return _redis


air_cache = SharedTTLCache(namespace="air-quality", ttl_seconds=300)
geo_cache = SharedTTLCache(namespace="geocoding", ttl_seconds=3600)
