# Email Forensics Backend

FastAPI backend for local raw-email parsing, header inspection, static URL analysis, hybrid NLP content analysis (rule-based + TF-IDF/Logistic Regression), and explainable heuristic threat scoring.

Implementation details are maintained in [../docs/](../docs/README.md).

## Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Note: Python 3.12+ (with prebuilt `scikit-learn==1.6.1` wheels) is recommended on Windows.

## Run

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

## Endpoints

### `GET /health`

```json
{"status": "ok"}
```

### `POST /analyze`

Request:

```json
{
  "raw_email": "From: sender@example.com\nTo: recipient@example.net\nSubject: Example\n\nEmail body"
}
```

Returns `score`, `classification`, `summary`, `reasons`, `score_breakdown`, `parsed`, `findings`, `authentication`, `urls`, and `content_analysis`.

## Input limit

The maximum raw-email size is configurable with `MAX_RAW_EMAIL_CHARS`. It defaults to 200,000 characters. Oversized input returns HTTP 413. Empty or whitespace-only input returns HTTP 422.

## Tests

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m pytest tests -v
```

## Model training

```powershell
python ml\prepare_dataset.py
python ml\train_model.py
```

See [ml/README.md](ml/README.md) for the dataset, labels, preprocessing, metrics,
and limitations. Training artifacts are stored locally under `backend/ml/`.
