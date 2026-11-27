from __future__ import annotations

from app.schemas.models import RoutineBlock, RoutineRequest, RoutineResponse

_COMMUTE_GUIDANCE: dict[str, str] = {
    "transit": "Keep the transit trip, and reduce unnecessary car trips where a practical alternative exists.",
    "car": "Combine errands into one trip, avoid idling, and consider transit or carpooling when practical.",
    "walk": "Choose a quieter route and check the latest local conditions before a longer outdoor trip.",
    "cycle": "Use a lower-traffic route and shift the ride indoors if air quality worsens or you feel symptoms.",
    "remote": "Remote work avoids a commute today; combine errands and avoid unnecessary vehicle starts.",
}
_SENSITIVE_LIFESTYLES = frozenset({"family", "sensitive", "outdoor_worker"})


def _outdoor_guidance(aqi: float | None, activity: str) -> str:
    if aqi is not None and aqi > 200:
        return "Keep outdoor exertion brief and essential; move high-intensity exercise indoors and follow local air-quality alerts."
    if aqi is None or aqi > 100:
        if activity == "high":
            return "Move high-intensity exercise indoors; if outside, choose a shorter, lower-effort route away from busy roads."
        return "Consider a shorter, lower-effort activity away from busy roads, especially for sensitive people."
    if activity in {"light", "moderate"}:
        return "If local conditions remain similar, a walk or cycle on a quieter route is a lower-emission option."
    return (
        "Choose a quieter route and check local conditions before a more strenuous outdoor session."
    )


def _evening_guidance(severe: bool) -> str:
    if severe:
        return "Keep windows closed during severe pollution; use a correctly sized, maintained air cleaner if available and avoid indoor smoke sources. Ventilate only when outdoor conditions improve."
    return "Ventilate briefly when outdoor air is cleaner, use a kitchen exhaust vent while cooking, and avoid candles or smoke indoors."


def build_routine(request: RoutineRequest) -> RoutineResponse:
    aqi = request.current_aqi
    severe = aqi is not None and aqi > 200
    commute = _COMMUTE_GUIDANCE[request.transport]
    outdoor = _outdoor_guidance(aqi, request.activity)
    indoor_suffix = (
        "Build in indoor breaks for anyone more sensitive to pollution."
        if request.lifestyle in _SENSITIVE_LIFESTYLES
        else "Keep windows closed during visible haze or nearby traffic peaks."
    )
    morning = f"Before leaving, check the latest {request.city} air update and plan around your {request.schedule} schedule. {commute}"
    afternoon = f"{outdoor} {indoor_suffix}"
    evening = _evening_guidance(severe)
    blocks = [
        RoutineBlock(
            period="Morning",
            title="Plan a cleaner start",
            recommendation=morning,
            impact="Checking conditions first can help you avoid the most polluted periods and unnecessary exposure.",
        ),
        RoutineBlock(
            period="Afternoon",
            title="Match activity to the air",
            recommendation=afternoon,
            impact="Less outdoor exertion during polluted periods reduces time spent breathing harder near pollution.",
        ),
        RoutineBlock(
            period="Evening",
            title="Reset indoor air",
            recommendation=evening,
            impact="Reducing smoke and particles indoors supports cleaner shared spaces; benefits depend on the home and ventilation.",
        ),
    ]
    return RoutineResponse(
        city=request.city,
        aqi_context=request.category
        if aqi is not None
        else "Live AQI unavailable; use local authority updates",
        schedule_context=request.schedule,
        blocks=blocks,
    )
