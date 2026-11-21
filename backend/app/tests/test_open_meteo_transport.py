from __future__ import annotations

import asyncio

import httpx
import pytest
from fastapi import HTTPException

from app.core.config import settings
from app.services import open_meteo


def _install_transport(monkeypatch, handler):
    client_type = httpx.AsyncClient
    transport = httpx.MockTransport(handler)

    def create_client(*, timeout, follow_redirects):
        return client_type(
            transport=transport,
            timeout=timeout,
            follow_redirects=follow_redirects,
        )

    monkeypatch.setattr(open_meteo.httpx, "AsyncClient", create_client)


def test_get_json_streams_and_validates_external_json(monkeypatch):
    def handler(request):
        assert request.url.params["name"] == "New Delhi"
        return httpx.Response(200, json={"results": [{"name": "New Delhi"}]})

    _install_transport(monkeypatch, handler)

    result = asyncio.run(open_meteo._get_json("https://source.test/search", {"name": "New Delhi"}))

    assert result == {"results": [{"name": "New Delhi"}]}


@pytest.mark.parametrize(
    "response_content,max_bytes",
    [(b"[]", 100), (b'{"too":"large"}', 4)],
)
def test_get_json_rejects_wrong_shapes_and_oversized_bodies(
    monkeypatch, response_content, max_bytes
):
    monkeypatch.setattr(settings, "max_upstream_body_bytes", max_bytes)
    _install_transport(
        monkeypatch,
        lambda _request: httpx.Response(200, content=response_content),
    )

    with pytest.raises(HTTPException) as error:
        asyncio.run(open_meteo._get_json("https://source.test/data", {}))

    assert error.value.status_code == 502
    assert error.value.detail == "Air quality data is temporarily unavailable."


def test_get_json_redacts_upstream_transport_errors(monkeypatch):
    def failed(request):
        raise httpx.ConnectError("secret host and credentials", request=request)

    _install_transport(monkeypatch, failed)

    with pytest.raises(HTTPException) as error:
        asyncio.run(open_meteo._get_json("https://source.test/data", {}))

    assert error.value.status_code == 502
    assert "secret" not in error.value.detail


@pytest.mark.parametrize(
    "results,status_code",
    [([], 404), ([{"name": "Bad place", "latitude": None, "longitude": 0}], 502)],
)
def test_geocode_reports_missing_and_incomplete_locations(monkeypatch, results, status_code):
    async def empty_cache(_key):
        return None

    async def source(_url, _params):
        return {"results": results}

    monkeypatch.setattr(open_meteo.geo_cache, "get", empty_cache)
    monkeypatch.setattr(open_meteo, "_get_json", source)

    with pytest.raises(HTTPException) as error:
        asyncio.run(open_meteo._geocode("Nowhereville"))

    assert error.value.status_code == status_code
