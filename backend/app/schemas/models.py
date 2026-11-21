from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

AQICategory = Literal["Good", "Moderate", "Poor", "Very Poor", "Severe", "Unavailable"]


class Pollutants(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pm2_5: float | None = Field(default=None, ge=0, le=1_000_000)
    pm10: float | None = Field(default=None, ge=0, le=1_000_000)
    no2: float | None = Field(default=None, ge=0, le=1_000_000)
    o3: float | None = Field(default=None, ge=0, le=1_000_000)
    so2: float | None = Field(default=None, ge=0, le=1_000_000)
    co: float | None = Field(default=None, ge=0, le=1_000_000)


class HourlyPoint(BaseModel):
    time: str
    aqi: float | None = None
    pm2_5: float | None = None
    pm10: float | None = None


class AirQualityResponse(BaseModel):
    city: str
    country: str
    latitude: float
    longitude: float
    timezone: str
    source: str = "Open-Meteo Air Quality API · CAMS ENSEMBLE"
    source_url: str = "https://open-meteo.com/en/docs/air-quality-api"
    status: Literal["model_estimate"] = "model_estimate"
    updated_at: str
    aqi: float | None = None
    category: AQICategory
    pollutants: Pollutants
    hourly: list[HourlyPoint] = Field(default_factory=list)


class ChatMessage(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=2000)


class AssistantRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    message: str = Field(min_length=1, max_length=2000)
    city: str = Field(min_length=2, max_length=80)
    lifestyle: Literal["family", "student", "outdoor_worker", "sensitive", "general"] = "family"
    schedule: str = Field(default="", max_length=120)
    current_aqi: float | None = Field(default=None, ge=0, le=500)
    category: AQICategory = "Unavailable"
    pollutants: Pollutants | None = None
    history: list[ChatMessage] = Field(default_factory=list, max_length=8)

    @field_validator("city")
    @classmethod
    def safe_city(cls, value: str) -> str:
        if not any(character.isalpha() for character in value):
            raise ValueError("Enter a city name")
        return value


class RoutineRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    city: str = Field(min_length=2, max_length=80)
    schedule: str = Field(default="9:00–17:00", max_length=120)
    activity: Literal["light", "moderate", "high"] = "moderate"
    transport: Literal["transit", "car", "walk", "cycle", "remote"] = "transit"
    lifestyle: Literal["family", "student", "outdoor_worker", "sensitive", "general"] = "family"
    current_aqi: float | None = Field(default=None, ge=0, le=500)
    category: AQICategory = "Unavailable"

    @field_validator("city")
    @classmethod
    def safe_city(cls, value: str) -> str:
        if not any(character.isalpha() for character in value):
            raise ValueError("Enter a city name")
        return value.strip()


class RoutineBlock(BaseModel):
    period: Literal["Morning", "Afternoon", "Evening"]
    title: str
    recommendation: str
    impact: str


class RoutineResponse(BaseModel):
    city: str
    aqi_context: str
    schedule_context: str
    blocks: list[RoutineBlock]
    recommendation_source: Literal["rule_based"] = "rule_based"


class AssistantResponse(BaseModel):
    reply: str = Field(min_length=1, max_length=6000)
    provider: Literal["gemini", "development_mock", "unavailable"]
    configured: bool = True


class GeminiContentPart(BaseModel):
    model_config = ConfigDict(extra="ignore")

    type: str = Field(max_length=32)
    text: str | None = Field(default=None, max_length=20_000)


class GeminiStep(BaseModel):
    model_config = ConfigDict(extra="ignore")

    type: str = Field(max_length=32)
    content: list[GeminiContentPart] = Field(default_factory=list, max_length=64)


class GeminiInteractionResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    status: str = Field(min_length=1, max_length=32)
    steps: list[GeminiStep] = Field(default_factory=list, max_length=64)
