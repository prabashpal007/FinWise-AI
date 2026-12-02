"""Validate time-series and unusual-spending pipelines using invented daily records."""

import json
from datetime import date, timedelta
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from sklearn.metrics import precision_recall_fscore_support

from ml.inference.predict import forecast, unusual

ROOT = Path(__file__).resolve().parents[1]


def run():
    rng = np.random.default_rng(47)
    amounts = [
        int(rng.integers(600, 1200)) + (500 if i % 7 == 0 else 0) for i in range(100)
    ]
    anomalies = {84, 92, 98}
    for i in anomalies:
        amounts[i] *= 5
    records = [
        SimpleNamespace(
            id=str(i),
            occurred_on=date(2025, 1, 1) + timedelta(days=i),
            category="Food",
            amount_minor=n,
        )
        for i, n in enumerate(amounts)
    ]
    alerted = {int(item["transaction_id"]) for item in unusual(records)}
    p, r, f1, _ = precision_recall_fscore_support(
        [i in anomalies for i in range(80, 100)],
        [i in alerted for i in range(80, 100)],
        average="binary",
        zero_division=0,
    )
    data = ["date,amount_minor,injected_unusual"] + [
        f"{record.occurred_on},{record.amount_minor},{int(i in anomalies)}"
        for i, record in enumerate(records)
    ]
    (ROOT / "datasets/synthetic_spending.csv").write_text(
        "\n".join(data) + "\n", "utf8"
    )
    report = {
        "version": "spending-v1",
        "seed": 47,
        "source": "synthetic pipeline validation only",
        "forecast": forecast(amounts),
        "alert_evaluation": {
            "scored_records": 20,
            "precision": float(p),
            "recall": float(r),
            "f1": float(f1),
        },
    }
    (ROOT / "evaluation/spending-v1.json").write_text(
        json.dumps(report, indent=2), "utf8"
    )


if __name__ == "__main__":
    run()
