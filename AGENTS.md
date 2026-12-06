# AGENTS.md

## AI-Powered Email Threat Detection and Forensic Intelligence Platform

**Purpose:** This document establishes the shared architectural
decisions, engineering rules, boundaries, and quality expectations that
every human or AI coding agent must follow when working on this
repository.

**Project stage:** Academic prototype\
**Architecture:** Next.js frontend + single FastAPI backend + modular
in-process analysis engine\
**Execution model:** Local development; no database or external
threat-intelligence services in the initial release.

## Canonical project documentation

Before making implementation changes:

1. Read [progress.md](progress.md) for overall implementation status.
2. Read [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) for sequential phase
   requirements and exit criteria.
3. Read the relevant file in [docs/](docs/README.md) for the module you will
   change.
4. Update [progress.md](progress.md), the affected module documentation, tests,
   and public setup documentation in the same change.

Do not infer current features only from `AGENTS.md`. The documentation directory
is the canonical inventory of implemented module behavior.

------------------------------------------------------------------------

## 1. Product objective

Build a small web application that lets a user paste the complete raw
contents of an email---including headers, subject, and body---into one
input field. The application parses and analyzes the email and displays:

-   A risk score from 0 to 100.
-   A clear classification: `Low Risk`, `Suspicious`, or
    `Likely Phishing` (or an explicit insufficient-evidence/error
    state).
-   Short, evidence-based reasons for the findings.
-   Relevant suspicious phrases or sentences from the submitted email.
-   Parsed sender/authentication information and extracted URLs where
    available.

The application is an investigation-support prototype. It must not claim
to prove that an email is malicious, identify an attacker, or establish
the sender's physical location.

## 2. Scope boundaries

### In scope

1.  Paste complete raw email text into a frontend text area.
2.  Submit the raw text to a local FastAPI endpoint.
3.  Parse email headers, subject, and body.
4.  Inspect sender-related headers and authentication results already
    present in the email.
5.  Extract and statically inspect URLs without visiting them.
6.  Run hybrid content analysis:
    -   Rule-based detection of suspicious language and requests.
    -   A locally trained TF-IDF + Logistic Regression classifier.
7.  Combine findings into an explainable heuristic score.
8.  Display a simple results page.
9.  Handle incomplete, malformed, and oversized input safely.

### Explicitly out of scope for the first prototype

-   Gmail, Outlook, IMAP, or other mailbox integrations.
-   `.eml` upload workflow (the initial input method is paste-only).
-   Database, user accounts, saved history, or persistent email storage.
-   VirusTotal or other threat-intelligence APIs.
-   DNS lookups or live SPF/DKIM/DMARC verification.
-   IP geolocation.
-   Opening, crawling, or fetching extracted URLs.
-   Attachment extraction or malware scanning.
-   PDF report generation.
-   Microservices, queues, Docker orchestration, or cloud deployment
    requirements.

Do not add out-of-scope features without an explicit product decision.

## 3. Approved architecture

Use a simple two-application architecture:

``` text
Browser
  |
  v
Next.js + TypeScript frontend
  |
  | POST /analyze (JSON)
  v
FastAPI application
  |
  v
Analysis orchestrator
  |-- Email parser
  |-- Header analyzer
  |-- URL analyzer
  |-- NLP analyzer (rules + local ML model)
  |-- Threat scoring engine
  |
  v
Structured JSON response
  |
  v
Next.js results interface
```

All analysis modules run inside the same Python backend process. They
are Python modules, not separate services.

### Approved technologies

  Area                  Decision
  --------------------- -----------------------------------------
  Frontend              Next.js with TypeScript
  Styling               Tailwind CSS
  Backend               Python with FastAPI
  Email parsing         Python standard-library `email` package
  URL parsing           Python standard-library `urllib.parse`
  ML                    scikit-learn
  Text features         TF-IDF
  Classifier            Logistic Regression
  Dataset preparation   Pandas, where useful
  Model persistence     Joblib
  Database              None
  External services     None

Prefer standard-library functionality where it is sufficient. Keep
dependencies small.

## 4. Repository organization

Use this structure unless an implementation issue requires a documented,
approved adjustment:

