"""Inference operates on owner-scoped inputs provided by the API."""

from datetime import timedelta
from statistics import median

import numpy as np
from sklearn.ensemble import IsolationForest, RandomForestRegressor
from sklearn.linear_model import LinearRegression

from ml.preprocessing.expense import normalize, rule_category


def classify(text, pipeline=None, threshold=0.5):
    if pipeline is not None:
        scores = pipeline.predict_proba([normalize(text)])[0]
        confidence = float(max(scores))
        if confidence >= threshold:
            return {
                "category": str(pipeline.classes_[scores.argmax()]),
                "confidence": confidence,
                "method": "tfidf-logistic-synthetic-v1",
            }
    return {
        "category": rule_category(text),
        "confidence": None,
        "method": "keyword fallback",
    }


def daily_series(expenses, end):
    """Fill missing calendar days with zero from the first observed expense."""
    totals = {}
    for row in expenses:
        if row.occurred_on <= end:
            totals[row.occurred_on] = totals.get(row.occurred_on, 0) + row.amount_minor
    if not totals:
        return []
    start = max(min(totals), end - timedelta(days=364))
    return [
        totals.get(start + timedelta(days=i), 0) for i in range((end - start).days + 1)
    ]


def forecast(series):
    """Use only earlier days for features and keep a final chronological test block."""
    if len(series) < 14:
        return {
            "method": "insufficient history",
            "next_day_minor": None,
            "observed_days": len(series),
            "metrics": {},
        }
    y = np.array(series[7:], dtype=float)
    x = np.array([series[i - 7 : i] for i in range(7, len(series))])
    models = {
        "linear regression": LinearRegression(),
        "random forest": RandomForestRegressor(
            n_estimators=32, random_state=47, n_jobs=1
        ),
    }
    candidates = {"7-day mean": None}
    if len(series) >= 84:
        candidates.update(models)
    validation_start = len(y) * 6 // 10
    test_start = len(y) * 8 // 10

    def evaluate(model, start, stop):
        inputs = x[start:stop]
        if model is None:
            predictions = inputs.mean(axis=1)
        else:
            model.fit(x[:start], y[:start])
            predictions = model.predict(inputs).clip(min=0)
        errors = np.abs(predictions - y[start:stop])
        return {
            "mae_minor": round(float(errors.mean()), 2),
            "rmse_minor": round(float(np.sqrt(np.mean(errors**2))), 2),
        }, errors

    validation = {
        name: evaluate(model, validation_start, test_start)[0]
        for name, model in candidates.items()
    }
    selected = min(candidates, key=lambda name: validation[name]["mae_minor"])
    metrics = {}
    for name, model in candidates.items():
        metrics[name], _ = evaluate(model, test_start, len(y))
    best = candidates[selected]
    _, errors = evaluate(best, test_start, len(y))
    estimate = (
        np.mean(series[-7:])
        if best is None
        else best.fit(x, y).predict([series[-7:]])[0]
    )
    estimate = max(0, round(float(estimate)))
    spread = int(np.ceil(np.quantile(errors, 0.9)))
    return {
        "method": selected,
        "next_day_minor": estimate,
        "observed_days": len(series),
        "historical_error_band_minor": [max(0, estimate - spread), estimate + spread],
        "test_days": len(y) - test_start,
        "metrics": metrics,
    }


def unusual(expenses, dismissed=()):
    """Score each of the most recent 20 records against earlier calendar days only."""
    ordered = sorted(expenses, key=lambda item: (item.occurred_on, item.id))
    alerts = []
    for expense in ordered[-20:]:
        if expense.id in dismissed:
            continue
        past = [
            row.amount_minor
            for row in ordered
            if row.occurred_on < expense.occurred_on
            and row.category == expense.category
        ][-120:]
        if len(past) < 5:
            continue
        middle = median(past)
        deviation = median(abs(amount - middle) for amount in past)
        flagged = expense.amount_minor > max(2 * middle, middle + 3 * deviation)
        method = "median deviation"
        if len(past) >= 32:
            detector = IsolationForest(
                random_state=47, contamination=0.05, n_estimators=32
            )
            outlier = (
                detector.fit(np.array(past).reshape(-1, 1)).predict(
                    [[expense.amount_minor]]
                )[0]
                < 0
            )
            flagged = flagged or (outlier and expense.amount_minor > middle)
            method += " and Isolation Forest"
        if flagged:
            alerts.append(
                {
                    "transaction_id": expense.id,
                    "amount_minor": expense.amount_minor,
                    "category": expense.category,
                    "method": method,
                    "message": "This entry is larger than earlier entries in this category.",
                }
            )
    return alerts
