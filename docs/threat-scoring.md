# Threat Scoring and Orchestration

**Scoring Implementation:** [backend/app/threat_scorer.py](../backend/app/threat_scorer.py)

**Orchestrator Implementation:** [backend/app/analyzer.py](../backend/app/analyzer.py)

**Phase:** 6

**Status:** Implemented and covered by unit and integration tests.

## Orchestration Flow

`analyze_raw_email` in `backend/app/analyzer.py` executes modules in sequence:

1. `email_parser.parse_raw_email`
2. `header_analyzer.analyze_headers`
3. `url_analyzer.analyze_urls`
4. `nlp_analyzer.analyze_content`
5. `threat_scorer.calculate_threat_score`

## Scoring Model

Category weights and caps are centralized in `backend/app/threat_scorer.py`:

| Category | Max Points | Basis |
|---|---|---|
| Header and sender | 20 | Reply-To mismatch (+12), Return-Path difference (+3), explicit SPF/DKIM/DMARC `fail` (+8/+8/+10) |
| URL indicators | 20 | Deduplicated static URL signal types (IP-literal, HTML mismatch, user-info, shortener, lookalike, complex host) |
| Rule-based content | 25 | Distinct matched content rule categories counted once each (credential request, payment pressure, sensitive info, account threat, link/login call-to-action, urgency) |
| ML prediction | 25 | Scaled from `ml_phishing_probability` (minimum 10) only when `ml_prediction == "phishing"` |
| Corroboration | 10 | Multiple independent domains surfacing indicators (2 domains: +5, 3+: +10) |

Total score is clamped to `0–100`. Missing authentication (`unavailable`) adds 0 points.

## Classification Thresholds

- `0–29`: `Low Risk`
- `30–59`: `Suspicious`
- `60–100`: `Likely Phishing`
- `Insufficient Evidence` (`score: null`): Returned when key headers, URLs, findings, and sufficient readable text are all absent.
