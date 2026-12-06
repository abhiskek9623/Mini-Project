from pathlib import Path

import joblib


MODEL_PATH = Path(__file__).resolve().parents[1] / "ml" / "model.joblib"


def test_saved_model_loads_and_predicts_both_classes() -> None:
    pipeline = joblib.load(MODEL_PATH)

    predictions = pipeline.predict([
        "The team meeting agenda is attached for review.",
        "Urgent: send your password and one-time code immediately.",
    ])

    assert set(predictions) == {"legitimate", "phishing"}
    assert len(predictions) == 2
