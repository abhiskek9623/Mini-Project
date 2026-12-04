# IMPLEMENTATION_PLAN.md

## AI-Powered Email Threat Detection and Forensic Intelligence Platform

**Version:** 1.0\
**Plan type:** End-to-end implementation plan for the academic
prototype\
**Architecture:** Next.js + TypeScript frontend, FastAPI backend,
modular Python analysis engine\
**Delivery approach:** Sequential phases with demonstrable deliverables
and explicit exit criteria.

------------------------------------------------------------------------

## 1. Purpose

This plan turns the approved product scope into an actionable
implementation sequence. Each phase defines:

-   Requirements and intended behavior.
-   What must be built.
-   How it should be implemented.
-   Concrete deliverables.
-   Dependencies.
-   Completion criteria (Definition of Done).
-   Verification and test evidence.

A phase is complete only when its deliverables exist and its exit
criteria have been verified. Do not mark a phase complete merely because
code has been written.

## 2. Fixed project scope and decisions

The first release is a local academic prototype.

  Area                           Decision
  ------------------------------ ----------------------------------------------------
  User input                     Paste complete raw email text in one text area
  File upload                    Not in initial release
  Frontend                       Next.js + TypeScript
  Styling                        Tailwind CSS
  Backend                        Python + FastAPI
  Email parsing                  Python standard-library `email` package
  Header checks                  Inspect headers supplied by the user
  URL checks                     Static extraction and pattern inspection only
  NLP                            Rule-based analysis + TF-IDF + Logistic Regression
  Scoring                        Explainable heuristic score from 0 to 100
  Database                       None
  External threat intelligence   None
  DNS checks                     None
  IP geolocation                 None
  History/accounts               None
  Reports                        No PDF/report export in first release
  Runtime                        Local development

Read `AGENTS.md` for mandatory engineering and safety rules.

## 3. End-to-end user journey

1.  User opens the local web application.
2.  User pastes a complete raw email, including headers and body, into
    the text area.
3.  User selects **Analyze Email**.
4.  Frontend validates that the field is not empty and submits the raw
    text to `POST /analyze`.
5.  Backend parses the email.
6.  Header, URL, and NLP analyzers inspect the parsed message.
7.  Threat scoring engine combines findings.
8.  Backend returns a structured response.
9.  Frontend displays the score, classification, and concise reasons.
10. User can clear the input and analyze another email.

## 4. Phase overview

  -----------------------------------------------------------------------
  Phase                   Name                    Main deliverable
  ----------------------- ----------------------- -----------------------
  0                       Repository and          Running frontend and
                          environment setup       backend skeletons

  1                       API contract and email  Working parser and
                          parsing                 `POST /analyze`
                                                  baseline

  2                       Header analysis         Structured
                                                  sender/authentication
                                                  findings

  3                       URL analysis            Extracted URLs and
                                                  static risk indicators

  4                       NLP dataset and model   Reproducible trained ML
                                                  artifact

  5                       Hybrid NLP analysis     Model prediction and
                                                  suspicious phrase
                                                  evidence

  6                       Threat scoring and      End-to-end backend
                          orchestration           analysis response

  7                       Frontend implementation Usable
                          and integration         paste-and-results
                                                  application

  8                       Testing, hardening, and Verified prototype and
                          handover                setup documentation
  -----------------------------------------------------------------------

Recommended order: complete phases sequentially. Some UI scaffolding can
be prepared earlier, but do not integrate against an unstable API
contract.

------------------------------------------------------------------------

# 5. Detailed implementation phases

## Phase 0 --- Repository and environment setup

### Objective

Create a clean repository with independently runnable frontend and
backend applications.

### Requirements

-   Developers must be able to start the frontend and backend locally.
-   The applications must use the approved technology stack.
-   Setup instructions must be documented.
-   No database, external service, or deployment infrastructure is
    required.

### Work to build

**Backend** 1. Create a Python virtual environment. 2. Create the
FastAPI application. 3. Add a health endpoint, such as `GET /health`. 4.
Add dependency declarations in `requirements.txt`. 5. Configure local
CORS to allow the development frontend origin only.

