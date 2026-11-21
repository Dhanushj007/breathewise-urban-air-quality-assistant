from __future__ import annotations

from app.schemas.models import RoutineBlock, RoutineRequest, RoutineResponse


def build_routine(request: RoutineRequest) -> RoutineResponse:
    aqi = request.current_aqi
    elevated = aqi is None or aqi > 100
    severe = aqi is not None and aqi > 200
    if severe:
        outdoor = "Keep outdoor exertion brief and essential; move high-intensity exercise indoors and follow local air-quality alerts."
    elif elevated:
        outdoor = (
            "Move high-intensity exercise indoors; if outside, choose a shorter, lower-effort route away from busy roads."
            if request.activity == "high"
            else "Consider a shorter, lower-effort activity away from busy roads, especially for sensitive people."
        )
    else:
        outdoor = (
            "If local conditions remain similar, a walk or cycle on a quieter route is a lower-emission option."
            if request.activity in {"light", "moderate"}
            else "Choose a quieter route and check local conditions before a more strenuous outdoor session."
        )
    commute = {
        "transit": "Keep the transit trip, and reduce unnecessary car trips where a practical alternative exists.",
        "car": "Combine errands into one trip, avoid idling, and consider transit or carpooling when practical.",
        "walk": "Choose a quieter route and check the latest local conditions before a longer outdoor trip.",
        "cycle": "Use a lower-traffic route and shift the ride indoors if air quality worsens or you feel symptoms.",
        "remote": "Remote work avoids a commute today; combine errands and avoid unnecessary vehicle starts.",
    }[request.transport]
    sensitivity = request.lifestyle in {"family", "sensitive", "outdoor_worker"}
    morning = f"Before leaving, check the latest {request.city} air update and plan around your {request.schedule} schedule. {commute}"
    afternoon = f"{outdoor} {'Build in indoor breaks for anyone more sensitive to pollution.' if sensitivity else 'Keep windows closed during visible haze or nearby traffic peaks.'}"
    evening = "Ventilate briefly when outdoor air is cleaner, use a kitchen exhaust vent while cooking, and avoid candles or smoke indoors."
    if severe:
        evening = "Keep windows closed during severe pollution; use a correctly sized, maintained air cleaner if available and avoid indoor smoke sources. Ventilate only when outdoor conditions improve."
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
