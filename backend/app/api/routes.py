from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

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
    from app.core.config import settings

    return {
        "status": "ok",
        "ai_configured": bool(settings.gemini_api_key),
        "mock_ai_enabled": settings.enable_mock_ai and settings.app_env == "development",
    }


@router.get("/air-quality", response_model=AirQualityResponse)
async def air_quality(
    city: str = Query(min_length=2, max_length=80),
) -> AirQualityResponse:
    return await open_meteo.get_air_quality(city)


@router.get("/air-quality/coordinates", response_model=AirQualityResponse)
async def air_quality_coordinates(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
) -> AirQualityResponse:
    return await open_meteo.get_air_quality(latitude=latitude, longitude=longitude)


@router.post("/assistant", response_model=AssistantResponse)
async def chat(request: AssistantRequest) -> AssistantResponse:
    try:
        return await assistant.answer(request)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/routine", response_model=RoutineResponse)
async def daily_routine(request: RoutineRequest) -> RoutineResponse:
    return routine.build_routine(request)