**Frontend** 1. Create a Next.js application with TypeScript. 2.
Configure Tailwind CSS. 3. Create the initial page shell and application
title. 4. Add a placeholder email text area and button (not yet
connected to analysis).

**Repository** 1. Add `.gitignore`. 2. Add a root `README.md`. 3. Add
`AGENTS.md` and `IMPLEMENTATION_PLAN.md`. 4. Keep frontend and backend
setup instructions clear.

### Deliverables

-   `frontend/` Next.js project.
-   `backend/` FastAPI project.
-   `GET /health` endpoint.
-   Dependency files.
-   `.gitignore`.
-   Initial README with local run commands.

### Completion criteria

-   Frontend starts successfully in development mode.
-   Backend starts successfully.
-   `GET /health` returns a successful response.
-   Frontend is reachable in a browser.
-   No secrets or local virtual-environment files are committed.

### Verification

-   Start the backend and request `/health`.
-   Start the frontend and open its local URL.
-   Confirm there are no startup errors.

------------------------------------------------------------------------

## Phase 1 --- API contract and email parsing

### Objective

Accept raw email text and convert it into a normalized structure that
the analysis modules can consume.

### Requirements

-   One input contains the entire pasted email.
-   Headers and body must be separated correctly.
-   Missing fields must be represented as missing/unavailable, not
    invented.
-   Plain-text and basic multipart MIME messages must be supported.
-   Malformed input must not crash the service.

### Work to build

1.  Define request and response schemas in `backend/app/schemas.py`.
2.  Define the `POST /analyze` request with a `raw_email` string.
3.  Implement `backend/app/email_parser.py` using Python's `email`
    package.
4.  Extract:
    -   From
    -   To
    -   Reply-To
    -   Return-Path
    -   Subject
    -   Date
    -   Message-ID
    -   Received headers
    -   Authentication-Results
    -   Plain-text body
    -   HTML body, where available
5.  Decode MIME-encoded headers and supported text transfer encodings.
6.  Handle multipart messages by selecting readable text parts.
7.  Add a configurable maximum input size.
8.  Initially return parsed information through the API, without
    claiming a threat verdict.

### Deliverables

-   Request and response schemas.
-   Email parser module.
-   Parser unit tests and representative raw-email fixtures.
-   Working `POST /analyze` baseline.
-   Documented API request and response examples.

### Completion criteria

-   A standard raw email parses into the expected fields.
-   A multipart email yields readable body text.
-   Missing headers are handled without exceptions.
-   Malformed input returns a controlled response.
-   Oversized input is rejected with a clear error.
-   Automated parser tests pass.

### Verification cases

-   Basic plain-text email.
-   HTML email.
-   Multipart email.
-   Encoded subject.
-   Missing Reply-To or Return-Path.
-   Malformed or incomplete raw input.

------------------------------------------------------------------------

## Phase 2 --- Header and sender analysis

### Objective

Identify suspicious sender/header inconsistencies and report
authentication results present in the pasted headers.

### Requirements

-   Analyze only information supplied in the email.
-   Do not perform DNS lookups.
-   Do not independently verify authentication.
-   Distinguish `fail`, `pass`, and `unavailable`.
-   Every warning must include a reason and supporting evidence.

### Work to build

1.  Implement `backend/app/header_analyzer.py`.
2.  Compare From and Reply-To addresses where both exist.
3.  Inspect Return-Path and report notable differences cautiously.
4.  Parse available Authentication-Results values for:
    -   SPF
    -   DKIM
    -   DMARC
5.  Handle multiple Received headers without assuming that every listed
    IP is the originator.
6.  Return normalized findings with:
    -   Category
    -   Severity
    -   Reason
    -   Evidence
7.  Keep unavailable authentication values out of negative scoring.

### Deliverables

-   Header analyzer module.
-   Normalized authentication result structure.
-   Header analysis tests.
-   Example output for matching and mismatching sender cases.

### Completion criteria

