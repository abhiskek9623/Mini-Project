# Backend API

**Implementation:** [backend/app/main.py](../backend/app/main.py)

**Orchestrator:** [backend/app/analyzer.py](../backend/app/analyzer.py)

**Schemas:** [backend/app/schemas.py](../backend/app/schemas.py)

**Status:** Implemented through Phase 8 (full end-to-end analysis pipeline).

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

The endpoint runs email parsing, header analysis, static URL analysis, hybrid NLP
analysis (rule-based + startup-loaded TF-IDF/Logistic Regression model), and
heuristic threat scoring, returning:

- `status`: `"completed"`
- `score`: integer `0–100`, or `null` when `classification` is `"Insufficient Evidence"`
- `classification`: `"Low Risk"`, `"Suspicious"`, `"Likely Phishing"`, or `"Insufficient Evidence"`
- `summary`, `reasons`, and `score_breakdown`
- normalized `parsed` email fields
- `findings`: combined header, URL, and rule-based content findings
- normalized `authentication` (`spf`, `dkim`, `dmarc`)
- deduplicated `urls` with static warning flags
- `content_analysis`: `ml_prediction`, `ml_confidence`, `ml_phishing_probability`, and `suspicious_phrases`

## Input handling

- empty/whitespace input: HTTP 422
- missing `raw_email`: HTTP 422
- oversized input: HTTP 413
- malformed email: HTTP 200 with a controlled parsed response (or `Insufficient Evidence`)

The maximum is configurable using `MAX_RAW_EMAIL_CHARS`; it defaults to 200,000
characters.

## CORS

The development backend allows `http://localhost:3000` and `http://127.0.0.1:3000`.
