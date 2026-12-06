"""Train and save the Phase 4 TF-IDF and Logistic Regression pipeline."""

from __future__ import annotations

import json
from pathlib import Path

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix, precision_recall_fscore_support
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

from prepare_dataset import DATASET_PATH, inspect_dataset, load_dataset


ML_DIR = Path(__file__).resolve().parent
MODEL_PATH = ML_DIR / "model.joblib"
METRICS_PATH = ML_DIR / "evaluation.json"
RANDOM_STATE = 42
TEST_SIZE = 0.25


def train() -> dict[str, object]:
    rows = load_dataset(DATASET_PATH)
    inspection = inspect_dataset(rows)
    if inspection["duplicate_text_count"] != 0:
        raise ValueError("Duplicate dataset texts must be removed before training")

    texts = [text for text, _ in rows]
    labels = [label for _, label in rows]
    train_texts, test_texts, train_labels, test_labels = train_test_split(
        texts,
        labels,
        test_size=TEST_SIZE,
        random_state=RANDOM_STATE,
        stratify=labels,
    )

    pipeline: Pipeline = Pipeline([
        ("tfidf", TfidfVectorizer(
            lowercase=True,
            strip_accents="unicode",
            ngram_range=(1, 2),
            sublinear_tf=True,
            min_df=1,
        )),
        ("classifier", LogisticRegression(
            max_iter=1000,
            random_state=RANDOM_STATE,
        )),
    ])

    pipeline.fit(train_texts, train_labels)
    predictions = pipeline.predict(test_texts)
    precision, recall, f1, support = precision_recall_fscore_support(
        test_labels,
        predictions,
        labels=["legitimate", "phishing"],
        zero_division=0,
    )
    matrix = confusion_matrix(
        test_labels,
        predictions,
        labels=["legitimate", "phishing"],
    )

    joblib.dump(pipeline, MODEL_PATH)
    metrics: dict[str, object] = {
        "dataset": inspection,
        "random_state": RANDOM_STATE,
        "test_size": TEST_SIZE,
        "train_rows": len(train_texts),
        "test_rows": len(test_texts),
        "classes": ["legitimate", "phishing"],
        "precision": dict(zip(["legitimate", "phishing"], precision.tolist())),
        "recall": dict(zip(["legitimate", "phishing"], recall.tolist())),
        "f1": dict(zip(["legitimate", "phishing"], f1.tolist())),
        "support": dict(zip(["legitimate", "phishing"], support.tolist())),
        "confusion_matrix": {
            "labels": ["legitimate", "phishing"],
            "matrix": matrix.tolist(),
        },
    }
    METRICS_PATH.write_text(
        json.dumps(metrics, indent=2) + "\n",
        encoding="utf-8",
    )
    return metrics


if __name__ == "__main__":
    print(json.dumps(train(), indent=2))