-   From/Reply-To mismatches are detected when both values exist.
-   Available authentication results are extracted correctly.
-   Missing authentication results are marked unavailable.
-   No claim of independent SPF/DKIM/DMARC verification is made.
-   Tests cover normal, suspicious, and incomplete headers.

------------------------------------------------------------------------

## Phase 3 --- URL extraction and static inspection

### Objective

Extract URLs from the email and flag explainable suspicious patterns
without contacting those URLs.

### Requirements

-   Extract URLs from plain-text and HTML content.
-   Preserve the actual destination URL.
-   Where possible, compare HTML link text with its destination.
-   Do not open, resolve, crawl, or fetch URLs.
-   Do not treat an unfamiliar domain or HTTPS alone as proof of
    maliciousness.

### Work to build

1.  Implement `backend/app/url_analyzer.py`.
2.  Extract and normalize URLs from text and HTML.
3.  Parse scheme, hostname, port, path, and user-info components.
4.  Add static checks for:
    -   IP-literal hosts.
    -   Known URL-shortener patterns using a small documented list.
    -   Suspicious user-info components.
    -   Unusually complex host/subdomain structures.
    -   Basic lookalike-domain patterns.
5.  Record the exact URL and reason for every warning.
6.  Deduplicate repeated URLs while preserving useful evidence.

### Deliverables

-   URL analyzer module.
-   Structured URL result schema.
-   URL analyzer tests and fixtures.
-   Documented list of heuristic checks.

### Completion criteria

-   URLs in plain-text messages are extracted.
-   URLs in HTML anchor destinations are extracted.
-   HTML link-text/destination mismatches can be identified when
    present.
-   Suspicious patterns return explainable findings.
-   No network request is made during URL analysis.
-   Tests pass.

------------------------------------------------------------------------

## Phase 4 --- Dataset preparation and ML model training

### Objective

Create a reproducible local phishing-versus-legitimate email classifier.

### Requirements

-   Use a labeled dataset with both phishing and legitimate examples.
-   Document the dataset source, license/usage conditions, labels, and
    preprocessing.
-   Keep training separate from live email analysis.
-   Avoid fitting the vectorizer on the test set.
-   Save the fitted vectorizer and classifier together.

### Work to build

1.  Select a suitable, accessible labeled email dataset.
2.  Review its license and permitted academic use.
3.  Inspect labels, missing values, duplicates, and class balance.
4.  Prepare a reproducible preprocessing script.
5.  Split data into training and held-out test sets. Use stratification
    where appropriate.
6.  Use TF-IDF for feature extraction.
7.  Train Logistic Regression.
8.  Evaluate using:
    -   Precision
    -   Recall
    -   F1-score
    -   Confusion matrix
9.  Save the fitted pipeline using Joblib.
10. Record dataset limitations and evaluation results.

### Deliverables

-   Dataset preparation script.
-   Documented dataset source and license.
-   Training script at `backend/ml/train_model.py`.
-   Saved model artifact at `backend/ml/model.joblib`.
-   Evaluation summary.
-   Instructions to reproduce training.

### Completion criteria

-   The training script runs from documented instructions.
-   Training and test data are separated correctly.
-   The TF-IDF vectorizer is fitted only on training data.
-   Evaluation metrics are generated.
-   The saved artifact can be loaded and used for prediction.
-   No private or unauthorized email dataset is included.

### Important note

Do not invent or claim model accuracy. Report the actual measured
evaluation results and explain that performance on the selected dataset
may not generalize to all real-world emails.

------------------------------------------------------------------------

## Phase 5 --- Hybrid NLP content analysis

### Objective

Combine the local ML classifier with transparent rules that identify
suspicious phrases in the email body.

### Requirements

-   The ML classifier must return its prediction.
-   Rule-based checks must return specific matched phrases.
-   Both outputs must remain distinguishable.
-   Missing model artifacts must not crash the entire application.
-   The module must not claim that an individual phrase proves phishing.

### Work to build

