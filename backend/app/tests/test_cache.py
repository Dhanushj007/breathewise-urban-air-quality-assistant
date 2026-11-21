from __future__ import annotations

import asyncio

import pytest
from redis.exceptions import ConnectionError

from app.services import cache


def test_ttl_cache_expires_entries_and_evicts_oldest(monkeypatch):
    now = [100.0]
    monkeypatch.setattr(cache.time, "monotonic", lambda: now[0])
    local = cache.TTLCache(ttl_seconds=10, max_entries=2)
    local.set("first", "one")
    now[0] += 1
    local.set("second", "two")
    now[0] += 1
    local.set("third", "three")
    assert local.get("first") is None
    assert local.get("second") == "two"
    now[0] += 10
    assert local.get("second") is None


def test_shared_cache_uses_local_cache_when_redis_is_unconfigured(monkeypatch):
    monkeypatch.setattr(cache, "_redis", None)
    local = cache.SharedTTLCache("test", ttl_seconds=30)

    asyncio.run(local.set("key", {"aqi": 45}))

    assert asyncio.run(local.get("key")) == {"aqi": 45}


def test_corrupt_redis_cache_entry_falls_back_to_valid_local_entry(monkeypatch, caplog):
    class BrokenValueRedis:
        async def get(self, _key):
            return "not-json"

    monkeypatch.setattr(cache, "_redis", BrokenValueRedis())
    local = cache.SharedTTLCache("test", ttl_seconds=30)
    local._local.set("key", '{"safe":true}')

    assert asyncio.run(local.get("key")) == {"safe": True}
    assert "Shared cache read failed" in caplog.text


def test_shared_store_connects_and_closes_cleanly(monkeypatch):
    class HealthyRedis:
        closed = False

        async def ping(self):
            return True

        async def aclose(self):
            self.closed = True

    redis = HealthyRedis()
    monkeypatch.setattr(cache, "_redis", None)
    monkeypatch.setattr(cache.settings, "redis_url", "redis://cache.internal/0")
    monkeypatch.setattr(cache.Redis, "from_url", lambda *_args, **_kwargs: redis)

    asyncio.run(cache.connect_shared_store())
    assert cache.get_redis_client() is redis
    asyncio.run(cache.close_shared_store())
    assert cache.get_redis_client() is None
    assert redis.closed is True


@pytest.mark.parametrize("app_env,raises", [("development", False), ("production", True)])
def test_unavailable_redis_is_a_dev_fallback_and_a_production_startup_error(
    monkeypatch, app_env, raises
):
    class UnavailableRedis:
        closed = False

        async def ping(self):
            raise ConnectionError("sensitive connection detail")

        async def aclose(self):
            self.closed = True

    redis = UnavailableRedis()
    monkeypatch.setattr(cache, "_redis", None)
    monkeypatch.setattr(cache.settings, "redis_url", "redis://cache.internal/0")
    monkeypatch.setattr(cache.settings, "app_env", app_env)
    monkeypatch.setattr(cache.Redis, "from_url", lambda *_args, **_kwargs: redis)

    if raises:
        with pytest.raises(RuntimeError, match="shared Redis service is unavailable"):
            asyncio.run(cache.connect_shared_store())
    else:
        asyncio.run(cache.connect_shared_store())
    assert cache.get_redis_client() is None
    assert redis.closed is True
