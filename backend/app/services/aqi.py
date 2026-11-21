from __future__ import annotations

import math


def aqi_category(aqi: float | None) -> str:
    if aqi is None:
        return "Unavailable"
    if aqi <= 50:
        return "Good"
    if aqi <= 100:
        return "Moderate"
    if aqi <= 150:
        return "Poor"
    if aqi <= 200:
        return "Very Poor"
    return "Severe"


def safe_number(value: object) -> float | None:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    try:
        number = float(value)
    except OverflowError:
        return None
    if not math.isfinite(number) or number < 0 or number > 1_000_000:
        return None
    return number
