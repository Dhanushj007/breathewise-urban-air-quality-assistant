from __future__ import annotations

import asyncio
import hashlib
import hmac
import logging
import secrets
import time
from collections import defaultdict, deque

from redis.exceptions import RedisError

from app.core.config import settings
from app.services.cache import get_redis_client

logger = logging.getLogger(__name__)
WINDOW_SECONDS = 60

_RATE_LIMIT_SCRIPT = """
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local member = ARGV[3]
local general_limit = tonumber(ARGV[4])
local assistant_limit = tonumber(ARGV[5])
local is_assistant = ARGV[6] == '1'
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - window)
redis.call('ZREMRANGEBYSCORE', KEYS[2], '-inf', now - window)
local general_count = tonumber(redis.call('ZCARD', KEYS[1]))
local assistant_count = tonumber(redis.call('ZCARD', KEYS[2]))
if general_count >= general_limit or (is_assistant and assistant_count >= assistant_limit) then
  return 0
end
redis.call('ZADD', KEYS[1], now, member)
redis.call('PEXPIRE', KEYS[1], window)
if is_assistant then
  redis.call('ZADD', KEYS[2], now, member)
  redis.call('PEXPIRE', KEYS[2], window)
end
return 1
"""


class RateLimitBackendUnavailableError(RuntimeError):
    """Raised when the shared Redis rate-limit backend is unreachable in production."""


class RateLimiter:
    def __init__(self) -> None:
        self._requests: dict[str, deque[float]] = defaultdict(deque)
        self._lock = asyncio.Lock()

    def _identity(self, client_ip: str) -> str:
        secret = settings.rate_limit_hmac_key.encode("utf-8")
        return hmac.new(secret, client_ip.encode("utf-8"), hashlib.sha256).hexdigest()

    async def allow(self, client_ip: str, *, assistant: bool) -> bool:
        identity = self._identity(client_ip)
        redis = get_redis_client()
        if redis is not None:
            try:
                now_ms = time.time_ns() // 1_000_000
                result = await redis.eval(
                    _RATE_LIMIT_SCRIPT,
                    2,
                    f"breathewise:rate:general:{identity}",
                    f"breathewise:rate:assistant:{identity}",
                    now_ms,
                    WINDOW_SECONDS * 1000,
                    f"{now_ms}:{secrets.token_hex(8)}",
                    settings.rate_limit_per_minute,
                    settings.ai_rate_limit_per_minute,
                    1 if assistant else 0,
                )
                return bool(result)
            except RedisError as exc:
                if settings.app_env == "production":
                    raise RateLimitBackendUnavailableError from exc
                logger.warning("Shared rate limiting failed; development is using local limits.")

        return await self._allow_local(identity, assistant=assistant)

    async def _allow_local(self, identity: str, *, assistant: bool) -> bool:
        now = time.monotonic()
        general_key = f"general:{identity}"
        assistant_key = f"assistant:{identity}"
        async with self._lock:
            for key, timestamps in list(self._requests.items()):
                while timestamps and timestamps[0] <= now - WINDOW_SECONDS:
                    timestamps.popleft()
                if not timestamps:
                    self._requests.pop(key, None)

            general = self._requests[general_key]
            ai = self._requests[assistant_key]
            if len(general) >= settings.rate_limit_per_minute:
                return False
            if assistant and len(ai) >= settings.ai_rate_limit_per_minute:
                return False
            general.append(now)
            if assistant:
                ai.append(now)
            return True

    def clear(self) -> None:
        self._requests.clear()


rate_limiter = RateLimiter()
