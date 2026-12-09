from app.header_analyzer import analyze_headers


def test_reply_to_mismatch_and_authentication_results() -> None:
    parsed = {
        "from_address": "Alice <alice@company.example>",
        "reply_to": "Support <support@other.example>",
        "return_path": "<bounce@company.example>",
        "authentication_results": [
            "mx.example; spf=pass smtp.mailfrom=company.example; dkim=fail header.d=company.example; dmarc=none"
        ],
    }

    authentication, findings = analyze_headers(parsed)

    assert authentication == {"spf": "pass", "dkim": "fail", "dmarc": "none"}
    assert any("Reply-To differs" in finding["reason"] for finding in findings)
    assert any("DKIM failure" in finding["reason"] for finding in findings)


def test_matching_sender_and_missing_authentication_are_not_failures() -> None:
    parsed = {
        "from_address": "alice@company.example",
        "reply_to": "alice@company.example",
        "return_path": "<bounce@company.example>",
        "authentication_results": [],
    }

    authentication, findings = analyze_headers(parsed)

    assert authentication == {"spf": "unavailable", "dkim": "unavailable", "dmarc": "unavailable"}
    assert findings == []


def test_return_path_difference_is_reported_cautiously() -> None:
    parsed = {
        "from_address": "alice@company.example",
        "reply_to": None,
        "return_path": "<bounce@mailer.example>",
        "authentication_results": [],
    }

    _, findings = analyze_headers(parsed)

    assert len(findings) == 1
    assert "can be legitimate" in findings[0]["reason"]
