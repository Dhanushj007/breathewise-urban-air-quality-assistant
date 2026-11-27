"""HTTP API routes for air quality lookups, assistant chat, and daily routines."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, HTTPException, Query

from app.core.config import settings
from app.schemas.models import (
    AirQualityResponse,
    AssistantRequest,
    AssistantResponse,
    RoutineRequest,
    RoutineResponse,
)
from app.services import assistant, open_meteo, routine

router = APIRouter(prefix="/api")


@router.get("/health")
async def health() -> dict[str, object]:
    """Return service health and AI availability flags."""
    return {
        "status": "ok",
        "ai_configured": bool(settings.gemini_api_key),
        "mock_ai_enabled": settings.enable_mock_ai and settings.app_env == "development",
    }


@router.get("/air-quality", response_model=AirQualityResponse)
async def air_quality(
    city: Annotated[str, Query(min_length=2, max_length=80)],
) -> AirQualityResponse:
    """Fetch air quality estimates for a named city."""
    return await open_meteo.get_air_quality(city)


@router.get("/air-quality/coordinates", response_model=AirQualityResponse)
async def air_quality_coordinates(
    latitude: Annotated[float, Query(ge=-90, le=90)],
    longitude: Annotated[float, Query(ge=-180, le=180)],
) -> AirQualityResponse:
    """Fetch air quality estimates for geographic coordinates."""
    return await open_meteo.get_air_quality(latitude=latitude, longitude=longitude)


@router.post("/assistant", response_model=AssistantResponse)
async def chat(request: AssistantRequest) -> AssistantResponse:
    """Generate an air-quality assistant response for the user's message."""
    try:
        return await assistant.answer(request)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/routine", response_model=RoutineResponse)
async def daily_routine(request: RoutineRequest) -> RoutineResponse:
    """Build a personalized low-exposure daily routine."""
    return routine.build_routine(request)