1.  Implement `backend/app/nlp_analyzer.py`.
2.  Load the saved ML pipeline once during backend startup.
3.  Run the email body through the TF-IDF + Logistic Regression
    pipeline.
4.  Implement phrase/sentence rules for:
    -   Urgency and time pressure.
    -   Account suspension or closure threats.
    -   Password, OTP, and credential requests.
    -   Payment and invoice pressure.
    -   Sensitive-information requests.
5.  Return:
    -   ML prediction.
    -   Model confidence or probability only if supported by the model
        and clearly labeled as a model output.
    -   Matched suspicious phrases.
    -   Rule category and explanation.
6.  Handle model-unavailable and empty-body states.

### Deliverables

-   Hybrid NLP analyzer.
-   Model loading and prediction integration.
-   Rule definitions.
-   NLP unit tests.
-   Example output containing both ML and rule-based findings.

### Completion criteria

-   A sample phishing email receives an ML prediction.
-   A sample legitimate email receives an ML prediction.
-   Relevant suspicious phrases are extracted with explanations.
-   Empty body and missing model cases are handled safely.
-   NLP tests pass.

------------------------------------------------------------------------

## Phase 6 --- Threat scoring and backend orchestration

### Objective

Connect all analysis modules and produce one consistent, explainable
assessment.

### Requirements

-   The parser and analyzers must run through one orchestrator.
-   Findings must be combined without obvious duplicate counting.
-   The score must be bounded between 0 and 100.
-   Missing information must not automatically increase risk.
-   The classification must be derived from the score and documented
    thresholds.
-   Insufficient evidence must be represented explicitly.

### Work to build

1.  Implement `backend/app/threat_scorer.py`.
2.  Define documented weights for header, URL, rule-based content, and
    ML findings.
3.  Group related findings to reduce double-counting.
4.  Apply score caps and clamp the final score to 0--100.
5.  Define initial classification thresholds:
    -   0--29: Low Risk.
    -   30--59: Suspicious.
    -   60--100: Likely Phishing.
6.  Implement `backend/app/analyzer.py` to orchestrate:
    -   Parsing.
    -   Header analysis.
    -   URL analysis.
    -   NLP analysis.
    -   Scoring.
7.  Connect the orchestrator to `POST /analyze`.
8.  Return the final response using the agreed API schema.
9.  Return controlled errors and insufficient-evidence states.

### Deliverables

-   Threat scoring engine.
-   Analysis orchestrator.
-   Integrated `POST /analyze` endpoint.
-   Documented scoring weights and thresholds.
-   Backend integration tests.

### Completion criteria

-   A complete raw email passes through every available analysis module.
-   The API returns a consistent structured result.
-   Score is always between 0 and 100 when a verdict is produced.
-   Classification matches the documented thresholds.
-   Missing authentication data does not create a failure finding.
-   Related indicators are not blindly counted multiple times.
-   Insufficient input produces an explicit state.
-   Integration tests pass.

------------------------------------------------------------------------

## Phase 7 --- Frontend implementation and backend integration

### Objective

Deliver the complete user-facing application with a simple input
experience and clear results.

### Requirements

**Input interface** - Application title and short description. - Large
raw-email text area. - Analyze Email button. - Clear Input control. -
Empty-input validation.

**Results interface** - Threat score. - Classification label. - Short
list of detection reasons. - Evidence excerpts. - Simple authentication
summary. - Extracted URLs and warnings. - Analyze Another Email action.

**Interaction states** - Idle. - Analyzing/loading. - Successful
result. - Validation error. - Backend/network error. - Insufficient
evidence.

### Work to build

1.  Implement the main Next.js page.
2.  Create reusable components:
    -   `EmailInput.tsx`
    -   `ThreatScore.tsx`
    -   `FindingsList.tsx`
3.  Implement a typed API client in `frontend/lib/api.ts`.
4.  Connect the input form to `POST /analyze`.
5.  Add loading and error states.
6.  Render the score and classification prominently.
7.  Display each finding with its reason and evidence.
8.  Ensure submitted email content is rendered safely as text.
9.  Add a way to reset and analyze another email.
10. Ensure the interface works at desktop and smaller screen sizes.

