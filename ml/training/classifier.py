"""Run from monorepo root: python -m ml.training.classifier."""

import hashlib
import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline

from ml.preprocessing.expense import normalize

ROOT = Path(__file__).resolve().parents[1]


def train():
    data = pd.read_csv(ROOT / "datasets/synthetic_expenses.csv")
    text = data.description.map(normalize)
    x_train, x_test, y_train, y_test = train_test_split(
        text, data.category, stratify=data.category, test_size=0.3, random_state=47
    )
    model = make_pipeline(
        TfidfVectorizer(ngram_range=(1, 2)),
        LogisticRegression(class_weight="balanced", random_state=47),
    )
    model.fit(x_train, y_train)
    predicted = model.predict(x_test)
    output = ROOT / "artifacts"
    output.mkdir(exist_ok=True)
    model_path = output / "expense-v1.joblib"
    joblib.dump(model, model_path)
    report = {
        "model_version": "expense-v1",
        "training_data": "synthetic demonstration only",
        "seed": 47,
        "train_examples": len(x_train),
        "test_examples": len(x_test),
        "class_order": list(model.classes_),
        "classification": classification_report(
            y_test, predicted, zero_division=0, output_dict=True
        ),
        "confusion_matrix": confusion_matrix(
            y_test, predicted, labels=model.classes_
        ).tolist(),
        "artifact_sha256": hashlib.sha256(model_path.read_bytes()).hexdigest(),
    }
    (ROOT / "evaluation/expense-v1.json").write_text(
        json.dumps(report, indent=2), encoding="utf8"
    )
    return report


if __name__ == "__main__":
    result = train()
    print(f"Evaluated {result['test_examples']} synthetic examples.")
