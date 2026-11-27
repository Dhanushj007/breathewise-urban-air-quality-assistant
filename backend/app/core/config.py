from __future__ import annotations

import os
from dataclasses import dataclass, field
from urllib.parse import urlsplit

from dotenv import load_dotenv

load_dotenv()


def _positive_int(name: str, fallback: int) -> int:
    raw = os.getenv(name)
    if raw is None:
        return fallback
    try:
        value = int(raw)
    except ValueError as exc:
        raise ValueError(f"{name} must be a positive integer.") from exc
    if value < 1:
        raise ValueError(f"{name} must be a positive integer.")
    return value


def _allowed_origins() -> tuple[str, ...]:
    return tuple(
        origin.strip().rstrip("/")
        for origin in os.getenv(
            "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    )


@dataclass
class Settings:
    app_env: str = field(
        default_factory=lambda: os.getenv("APP_ENV", "development").strip().lower()
    )
    gemini_api_key: str = field(default_factory=lambda: os.getenv("GEMINI_API_KEY", "").strip())
    gemini_model: str = field(
        default_factory=lambda: os.getenv("GEMINI_MODEL", "gemini-3.8-flash").strip()
    )
    enable_mock_ai: bool = field(
        default_factory=lambda: os.getenv("ENABLE_MOCK_AI", "false").strip().lower() == "true"
    )
    allowed_origins: tuple[str, ...] = field(default_factory=_allowed_origins)
    redis_url: str = field(default_factory=lambda: os.getenv("REDIS_URL", "").strip())
    rate_limit_hmac_key: str = field(
        default_factory=lambda: os.getenv("RATE_LIMIT_HMAC_KEY", "development-only-rate-limit-key")
    )
    rate_limit_per_minute: int = field(
        default_factory=lambda: _positive_int("RATE_LIMIT_PER_MINUTE", 60)
    )
    ai_rate_limit_per_minute: int = field(
        default_factory=lambda: _positive_int("AI_RATE_LIMIT_PER_MINUTE", 10)
    )
    open_meteo_timeout_seconds: int = field(
        default_factory=lambda: _positive_int("OPEN_METEO_TIMEOUT_SECONDS", 8)
    )
    gemini_timeout_seconds: int = field(
        default_factory=lambda: _positive_int("GEMINI_TIMEOUT_SECONDS", 20)
    )
    max_request_body_bytes: int = field(
        default_factory=lambda: _positive_int("MAX_REQUEST_BODY_BYTES", 65_536)
    )
    max_upstream_body_bytes: int = field(
        default_factory=lambda: _positive_int("MAX_UPSTREAM_BODY_BYTES", 1_000_000)
    )

    def __post_init__(self) -> None:
        if self.app_env not in {"development", "test", "production"}:
            raise ValueError("APP_ENV must be development, test, or production.")
        if not self.gemini_model or len(self.gemini_model) > 120:
            raise ValueError(
                "GEMINI_MODEL must be a non-empty model identifier under 120 characters."
            )
        if self.app_env == "production" and self.enable_mock_ai:
            raise ValueError("ENABLE_MOCK_AI cannot be enabled in production.")

        self._validate_origins()
        self._validate_redis_url()
        if self.app_env == "production":
            self._validate_production_settings()

    def _validate_origins(self) -> None:
        for origin in self.allowed_origins:
            parsed = urlsplit(origin)
            if (
                parsed.scheme not in {"http", "https"}
                or not parsed.hostname
                or parsed.username
                or parsed.password
                or parsed.path not in {"", "/"}
                or parsed.query
                or parsed.fragment
                or "*" in origin
            ):
                raise ValueError("ALLOWED_ORIGINS must contain exact HTTP(S) origins only.")

    def _validate_redis_url(self) -> None:
        if not self.redis_url:
            return
        redis = urlsplit(self.redis_url)
        if redis.scheme not in {"redis", "rediss"} or not redis.hostname:
            raise ValueError("REDIS_URL must be a redis:// or rediss:// URL.")

    def _validate_production_settings(self) -> None:
        if not self.allowed_origins or any(
            urlsplit(origin).hostname in {"localhost", "127.0.0.1", "::1"}
            for origin in self.allowed_origins
        ):
            raise ValueError("Production ALLOWED_ORIGINS must list deployed frontend origins only.")
        if not self.redis_url:
            raise ValueError(
                "REDIS_URL is required in production for shared rate limiting and caching."
            )
        if len(self.rate_limit_hmac_key) < 32:
            raise ValueError(
                "RATE_LIMIT_HMAC_KEY must contain at least 32 characters in production."
            )


settings = Settings()
