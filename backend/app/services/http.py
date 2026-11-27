from __future__ import annotations

from typing import TYPE_CHECKING, Protocol

if TYPE_CHECKING:
    from collections.abc import AsyncIterator


class SupportsByteStream(Protocol):
    """Minimal streaming HTTP response contract for bounded body reads."""

    def raise_for_status(self) -> object: ...

    def aiter_bytes(self) -> AsyncIterator[bytes]: ...


async def read_bounded_bytes(
    response: SupportsByteStream,
    max_bytes: int,
    limit_message: str,
) -> bytes:
    """Read a streaming response body up to ``max_bytes``, raising ValueError if exceeded."""
    response.raise_for_status()
    body = bytearray()
    async for chunk in response.aiter_bytes():
        if len(body) + len(chunk) > max_bytes:
            raise ValueError(limit_message)
        body.extend(chunk)
    return bytes(body)