``` text
email-threat-platform/
├── AGENTS.md
├── IMPLEMENTATION_PLAN.md
├── README.md
├── progress.md
├── docs/
│   ├── README.md
│   ├── api.md
│   ├── email-parser.md
│   ├── header-analyzer.md
│   ├── url-analyzer.md
│   ├── ml-training.md
│   ├── frontend.md
│   └── testing.md
├── frontend/
│   ├── app/
│   │   ├── page.tsx
│   │   ├── results/
│   │   └── layout.tsx
│   ├── components/
│   │   ├── EmailInput.tsx
│   │   ├── ThreatScore.tsx
│   │   └── FindingsList.tsx
│   ├── lib/
│   │   └── api.ts
│   └── package.json
└── backend/
    ├── app/
    │   ├── main.py
    │   ├── schemas.py
    │   ├── email_parser.py
    │   ├── header_analyzer.py
    │   ├── url_analyzer.py
    │   ├── nlp_analyzer.py
    │   ├── threat_scorer.py
    │   └── analyzer.py
    ├── ml/
    │   ├── train_model.py
    │   └── model.joblib
    ├── tests/
    ├── requirements.txt
    └── README.md
```

Small projects should not be over-engineered. If a file is not needed
yet, do not create empty abstractions just to match the tree.

## 5. Module responsibilities and boundaries

### 5.1 Email parser

**Owns:** - Parsing the raw email using Python's `email` package. -
Extracting headers, subject, sender, recipient, and body parts. -
Handling MIME and multipart messages. - Decoding text parts safely. -
Returning a normalized internal email representation.

**Does not own:** - Deciding whether an email is malicious. -
Calculating threat scores. - Performing URL reputation checks.

Preserve relevant original header values for evidence. Do not silently
invent missing fields. Handle malformed input without crashing.

### 5.2 Header analyzer

Inspect available values such as `From`, `Reply-To`, `Return-Path`,
`Received`, and `Authentication-Results`.

Rules: - A `Reply-To` mismatch is an indicator, not proof of spoofing. -
Authentication results must be read from supplied headers only. - Report
SPF, DKIM, or DMARC as `pass`, `fail`, `neutral`, `none`, or
`unavailable` only when supported by parsed evidence. - A missing
authentication header is `unavailable`, not `fail`. - Do not claim to
independently verify SPF, DKIM, or DMARC. - Treat `Received` headers
cautiously; do not automatically treat every IP in them as the
attacker's IP.

Return structured findings with category, severity, reason, and
supporting evidence.

### 5.3 URL analyzer

-   Extract URLs from plain-text and HTML email bodies.
-   Parse URLs without making network requests.
-   Check transparent, explainable patterns such as IP-literal hosts,
    URL shorteners from a small documented list, suspicious user-info
    components, unusual host structures, and basic lookalike indicators.
-   If HTML contains link text and a destination URL, retain both so
    mismatches can be reported.
-   Do not label a URL malicious solely because it is unfamiliar or uses
    HTTPS.
-   Do not open, resolve, crawl, or fetch a URL.

### 5.4 NLP analyzer

Use a hybrid approach:

**Rule-based layer** - Identify urgency and time pressure. - Identify
threats such as account closure or suspension. - Identify requests for
passwords, OTPs, credentials, or sensitive information. - Identify
payment, invoice, gift-card, or bank-detail pressure. - Return the exact
matched phrase or sentence and the rule that matched it.

**Machine-learning layer** - Train a TF-IDF + Logistic Regression model
on a documented, labeled dataset containing both phishing and legitimate
examples. - Split data into training and held-out test sets before
fitting the vectorizer. - Avoid train/test leakage and duplicate-message
leakage where feasible. - Save the fitted vectorizer and classifier
together as one versioned Joblib artifact. - Load the model once at
application startup, not on every request. - If the model artifact is
unavailable, report the ML component as unavailable and continue with
rule-based analysis; do not silently fabricate a prediction.

ML output is a model prediction, not proof. Keep model prediction
separate from rule findings.

### 5.5 Threat scoring engine

-   Consume structured findings from the other modules.
-   Produce a bounded score from 0 to 100.
-   Avoid counting the same underlying signal multiple times.
-   Do not treat missing data as suspicious by itself.
-   Keep scoring weights in one documented location.
-   Return the score, classification, and a concise list of reasons.

Initial classification bands: - `0–29`: Low Risk - `30–59`: Suspicious -
`60–100`: Likely Phishing

