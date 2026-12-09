# Hybrid NLP Analyzer

**Implementation:** [backend/app/nlp_analyzer.py](../backend/app/nlp_analyzer.py)

**Phase:** 5

**Status:** Implemented and covered by unit and integration tests.

## Responsibility

The hybrid NLP analyzer runs two distinct layers on extracted readable email text
(preferring `plain_text_body`, falling back to tag-stripped `html_body` with
`<script>`/`<style>` excluded, and inspecting `subject` alongside the body):

1. **Local ML classifier:** Loads [backend/ml/model.joblib](../backend/ml/model.joblib)
   once at FastAPI startup via lifespan and outputs `ml_prediction` (`legitimate`,
   `phishing`, or `unavailable`), `ml_confidence`, and `ml_phishing_probability`.
2. **Rule-based phrase layer:** Matches transparent regex rules across five categories:
   - Urgency and Time Pressure
   - Account Threat or Suspension
   - Credential or OTP Request
   - Payment or Invoice Pressure
   - Sensitive Information Request

## Safeguards

- Missing or unreadable model files set `ml_prediction` to `unavailable` and
  continue rule-based analysis without crashing.
- Empty or whitespace-only email text sets `ml_prediction` to `unavailable`.
- ML output is kept in `content_analysis` separately from rule-based `findings`
  and is explicitly labeled as an indicator, not proof.
