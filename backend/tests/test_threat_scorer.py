from app.threat_scorer import calculate_threat_score


def test_low_risk_legitimate_email_scores_low() -> None:
    result = calculate_threat_score(
        parsed_email={
            "from_address": "alice@example.com",
            "to_address": "bob@example.net",
            "subject": "Quarterly agenda",
        },
        readable_text="Hello Bob, please review the quarterly agenda before Thursday.",
        authentication={"spf": "pass", "dkim": "pass", "dmarc": "pass"},
        header_findings=[],
        urls=[],
        url_findings=[],
        content_analysis={"ml_prediction": "legitimate", "ml_phishing_probability": 0.1},
        content_findings=[],
        matched_rule_ids=[],
    )

    assert result["score"] == 0
    assert result["classification"] == "Low Risk"


def test_missing_authentication_does_not_increase_score() -> None:
    result = calculate_threat_score(
        parsed_email={"from_address": "alice@example.com", "subject": "Hello"},
        readable_text="Please review the attached meeting agenda when convenient.",
        authentication={"spf": "unavailable", "dkim": "unavailable", "dmarc": "unavailable"},
        header_findings=[],
        urls=[],
        url_findings=[],
        content_analysis={"ml_prediction": "unavailable", "ml_phishing_probability": None},
        content_findings=[],
        matched_rule_ids=[],
    )

    assert result["score"] == 0
    assert result["classification"] == "Low Risk"


def test_repeated_rule_categories_and_urls_are_not_double_counted() -> None:
    single = calculate_threat_score(
        parsed_email={"from_address": "a@example.com"},
        readable_text="Urgent action required.",
        authentication={"spf": "unavailable", "dkim": "unavailable", "dmarc": "unavailable"},
        header_findings=[],
        urls=[{"url": "http://203.0.113.10/login", "suspicious": True, "reason": "IP", "evidence": "x"}],
        url_findings=[{"category": "URL Analysis", "severity": "medium", "reason": "Uses an IP-literal host.", "evidence": "http://203.0.113.10/login"}],
        content_analysis={"ml_prediction": "unavailable", "ml_phishing_probability": None},
        content_findings=[{"category": "Content Analysis", "severity": "medium", "reason": "Urgency", "evidence": "Urgent action required."}],
        matched_rule_ids=["urgency"],
    )
    repeated = calculate_threat_score(
        parsed_email={"from_address": "a@example.com"},
        readable_text="Urgent action required. Urgent! Respond now!",
        authentication={"spf": "unavailable", "dkim": "unavailable", "dmarc": "unavailable"},
        header_findings=[],
        urls=[{"url": "http://203.0.113.10/login", "suspicious": True, "reason": "IP", "evidence": "x"}],
        url_findings=[
            {"category": "URL Analysis", "severity": "medium", "reason": "Uses an IP-literal host.", "evidence": "http://203.0.113.10/login"},
            {"category": "URL Analysis", "severity": "medium", "reason": "Uses an IP-literal host.", "evidence": "http://203.0.113.10/other"},
        ],
        content_analysis={"ml_prediction": "unavailable", "ml_phishing_probability": None},
        content_findings=[
            {"category": "Content Analysis", "severity": "medium", "reason": "Urgency", "evidence": "Urgent action required."},
            {"category": "Content Analysis", "severity": "medium", "reason": "Urgency", "evidence": "Respond now!"},
        ],
        matched_rule_ids=["urgency", "urgency"],
    )

    assert single["score"] == repeated["score"]


def test_likely_phishing_score_is_bounded_and_classified() -> None:
    result = calculate_threat_score(
        parsed_email={"from_address": "security@bank.example", "reply_to": "scam@other.example"},
        readable_text="Urgent: your account will be suspended. Send your password and OTP immediately.",
        authentication={"spf": "fail", "dkim": "fail", "dmarc": "fail"},
        header_findings=[
            {"category": "Header Analysis", "severity": "medium", "reason": "Reply-To differs from From.", "evidence": "x"},
        ],
        urls=[{"url": "http://203.0.113.10/login", "suspicious": True, "reason": "IP", "evidence": "x"}],
        url_findings=[
            {"category": "URL Analysis", "severity": "medium", "reason": "Uses an IP-literal host.", "evidence": "x"},
            {"category": "URL Analysis", "severity": "medium", "reason": "HTML link text suggests a different destination host.", "evidence": "x"},
        ],
        content_analysis={"ml_prediction": "phishing", "ml_phishing_probability": 0.95},
        content_findings=[{"category": "Content Analysis", "severity": "high", "reason": "Credential", "evidence": "x"}],
        matched_rule_ids=["credential_request", "account_threat", "urgency", "payment_pressure"],
    )

    assert isinstance(result["score"], int)
    assert 60 <= result["score"] <= 100
    assert result["classification"] == "Likely Phishing"


def test_insufficient_evidence_returns_explicit_state() -> None:
    result = calculate_threat_score(
        parsed_email={},
        readable_text="xx",
        authentication={"spf": "unavailable", "dkim": "unavailable", "dmarc": "unavailable"},
        header_findings=[],
        urls=[],
        url_findings=[],
        content_analysis={"ml_prediction": "unavailable", "ml_phishing_probability": None},
        content_findings=[],
        matched_rule_ids=[],
    )

    assert result["score"] is None
    assert result["classification"] == "Insufficient Evidence"
