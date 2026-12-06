# Backend API

**Implementation:** [backend/app/main.py](../backend/app/main.py)

**Schemas:** [backend/app/schemas.py](../backend/app/schemas.py)

**Status:** Implemented through Phases 1–3.

## Health endpoint

`GET /health`

Response:

```json
{"status": "ok"}
```

## Analyze endpoint

`POST /analyze`

Request:

```json
{
  "raw_email": "From: sender@example.com\nSubject: Example\n\nEmail body"
}
```

The endpoint returns:

- `status`
- normalized `parsed` email fields
- `findings`
- normalized `authentication`
- deduplicated `urls`

It is not yet a complete threat-assessment endpoint. It does not include the
score, classification, ML prediction, or suspicious-phrase fields described for
later phases.

## Input handling

- empty/whitespace input: HTTP 422
- missing `raw_email`: HTTP 422
- oversized input: HTTP 413
- malformed email: HTTP 200 with a controlled parsed response where usable

The maximum is configurable using `MAX_RAW_EMAIL_CHARS`; it defaults to 200,000
characters.

## CORS

The development backend allows only `http://localhost:3000`.
