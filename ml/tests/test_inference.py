from datetime import date, timedelta
from types import SimpleNamespace

from ml.inference.predict import classify, daily_series, forecast, unusual
from ml.preprocessing.expense import normalize


def test_preprocessing_fallback():
    assert normalize("  BUS \n Ride ") == "bus ride"
    assert classify("my pencil") == {
        "category": "stationery",
        "confidence": None,
        "method": "keyword fallback",
    }
    assert classify("expensive")["category"] == "miscellaneous"


def test_series_excludes_future_and_fills_days():
    today = date(2026, 1, 4)
    rows = [
        SimpleNamespace(occurred_on=today + timedelta(days=i), amount_minor=n)
        for i, n in [(-3, 9), (-3, 1), (0, 1), (1, 999)]
    ]
    assert daily_series(rows, today) == [10, 0, 0, 1]
    assert forecast([1, 2])["next_day_minor"] is None


def test_forecast_compares_models_and_records_errors():
    report = forecast(([10, 0, 8, 9, 0, 1, 7] * 14))
    assert report["test_days"] > 0
    assert set(report["metrics"]) == {
        "7-day mean",
        "linear regression",
        "random forest",
    }
    low, high = report["historical_error_band_minor"]
    assert 0 <= low <= report["next_day_minor"] <= high


def test_alert_compares_only_earlier_records_and_honors_dismissal():
    rows = [
        SimpleNamespace(
            id=str(i),
            occurred_on=date(2026, 1, 1) + timedelta(days=i),
            amount_minor=500 if i == 9 else 100,
            category="Food",
        )
        for i in range(10)
    ]
    assert [item["transaction_id"] for item in unusual(rows)] == ["9"]
    assert unusual(rows, {"9"}) == []
