# Email Forensics Backend

FastAPI backend for local email parsing and future analysis phases.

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

Success response:

```json
{
  "status": "completed",
  "parsed": {
    "from_address": "sender@example.com",
    "to_address": "recipient@example.net",
    "reply_to": null,
    "return_path": null,
    "subject": "Example",
    "date": null,
    "message_id": null,
    "received": [],
    "authentication_results": [],
    "plain_text_body": "Email body",
    "html_body": null
  }
}
```

This Phase 1 endpoint parses and normalizes email content only. It does not assess threats, extract URLs, inspect headers for verdicts, or run NLP or ML analysis.

## Input limit

The maximum raw-email size is configurable with `MAX_RAW_EMAIL_CHARS`. It defaults to 200,000 characters. Oversized input returns HTTP 413. Empty or whitespace-only input returns HTTP 422.

## Tests

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m pytest tests -v
```