These are prototype thresholds, not calibrated probabilities. Tune them
against a small evaluation set and document any changes.

If parsing fails or there is too little usable evidence, return an
explicit insufficient-evidence or analysis-error state rather than an
unjustified verdict.

### 5.6 Analysis orchestrator and API

The orchestrator calls the parser and analysis modules in a predictable
order and passes normalized data between them. It should not duplicate
module logic.

FastAPI owns: - Request validation. - Calling the orchestrator. -
Response schema validation/serialization. - Appropriate HTTP error
handling.

Keep API schemas separate from internal parser objects where practical.

## 6. API contract

Initial endpoint:

`POST /analyze`

Request:

``` json
{
  "raw_email": "From: sender@example.com\\nSubject: Example\\n\\nEmail body"
}
```

The response should include, at minimum:

``` json
{
  "status": "completed",
  "score": 42,
  "classification": "Suspicious",
  "summary": "Some indicators require review.",
  "findings": [
    {
      "category": "Header Analysis",
      "severity": "medium",
      "reason": "Reply-To differs from From.",
      "evidence": "Reply-To: other@example.net"
    }
  ],
  "authentication": {
    "spf": "unavailable",
    "dkim": "unavailable",
    "dmarc": "unavailable"
  },
  "urls": [],
  "content_analysis": {
    "ml_prediction": "unavailable",
    "suspicious_phrases": []
  }
}
```

This is a target shape, not permission to hardcode example values.
Actual values must be derived from the submitted email and analysis.

Use consistent field names and types. Document any contract change and
update frontend types and tests in the same change.

## 7. Frontend rules

-   Keep the interface minimal: one paste/analyze screen and a clear
    results view or results section.
-   Show loading, success, validation-error, and backend-error states.
-   Disable duplicate submissions while a request is in progress.
-   Display the classification and score prominently, followed by
    concise findings.
-   Show evidence excerpts associated with each finding.
-   Escape/render submitted email content as text. Never inject raw
    email HTML into the page.
-   Do not use color alone to communicate risk; include readable labels.
-   Provide a clear way to analyze another email.
-   Do not store email text in browser storage or send it to analytics.

## 8. Privacy, safety, and defensive-use rules

-   Process submitted email content locally.
-   Do not log full raw email bodies, credentials, tokens, or personal
    data.
-   Keep only the minimum diagnostic information needed in logs.
-   Apply a reasonable request-size limit and return a clear error when
    exceeded.
-   Never execute email HTML, scripts, or attachments.
-   Never visit extracted links.
-   Do not make network requests based on email-supplied URLs.
-   Treat all email content as untrusted input.
-   Do not present approximate or inferred information as verified fact.
-   Clearly state that the tool supports investigation and does not
    prove maliciousness or identify an attacker.

## 9. Code quality and collaboration rules

Every agent must:

1.  Read this file and `IMPLEMENTATION_PLAN.md` before making changes.
2.  Work only on the assigned phase or issue.
3.  Preserve the approved architecture and scope.
4.  Avoid adding databases, external APIs, services, or frameworks
    without approval.
5.  Keep modules small and focused on their defined responsibilities.
6.  Use type hints in Python and explicit TypeScript types.
7.  Add or update tests for behavior changes.
8.  Avoid hardcoded demonstration results in production paths.
9.  Never commit real emails, credentials, API keys, or private
    datasets.
10. Update documentation when setup, behavior, or API contracts change.
11. Run relevant tests and report the exact commands and outcomes.
12. Identify limitations honestly; do not claim a test passed if it was
    not run.

### Definition of done for any code change

A change is complete only when: - Its stated behavior is implemented. -
Relevant automated tests pass. - Existing functionality is not knowingly
broken. - Errors and missing data are handled. - No out-of-scope feature
or secret has been introduced. - Documentation is updated where
needed. - The agent provides a concise summary of changed files, tests
run, and known limitations.

## 10. Decision-change process

If an agent believes an architectural decision must change: 1. Explain
the limitation in the current design. 2. Describe the smallest viable
alternative. 3. Identify affected modules, interfaces, dependencies, and
tests. 4. Wait for approval before implementing the architectural
change.

The initial prototype remains local, database-free, API-free, and
paste-only unless the project owner explicitly changes these decisions.
