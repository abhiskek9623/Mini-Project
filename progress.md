# Project Progress

This file is the root-level source of truth for implementation progress. Use
[IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) for phase requirements and
[docs/README.md](docs/README.md) for module documentation.

## Overall status

| Phase | Status | Summary |
|---|---|---|
| 0 - Repository and environment setup | Complete | Next.js and FastAPI skeletons run locally; health and setup are documented |
| 1 - API contract and email parsing | Complete | Raw-email parsing, size limits, schemas, fixtures, and baseline API tests are implemented |
| 2 - Header and sender analysis | Complete | Reply-To and Return-Path checks and supplied SPF/DKIM/DMARC parsing are implemented |
| 3 - URL analysis | Complete | Static plain-text and HTML URL extraction and heuristic findings are implemented |
| 4 - Dataset preparation and ML training | Complete | Synthetic balanced corpus, training pipeline, metrics, and Joblib artifact are available |
| 5 - Hybrid NLP analysis | Not started | ML live loading and rule-based phrase findings are pending |
| 6 - Threat scoring and orchestration | Not started | Heuristic score, classification, and complete orchestrator are pending |
| 7 - Frontend implementation | Not started | Browser submission and results interface are pending |
| 8 - Testing, hardening, and handover | Not started | End-to-end workflow and final hardening remain |

## Implemented modules

- [Email parser](docs/email-parser.md): headers, MIME bodies, transfer encodings,
  malformed input, and size-validation support
- [Header analyzer](docs/header-analyzer.md): From/Reply-To mismatch,
  Return-Path caution, and Authentication-Results parsing
- [URL analyzer](docs/url-analyzer.md): plain-text and HTML extraction plus
  static IP, shortener, user-info, structure, and mismatch checks
- [ML dataset and training](docs/ml-training.md): 48 synthetic examples,
  stratified held-out split, TF-IDF, Logistic Regression, and Joblib artifact
- [API](docs/api.md): health endpoint and `/analyze` parsing/header/URL response
- [Frontend shell](docs/frontend.md): Next.js shell and pending API integration
- [Testing](docs/testing.md): backend and frontend verification commands and evidence

## Current API behavior

`POST /analyze` currently returns:

- normalized parsed email fields
- supplied authentication status values
- header findings
- extracted URL records and URL findings

It does not return a threat score or classification yet.

## Verification record

Last verified implementation state:

- Backend tests: 24 passed
- Frontend production build: passed
- Frontend lint: passed with one pre-existing unused `Image` import warning
- Dataset: 48 rows, 24 legitimate and 24 phishing, no duplicates or missing text
- Held-out test: 36 training rows and 12 test rows
- Measured legitimate F1: 0.7273
- Measured phishing F1: 0.7692

The recorded metrics are for the synthetic development corpus and do not
establish real-world model accuracy.

## Next phase

Start Phase 5 with [Hybrid NLP analysis](docs/ml-training.md#live-integration-status).
Do not begin frontend integration or scoring until the NLP module contract is stable.
