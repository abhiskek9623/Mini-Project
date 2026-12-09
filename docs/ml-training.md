# ML Dataset and Training

**Training scripts:** [backend/ml/](../backend/ml/)

**Artifact:** [backend/ml/model.joblib](../backend/ml/model.joblib)

**Evaluation:** [backend/ml/evaluation.json](../backend/ml/evaluation.json)

**Phase:** 4

**Status:** Training pipeline, evaluation artifacts, and prediction smoke test
are implemented.

## Dataset

[dataset.csv](../backend/ml/dataset.csv) contains 48 repository-authored,
synthetic email-like examples:

- 24 legitimate
- 24 phishing

It contains no real personal email, credentials, private datasets, or private
third-party messages.

## Preprocessing

- lowercase text
- Unicode accent stripping
- unigram and bigram TF-IDF features
- sublinear term-frequency scaling
- 75/25 deterministic stratified train/test split
- vectorizer fitted only on the training split

## Model

The saved [Joblib pipeline](../backend/ml/model.joblib) contains both TF-IDF
and Logistic Regression. `train_model.py` generates the artifact and evaluation
record.

## Measured synthetic-corpus evaluation

- Training rows: 36
- Held-out test rows: 12
- Legitimate precision: 0.80
- Legitimate recall: 0.67
- Legitimate F1: 0.7273
- Phishing precision: 0.7143
- Phishing recall: 0.8333
- Phishing F1: 0.7692
- Confusion matrix: `[[4, 2], [1, 5]]`

These metrics describe only this small synthetic corpus and must not be
presented as real-world accuracy.

## Reproduction

Run from `backend/`:

```powershell
python ml\prepare_dataset.py
python ml\train_model.py
```

## Live integration status

The artifact is trained, loadable, and integrated via FastAPI startup lifespan in
[backend/app/main.py](../backend/app/main.py) and
[backend/app/nlp_analyzer.py](../backend/app/nlp_analyzer.py). Missing artifacts
gracefully fall back to `ml_prediction: "unavailable"` while rule-based analysis
continues.
