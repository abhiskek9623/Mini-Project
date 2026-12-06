# Phase 4 ML dataset and training

## Dataset

`dataset.csv` contains 48 repository-authored, synthetic email-like text examples:
24 legitimate and 24 phishing examples. It is balanced and contains no real personal
email, private data, or third-party message content.

These examples are original for this academic prototype. There are no external
dataset-license terms to apply beyond the repository terms. They are intended only
for local demonstration and held-out evaluation, not production threat detection.

Labels:

- `legitimate`
- `phishing`

Preprocessing performed by the training pipeline:

- Lowercase text
- Unicode accent stripping
- TF-IDF unigram and bigram features
- Sublinear TF scaling

The script validates missing text and unsupported labels and rejects duplicate text.

## Reproduce training

From `backend/`:

```powershell
python ml\prepare_dataset.py
python ml\train_model.py
```

The training script uses a deterministic 75/25 stratified split. The TF-IDF vectorizer
is fitted only on the training split. It trains Logistic Regression and writes:

- `ml/model.joblib` - the fitted pipeline
- `ml/evaluation.json` - precision, recall, F1, support, and confusion matrix

## Recorded evaluation

Using the repository-authored corpus and the deterministic 75/25 stratified split:

- Training rows: 36
- Held-out test rows: 12
- Legitimate: precision 0.80, recall 0.67, F1 0.73
- Phishing: precision 0.71, recall 0.83, F1 0.77
- Confusion matrix, in legitimate/phishing order: `[[4, 2], [1, 5]]`

## Limitations

The corpus is intentionally small and synthetic. Reported metrics describe this
dataset only and may not generalize to real-world email. The artifact is not proof
that a message is malicious.
