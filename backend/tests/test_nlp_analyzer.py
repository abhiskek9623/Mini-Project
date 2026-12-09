from pathlib import Path

from app.nlp_analyzer import analyze_content, load_nlp_model


MODEL_PATH = Path(__file__).resolve().parents[1] / "ml" / "model.joblib"


def test_nlp_analyzer_predicts_phishing_and_extracts_phrases() -> None:
    model = load_nlp_model(MODEL_PATH)
    parsed = {
        "subject": "Urgent: Account Suspended",
        "plain_text_body": (
            "Your account will be suspended within 2 hours. "
            "Verify your password and one-time code immediately."
        ),
        "html_body": None,
    }

    content_analysis, findings, matched_rule_ids = analyze_content(parsed, model=model)

    assert content_analysis["ml_prediction"] == "phishing"
    assert isinstance(content_analysis["ml_confidence"], float)
    assert isinstance(content_analysis["ml_phishing_probability"], float)
    assert "urgency" in matched_rule_ids
    assert "account_threat" in matched_rule_ids
    assert "credential_request" in matched_rule_ids
    assert len(content_analysis["suspicious_phrases"]) >= 2
    assert all(finding["category"] == "Content Analysis" for finding in findings)


def test_nlp_analyzer_predicts_legitimate_without_false_rule_hits() -> None:
    model = load_nlp_model(MODEL_PATH)
    parsed = {
        "subject": "Quarterly team meeting",
        "plain_text_body": (
            "Hello team, the quarterly meeting is scheduled for Thursday at 10 AM. "
            "Please review the agenda before the call."
        ),
        "html_body": None,
    }

    content_analysis, findings, matched_rule_ids = analyze_content(parsed, model=model)

    assert content_analysis["ml_prediction"] == "legitimate"
    assert matched_rule_ids == []
    assert content_analysis["suspicious_phrases"] == []
    assert findings == []


def test_nlp_analyzer_handles_html_only_body_and_payment_sensitive_rules() -> None:
    model = load_nlp_model(MODEL_PATH)
    parsed = {
        "subject": "Invoice update",
        "plain_text_body": None,
        "html_body": (
            "<html><body><script>alert('ignore')</script>"
            "<p>Overdue invoice payment required now using a gift card.</p>"
            "<p>Disclose your social security information today.</p>"
            "</body></html>"
        ),
    }

    content_analysis, findings, matched_rule_ids = analyze_content(parsed, model=model)

    assert "payment_pressure" in matched_rule_ids
    assert "sensitive_info" in matched_rule_ids
    assert all("alert" not in item["phrase"] for item in content_analysis["suspicious_phrases"])
    assert len(findings) >= 2


def test_nlp_analyzer_handles_missing_model_and_empty_body_safely() -> None:
    missing_model = load_nlp_model(Path("nonexistent_model_file.joblib"))
    assert missing_model is None

    parsed_empty = {
        "subject": None,
        "plain_text_body": None,
        "html_body": None,
    }
    content_analysis, findings, matched_rule_ids = analyze_content(parsed_empty, model=missing_model)

    assert content_analysis["ml_prediction"] == "unavailable"
    assert content_analysis["ml_confidence"] is None
    assert content_analysis["suspicious_phrases"] == []
    assert findings == []
    assert matched_rule_ids == []

    parsed_with_rules_only = {
        "subject": "Final notice",
        "plain_text_body": "Pay the overdue invoice immediately or lose access.",
        "html_body": None,
    }
    rule_only_analysis, rule_findings, rule_ids = analyze_content(
        parsed_with_rules_only,
        model=None,
    )
    assert rule_only_analysis["ml_prediction"] == "unavailable"
    assert "payment_pressure" in rule_ids
    assert len(rule_findings) >= 1
