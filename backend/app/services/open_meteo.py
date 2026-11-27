from __future__ import annotations

import json
import math
import re
from datetime import UTC, datetime

import httpx
from fastapi import HTTPException
from pydantic import ValidationError

from app.core.config import settings
from app.schemas.models import AirQualityResponse, HourlyPoint, Pollutants
from app.services.aqi import aqi_category, safe_number
from app.services.cache import air_cache, geo_cache
from app.services.http import read_bounded_bytes

GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"
AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
_CITY_RE = re.compile(r"^[\wÀ-ÿ .,'’()\-]{2,80}$", re.UNICODE)


def _safe_coordinate(value: object, *, minimum: float, maximum: float) -> float | None:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    try:
        number = float(value)
    except OverflowError:
        return None
    if not math.isfinite(number) or not (minimum <= number <= maximum):
        return None
    return number


def validate_city(city: str) -> str:
    cleaned = " ".join(city.strip().split())
    if not _CITY_RE.fullmatch(cleaned) or not any(char.isalpha() for char in cleaned):
        raise HTTPException(status_code=422, detail="Enter a valid city name.")
    return cleaned


def _decode_json_object(body: bytes) -> dict[str, object]:
    data = json.loads(body)
    if not isinstance(data, dict):
        raise TypeError("Unexpected response shape")
    return data


async def _get_json(url: str, params: dict[str, object]) -> dict[str, object]:
    timeout = httpx.Timeout(settings.open_meteo_timeout_seconds)
    try:
        async with (
            httpx.AsyncClient(timeout=timeout, follow_redirects=False) as client,
            client.stream("GET", url, params=params) as response,
        ):
            body = await read_bounded_bytes(
                response,
                settings.max_upstream_body_bytes,
                "Upstream response exceeded the configured size limit.",
            )
        return _decode_json_object(body)
    except (httpx.HTTPError, TypeError, ValueError) as exc:
        raise HTTPException(
            status_code=502, detail="Air quality data is temporarily unavailable."
        ) from exc


async def _geocode(city: str) -> dict[str, object]:
    key = city.casefold()
    cached = await geo_cache.get(key)
    if isinstance(cached, dict):
        return cached
    data = await _get_json(
        GEOCODING_URL,
        {"name": city, "count": 1, "language": "en", "format": "json"},
    )
    results = data.get("results")
    if not isinstance(results, list) or not results:
        raise HTTPException(
            status_code=404,
            detail="No matching city was found. Try a nearby larger city.",
        )
    result = results[0]
    if (
        not isinstance(result, dict)
        or _safe_coordinate(result.get("latitude"), minimum=-90, maximum=90) is None
        or _safe_coordinate(result.get("longitude"), minimum=-180, maximum=180) is None
    ):
        raise HTTPException(
            status_code=502,
            detail="The location service returned incomplete coordinates.",
        )
    await geo_cache.set(key, result)
    return result


def _resolve_location_input(
    city: str | None,
    latitude: float | None,
    longitude: float | None,
) -> tuple[str, dict[str, object] | None, str]:
    if latitude is not None and longitude is not None:
        if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
            raise HTTPException(
                status_code=422, detail="Coordinates are outside the supported range."
            )
        city_label = "Current location"
        cache_key = f"coord:{latitude:.3f}:{longitude:.3f}"
        location: dict[str, object] = {
            "name": city_label,
            "country": "",
            "latitude": latitude,
            "longitude": longitude,
        }
        return cache_key, location, city_label

    if city is None:
        raise HTTPException(status_code=422, detail="Enter a city or allow location access.")
    validated_city = validate_city(city)
    return validated_city.casefold(), None, validated_city


def _parse_hourly_points(hourly: object) -> list[HourlyPoint]:
    hourly_map = hourly if isinstance(hourly, dict) else {}
    times = hourly_map.get("time") if isinstance(hourly_map.get("time"), list) else []
    fields = ("us_aqi", "pm2_5", "pm10")
    arrays = {
        name: hourly_map.get(name) if isinstance(hourly_map.get(name), list) else []
        for name in fields
    }
    points: list[HourlyPoint] = []
    for index, time_value in enumerate(times[:72]):
        if not isinstance(time_value, str):
            continue
        points.append(
            HourlyPoint(
                time=time_value,
                aqi=safe_number(arrays["us_aqi"][index]) if len(arrays["us_aqi"]) > index else None,
                pm2_5=safe_number(arrays["pm2_5"][index]) if len(arrays["pm2_5"]) > index else None,
                pm10=safe_number(arrays["pm10"][index]) if len(arrays["pm10"]) > index else None,
            )
        )
    return points


def _build_air_quality_response(
    location: dict[str, object],
    payload: dict[str, object],
    fallback_city: str,
    latitude: float,
    longitude: float,
) -> AirQualityResponse:
    current = payload.get("current") if isinstance(payload.get("current"), dict) else {}
    aqi = safe_number(current.get("us_aqi"))
    return AirQualityResponse(
        city=str(location.get("name", fallback_city)),
        country=str(location.get("country", "")),
        latitude=latitude,
        longitude=longitude,
        timezone=str(payload.get("timezone", "local time unavailable")),
        updated_at=datetime.now(UTC).isoformat(),
        aqi=aqi,
        category=aqi_category(aqi),
        pollutants=Pollutants(
            pm2_5=safe_number(current.get("pm2_5")),
            pm10=safe_number(current.get("pm10")),
            no2=safe_number(current.get("nitrogen_dioxide")),
            o3=safe_number(current.get("ozone")),
            so2=safe_number(current.get("sulphur_dioxide")),
            co=safe_number(current.get("carbon_monoxide")),
        ),
        hourly=_parse_hourly_points(payload.get("hourly")),
    )


async def get_air_quality(
    city: str | None = None,
    latitude: float | None = None,
    longitude: float | None = None,
) -> AirQualityResponse:
    cache_key, location, fallback_city = _resolve_location_input(city, latitude, longitude)
    cached = await air_cache.get(cache_key)
    if isinstance(cached, dict):
        try:
            return AirQualityResponse.model_validate(cached)
        except ValidationError:
            pass

    if location is None:
        location = await _geocode(fallback_city)
    resolved_lat = _safe_coordinate(location.get("latitude"), minimum=-90, maximum=90)
    resolved_lon = _safe_coordinate(location.get("longitude"), minimum=-180, maximum=180)
    if resolved_lat is None or resolved_lon is None:
        raise HTTPException(
            status_code=502,
            detail="The location service returned incomplete coordinates.",
        )

    params: dict[str, object] = {
        "latitude": resolved_lat,
        "longitude": resolved_lon,
        "current": "us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide",
        "hourly": "us_aqi,pm2_5,pm10",
        "past_hours": 24,
        "forecast_hours": 6,
        "timezone": "auto",
    }
    payload = await _get_json(AIR_QUALITY_URL, params)
    response = _build_air_quality_response(
        location, payload, fallback_city, resolved_lat, resolved_lon
    )
    await air_cache.set(cache_key, response.model_dump(mode="json"))
    return response
