# Project Progress

This file is the root-level source of truth for implementation progress. Use
[IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) for phase requirements and
[docs/README.md](docs/README.md) for module documentation.

## Overall status

| Phase | Status | Summary |
|---|---|---|
| 0 - Repository and environment setup | Complete | Next.js and FastAPI skeletons run locally; health and setup are documented |
| 1 - API contract and email parsing | Complete | Raw-email parsing, size limits, schemas, fixtures, and baseline API tests are implemented |
| 2 - Header and sender analysis | Complete | Reply-To and Return-Path checks and supplied SPF/DKIM/DMARC parsing with failure findings are implemented |
| 3 - URL analysis | Complete | Static plain-text and HTML URL extraction and heuristic findings are implemented |
| 4 - Dataset preparation and ML training | Complete | Synthetic balanced corpus, training pipeline, metrics, and Joblib artifact are available |
| 5 - Hybrid NLP analysis | Complete | Startup ML model loading, HTML text extraction, and rule-based suspicious phrase detection are implemented |
| 6 - Threat scoring and orchestration | Complete | Bounded 0–100 heuristic scoring, deduplicated signals, insufficient-evidence handling, and full orchestrator are implemented |
| 7 - Frontend implementation | Complete | Typed API client, input/validation/loading/error states, score breakdown, and safe text-only findings UI are implemented |
| 8 - Testing, hardening, and handover | Complete | End-to-end scenarios, no-network/no-log checks, frontend build/lint, and prototype verification are complete |

## Implemented modules

- [Email parser](docs/email-parser.md): headers, MIME bodies, transfer encodings,
  malformed input, and size-validation support
- [Header analyzer](docs/header-analyzer.md): From/Reply-To mismatch,
  Return-Path caution, and Authentication-Results parsing with explicit failure findings
- [URL analyzer](docs/url-analyzer.md): plain-text and HTML extraction plus
  static IP, shortener, user-info, structure, and mismatch checks
- [ML dataset and training](docs/ml-training.md): 48 synthetic examples,
  stratified held-out split, TF-IDF, Logistic Regression, and Joblib artifact
- [NLP analyzer](docs/nlp-analyzer.md): startup Joblib loading, fallback when
  unavailable, HTML text stripping, and five rule categories for suspicious phrases
- [Threat scoring engine](docs/threat-scoring.md): documented weights (25/25/20/15/15),
  deduplicated category scoring, `0–29` / `30–59` / `60–100` classification bands,
  and `Insufficient Evidence` state
- [API](docs/api.md): `GET /health` and full orchestrated `POST /analyze` endpoint
- [Frontend](docs/frontend.md): Forensic Examination Desk Next.js/TypeScript
  interface with `EmailInput`, `ThreatScore`, `DeliveryTimeline` (chronological
  header-reported hops), and `FindingsList` (filterable findings, expandable
  evidence, URL copy button, and light/dark themes)
- [Testing](docs/testing.md): backend and frontend verification commands and evidence

## Current API behavior

`POST /analyze` executes the complete orchestrator (`backend/app/analyzer.py`) and returns:

- bounded `score` (0–100, or `null` when `classification` is `Insufficient Evidence`)
- `classification`: `Low Risk`, `Suspicious`, `Likely Phishing`, or `Insufficient Evidence`
- `summary`, concise `reasons`, and `score_breakdown`
- normalized `parsed` email fields
- supplied `authentication` status values (`pass`, `fail`, `neutral`, `none`, `unavailable`)
- combined `findings` across header, URL, and rule-based content analysis
- extracted `urls` and static warnings
- `content_analysis` with `ml_prediction`, `ml_confidence`, `ml_phishing_probability`, and `suspicious_phrases`

## Verification record

Last verified implementation state:

- Backend tests: 43 passed (`python -m pytest tests -v` inside `backend/.venv`, Python 3.12.6)
- Frontend production build: passed (`npm run build`)
- Frontend lint: passed with 0 errors and 0 warnings (`npm run lint`)
- Live prototype check: FastAPI backend (`127.0.0.1:8000`) and Next.js frontend (`localhost:3000`) verified locally with live `/health`, `/`, and `/analyze` requests (Chrome DevTools MCP was unavailable in this environment for interactive browser screenshots)
- Dataset: 48 rows, 24 legitimate and 24 phishing, no duplicates or missing text
- Held-out test: 36 training rows and 12 test rows
- Measured legitimate F1: 0.7273
- Measured phishing F1: 0.7692

The recorded ML metrics are for the synthetic development corpus and do not
establish real-world model accuracy.
