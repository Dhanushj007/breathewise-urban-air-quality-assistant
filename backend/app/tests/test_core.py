from __future__ import annotations

import asyncio
from typing import ClassVar

import pytest
from redis.exceptions import ConnectionError

from app.core.config import Settings, settings
from app.core.rate_limit import RateLimitBackendUnavailableError, RateLimiter
from app.services import cache


def test_settings_validate_exact_origins_and_redis_for_production():
    with pytest.raises(ValueError, match=r"exact HTTP\(S\) origins"):
        Settings(allowed_origins=("*",))

    with pytest.raises(ValueError, match="REDIS_URL is required"):
        Settings(app_env="production", allowed_origins=("https://breathewise.example",))

    production = Settings(
        app_env="production",
        allowed_origins=("https://breathewise.example",),
        redis_url="rediss://cache.example:6379/0",
        rate_limit_hmac_key="x" * 32,
    )
    assert production.app_env == "production"


def test_settings_reject_invalid_limits(monkeypatch):
    monkeypatch.setenv("RATE_LIMIT_PER_MINUTE", "0")
    with pytest.raises(ValueError, match="RATE_LIMIT_PER_MINUTE"):
        Settings()


def test_shared_cache_round_trips_json_values(monkeypatch):
    class MemoryRedis:
        values: ClassVar[dict[str, str]] = {}

        async def get(self, key):
            return self.values.get(key)

        async def set(self, key, value, ex):
            assert ex == cache.air_cache.ttl_seconds
            self.values[key] = value

    memory_redis = MemoryRedis()
    monkeypatch.setattr(cache, "_redis", memory_redis)
    cache.air_cache._items.clear()
    asyncio.run(cache.air_cache.set("test-coordinate", {"aqi": 45, "category": "Good"}))
    assert asyncio.run(cache.air_cache.get("test-coordinate")) == {
        "aqi": 45,
        "category": "Good",
    }
    cache.air_cache._items.clear()


def test_redis_rate_limit_is_shared_between_instances_and_hashes_client_ip(monkeypatch):
    class MemoryRedis:
        scores: ClassVar[dict[str, dict[str, int]]] = {}

        async def eval(self, _script, num_keys, *args):
            assert num_keys == 2
            general_key, assistant_key = args[:2]
            now, window, member = int(args[2]), int(args[3]), args[4]
            general_limit, assistant_limit, is_assistant = (
                int(args[5]),
                int(args[6]),
                args[7] == 1,
            )
            for key in (general_key, assistant_key):
                scores = self.scores.setdefault(key, {})
                for old_member, score in list(scores.items()):
                    if score <= now - window:
                        scores.pop(old_member)
            if len(self.scores[general_key]) >= general_limit or (
                is_assistant and len(self.scores[assistant_key]) >= assistant_limit
            ):
                return 0
            self.scores[general_key][member] = now
            if is_assistant:
                self.scores[assistant_key][member] = now
            return 1

    monkeypatch.setattr(cache, "_redis", MemoryRedis())
    monkeypatch.setattr(settings, "ai_rate_limit_per_minute", 1)
    monkeypatch.setattr(settings, "rate_limit_per_minute", 5)
    monkeypatch.setattr(settings, "app_env", "production")
    first_instance, second_instance = RateLimiter(), RateLimiter()
    assert asyncio.run(first_instance.allow("203.0.113.15", assistant=True)) is True
    assert asyncio.run(second_instance.allow("203.0.113.15", assistant=True)) is False
    keys = list(cache._redis.scores)
    assert all("203.0.113.15" not in key for key in keys)


def test_production_rate_limiting_fails_closed_if_redis_is_down(monkeypatch):
    class BrokenRedis:
        async def eval(self, *_args):
            raise ConnectionError("private connection string")

    monkeypatch.setattr(cache, "_redis", BrokenRedis())
    monkeypatch.setattr(settings, "app_env", "production")
    with pytest.raises(RateLimitBackendUnavailableError):
        asyncio.run(RateLimiter().allow("192.0.2.10", assistant=False))
