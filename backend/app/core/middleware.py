from __future__ import annotations

from typing import TYPE_CHECKING

from starlette.responses import JSONResponse

from app.core.rate_limit import RateLimitBackendUnavailableError, rate_limiter

if TYPE_CHECKING:
    from starlette.types import ASGIApp, Message, Receive, Scope, Send


class RequestSizeLimitMiddleware:
    def __init__(self, app: ASGIApp, max_bytes: int) -> None:
        self.app = app
        self.max_bytes = max_bytes

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http" or not scope.get("path", "").startswith("/api/"):
            await self.app(scope, receive, send)
            return

        if self._content_length_invalid_or_too_large(scope):
            await self._too_large(scope, receive, send)
            return

        body = await self._read_bounded_body(receive)
        if body is None:
            return
        if body is _BODY_TOO_LARGE:
            await self._too_large(scope, receive, send)
            return

        replayed = False

        async def replay_receive() -> Message:
            nonlocal replayed
            if replayed:
                return {"type": "http.disconnect"}
            replayed = True
            return {"type": "http.request", "body": body, "more_body": False}

        await self.app(scope, replay_receive, send)

    def _content_length_invalid_or_too_large(self, scope: Scope) -> bool:
        content_length = next(
            (value for key, value in scope.get("headers", []) if key.lower() == b"content-length"),
            None,
        )
        if content_length is None:
            return False
        try:
            return int(content_length) > self.max_bytes
        except ValueError:
            return True

    async def _read_bounded_body(self, receive: Receive) -> bytes | object | None:
        chunks: list[bytes] = []
        total = 0
        while True:
            message = await receive()
            if message["type"] == "http.disconnect":
                return None
            if message["type"] != "http.request":
                continue
            chunk = message.get("body", b"")
            total += len(chunk)
            if total > self.max_bytes:
                return _BODY_TOO_LARGE
            chunks.append(chunk)
            if not message.get("more_body", False):
                return b"".join(chunks)

    async def _too_large(self, scope: Scope, receive: Receive, send: Send) -> None:
        response = JSONResponse(status_code=413, content={"detail": "Request body is too large."})
        await response(scope, receive, send)


_BODY_TOO_LARGE = object()


class RateLimitMiddleware:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        path = scope.get("path", "")
        method = scope.get("method", "GET")
        if (
            scope["type"] != "http"
            or method not in {"GET", "POST"}
            or not path.startswith("/api/")
            or path == "/api/health"
        ):
            await self.app(scope, receive, send)
            return

        client = scope.get("client")
        client_ip = client[0] if client else "unknown"
        try:
            allowed = await rate_limiter.allow(client_ip, assistant=path == "/api/assistant")
        except RateLimitBackendUnavailableError:
            response = JSONResponse(
                status_code=503,
                content={"detail": "Request protection is temporarily unavailable."},
            )
            await response(scope, receive, send)
            return
        if not allowed:
            response = JSONResponse(
                status_code=429,
                content={"detail": "Too many requests. Please wait a moment and try again."},
                headers={"Retry-After": "60"},
            )
            await response(scope, receive, send)
            return
        await self.app(scope, receive, send)


class SecurityHeadersMiddleware:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_with_headers(message: Message) -> None:
            if message["type"] == "http.response.start":
                headers = list(message.get("headers", []))
                safe_headers = [
                    (b"x-content-type-options", b"nosniff"),
                    (b"x-frame-options", b"DENY"),
                    (b"referrer-policy", b"no-referrer"),
                    (
                        b"permissions-policy",
                        b"geolocation=(self), camera=(), microphone=()",
                    ),
                    (b"cache-control", b"no-store"),
                ]
                if scope.get("scheme") == "https":
                    safe_headers.append(
                        (
                            b"strict-transport-security",
                            b"max-age=63072000; includeSubDomains",
                        )
                    )
                if scope.get("path", "").startswith("/api/"):
                    safe_headers.append(
                        (
                            b"content-security-policy",
                            b"default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
                        )
                    )
                existing = {key.lower() for key, _ in headers}
                headers.extend((key, value) for key, value in safe_headers if key not in existing)
                message["headers"] = headers
            await send(message)

        await self.app(scope, receive, send_with_headers)
