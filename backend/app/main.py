from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from typing import TYPE_CHECKING

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import router
from app.core.config import settings
from app.core.middleware import (
    RateLimitMiddleware,
    RequestSizeLimitMiddleware,
    SecurityHeadersMiddleware,
)
from app.services.cache import close_shared_store, connect_shared_store

if TYPE_CHECKING:
    from collections.abc import AsyncIterator

logger = logging.getLogger(__name__)


class PrivacySafeAccessFilter(logging.Filter):
    """Remove client addresses and query strings from Uvicorn access messages."""

    def filter(self, record: logging.LogRecord) -> bool:
        args = record.args
        if isinstance(args, tuple) and len(args) >= 5:
            safe_path = str(args[2]).split("?", 1)[0]
            record.args = ("[client]", args[1], safe_path, args[3], args[4], *args[5:])
        return True


logging.getLogger("uvicorn.access").addFilter(PrivacySafeAccessFilter())


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    await connect_shared_store()
    try:
        yield
    finally:
        await close_shared_store()


app = FastAPI(
    title="BreatheWise API",
    description="Location-specific, model-based air quality context and practical low-emission routines.",
    version="1.0.0",
    docs_url="/docs" if settings.app_env != "production" else None,
    redoc_url=None,
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.allowed_origins),
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
    max_age=600,
)
app.add_middleware(RequestSizeLimitMiddleware, max_bytes=settings.max_request_body_bytes)
app.add_middleware(RateLimitMiddleware)
app.add_middleware(SecurityHeadersMiddleware)


@app.exception_handler(Exception)
async def safe_unhandled_error(_: Request, exc: Exception) -> JSONResponse:
    logger.error("Unhandled request failed (%s).", type(exc).__name__)
    return JSONResponse(status_code=500, content={"detail": "Internal server error."})


@app.get("/")
async def root() -> dict[str, str]:
    return {"name": "BreatheWise API", "health": "/api/health"}


app.include_router(router)
