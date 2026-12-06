# Email Forensics Backend

FastAPI backend for local email parsing and Phase 2/3 header and URL analysis.
Phase 4 provides a reproducible local TF-IDF and Logistic Regression training pipeline.

Implementation details are maintained in [../docs/](../docs/README.md).

## Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

## Run

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

## Health endpoint

`GET /health`

```json
{"status": "ok"}
```

## Phase 1 parse endpoint

`POST /analyze`

Request:

```json
{
  "raw_email": "From: sender@example.com\nTo: recipient@example.net\nSubject: Example\n\nEmail body"
}
```

Success response shape:

```json
{
  "status": "completed",
  "parsed": {},
  "findings": [],
  "authentication": {
    "spf": "unavailable",
    "dkim": "unavailable",
    "dmarc": "unavailable"
  },
  "urls": []
}
```

`parsed` contains the normalized email fields. `findings` contains available
header and URL findings. This endpoint does not assess a final threat score,
run live NLP/ML analysis, or make network requests.

## Input limit

The maximum raw-email size is configurable with `MAX_RAW_EMAIL_CHARS`. It defaults to 200,000 characters. Oversized input returns HTTP 413. Empty or whitespace-only input returns HTTP 422.

## Tests

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m pytest tests -v
```

## Phase 4 model training

```powershell
python ml\prepare_dataset.py
python ml\train_model.py
```

See [ml/README.md](ml/README.md) for the dataset, labels, preprocessing, metrics,
and limitations. Training artifacts are generated locally under `backend/ml/`.
