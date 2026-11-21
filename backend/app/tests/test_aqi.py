import pytest

from app.services.aqi import aqi_category, safe_number


@pytest.mark.parametrize(
    "value, expected",
    [
        (0, "Good"),
        (50, "Good"),
        (51, "Moderate"),
        (100, "Moderate"),
        (101, "Poor"),
        (150, "Poor"),
        (151, "Very Poor"),
        (200, "Very Poor"),
        (201, "Severe"),
        (500, "Severe"),
        (None, "Unavailable"),
    ],
)
def test_aqi_categories(value, expected):
    assert aqi_category(value) == expected


@pytest.mark.parametrize("value", [float("nan"), -1, 1_000_001, True, "42", None])
def test_safe_number_rejects_invalid_values(value):
    assert safe_number(value) is None


def test_safe_number_preserves_finite_values():
    assert safe_number(24) == 24.0