### Deliverables

-   Complete Next.js interface.
-   Typed API integration.
-   Reusable result components.
-   Loading, validation, and error states.
-   Frontend integration verification.

### Completion criteria

-   A user can paste an email and submit it.
-   The frontend sends the correct request to FastAPI.
-   Actual backend results appear in the interface.
-   Loading and error states work.
-   Findings and evidence are readable.
-   Raw email HTML is never executed or injected into the page.
-   A user can clear the input and perform another analysis.

------------------------------------------------------------------------

## Phase 8 --- End-to-end testing, hardening, and handover

### Objective

Verify the complete prototype, correct integration defects, and make it
easy for another developer or evaluator to run.

### Requirements

Test the application with a small, documented set of legitimate,
phishing, and malformed email examples.

### Work to build

1.  Prepare a local test corpus containing:
    -   Legitimate email.
    -   Urgent phishing email.
    -   Reply-To mismatch.
    -   Authentication failure reported in headers.
    -   Suspicious URL.
    -   Credential request.
    -   Incomplete headers.
    -   Malformed input.
2.  Run parser, analyzer, API, and frontend tests.
3.  Test the complete browser-to-backend workflow.
4.  Verify scoring and classification behavior.
5.  Check that missing data is not reported as a confirmed failure.
6.  Check that URLs are never visited.
7.  Check that raw email content is not persisted or logged.
8.  Fix critical bugs and document known limitations.
9.  Finalize the README with installation, startup, testing, and usage
    instructions.
10. Prepare a short demonstration sequence for project evaluation.

### Deliverables

-   Test email fixtures.
-   Automated test results.
-   End-to-end verification record.
-   Final README.
-   Known limitations section.
-   Demonstration-ready local prototype.

### Completion criteria

-   All critical automated tests pass.
-   The frontend and backend work together locally.
-   All major test scenarios produce sensible results.
-   No critical application crash occurs for malformed or incomplete
    input.
-   No external service or database is required.
-   A new developer can follow the README and run the application.
-   Known limitations are documented honestly.

------------------------------------------------------------------------

# 6. Final acceptance checklist

The project is ready for demonstration when all of the following are
true:

-   [ ] Frontend and backend start locally.
-   [ ] User can paste the complete raw email in one field.
-   [ ] Email headers, subject, and body are parsed.
-   [ ] Sender/header mismatches are detected.
-   [ ] Available SPF, DKIM, and DMARC results are extracted.
-   [ ] Missing authentication results are marked unavailable.
-   [ ] URLs are extracted and statically inspected.
-   [ ] Hybrid NLP analysis runs.
-   [ ] Suspicious phrases are identified with explanations.
-   [ ] Threat score is generated and bounded.
-   [ ] Classification is displayed.
-   [ ] Findings are returned with supporting evidence.
-   [ ] Results are displayed in the frontend.
-   [ ] Loading and error states work.
-   [ ] No database or external API is required.
-   [ ] Submitted email content is not intentionally persisted.
-   [ ] README contains working setup and run instructions.

# 7. Suggested project demonstration

A short demonstration can follow this sequence:

1.  Open the local application.
2.  Paste a legitimate sample email and analyze it.
3.  Show its score and low-risk classification.
4.  Paste a phishing sample containing an urgent credential request.
5.  Show the suspicious content findings and classification.
6.  Explain a Reply-To mismatch or authentication failure using the
    email headers.
7.  Show the extracted URL and explain the static checks.
8.  Briefly explain how the ML model and rule-based checks contribute to
    the final assessment.

Use controlled sample emails for the demonstration. Clearly identify
synthetic examples as synthetic.

# 8. Project completion definition

The initial release is complete when a user can paste a complete raw
email into the web application and receive a locally generated,
explainable email threat assessment through the integrated Next.js and
FastAPI system.

The project should demonstrate the complete technical pipeline---from
raw email parsing through hybrid NLP and threat scoring to a readable
frontend result---without depending on a database, external APIs, or
enterprise infrastructure.
