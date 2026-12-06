"""Validate and prepare the repository-authored labeled email dataset."""

from __future__ import annotations

import csv
from collections import Counter
from pathlib import Path


ML_DIR = Path(__file__).resolve().parent
DATASET_PATH = ML_DIR / "dataset.csv"
VALID_LABELS = {"legitimate", "phishing"}


def load_dataset(path: Path = DATASET_PATH) -> list[tuple[str, str]]:
    rows: list[tuple[str, str]] = []
    with path.open("r", encoding="utf-8", newline="") as file:
        reader = csv.DictReader(file)
        if reader.fieldnames != ["text", "label"]:
            raise ValueError("dataset.csv must contain exactly: text,label")
        for row in reader:
            text = (row.get("text") or "").strip()
            label = (row.get("label") or "").strip().lower()
            if not text:
                raise ValueError("dataset contains an empty email text")
            if label not in VALID_LABELS:
                raise ValueError(f"dataset contains unsupported label: {label}")
            rows.append((text, label))
    return rows


def inspect_dataset(rows: list[tuple[str, str]]) -> dict[str, object]:
    texts = [text for text, _ in rows]
    labels = [label for _, label in rows]
    normalized = [text.casefold() for text in texts]
    return {
        "row_count": len(rows),
        "class_balance": dict(Counter(labels)),
        "missing_text_count": sum(not text.strip() for text in texts),
        "duplicate_text_count": len(normalized) - len(set(normalized)),
    }


if __name__ == "__main__":
    dataset = load_dataset()
    print(inspect_dataset(dataset))
