from pathlib import Path

from fastapi.testclient import TestClient

from app.email_parser import MAX_RAW_EMAIL_CHARS
from app.main import app


client = TestClient(app)
FIXTURES = Path(__file__).parent / "fixtures"


def fixture(name: str) -> str:
    return (FIXTURES / name).read_text(encoding="utf-8")


def test_health_endpoint_returns_success() -> None:
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_analyze_returns_parsed_email_without_verdict() -> None:
    raw_email = (
        "From: sender@example.com\n"
        "To: recipient@example.net\n"
        "Subject: Test subject\n\n"
        "Test plain-text body"
    )

    response = client.post("/analyze", json={"raw_email": raw_email})

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "completed"
    assert body["parsed"]["subject"] == "Test subject"
    assert body["parsed"]["plain_text_body"] == "Test plain-text body"
    assert body["authentication"] == {
        "spf": "unavailable",
        "dkim": "unavailable",
        "dmarc": "unavailable",
    }


def test_analyze_handles_malformed_email_safely() -> None:
    response = client.post("/analyze", json={"raw_email": fixture("malformed.eml")})

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "completed"
    assert body["parsed"]["plain_text_body"] is not None


def test_analyze_rejects_empty_email() -> None:
    response = client.post("/analyze", json={"raw_email": "   "})

    assert response.status_code == 422
    assert "must not be empty" in response.json()["detail"]


def test_analyze_rejects_missing_raw_email() -> None:
    response = client.post("/analyze", json={})

    assert response.status_code == 422


def test_analyze_accepts_exact_maximum_input_size() -> None:
    raw_email = "x" * MAX_RAW_EMAIL_CHARS

    response = client.post("/analyze", json={"raw_email": raw_email})

    assert response.status_code == 200
    assert response.json()["status"] == "completed"


def test_analyze_rejects_oversized_input() -> None:
    raw_email = "x" * (MAX_RAW_EMAIL_CHARS + 1)

    response = client.post("/analyze", json={"raw_email": raw_email})

    assert response.status_code == 413


def test_analyze_combines_header_and_url_findings() -> None:
    raw_email = (
        "From: Alice <alice@company.example>\n"
        "Reply-To: Support <support@unknown.example>\n"
        "Authentication-Results: mx.example; spf=fail; dkim=pass; dmarc=neutral\n"
        "Subject: Account review\n"
        "MIME-Version: 1.0\n"
        "Content-Type: text/html\n\n"
        '<a href="http://203.0.113.10/login">https://company.example/account</a>'
    )

    response = client.post("/analyze", json={"raw_email": raw_email})

    assert response.status_code == 200
    body = response.json()
    assert body["authentication"] == {"spf": "fail", "dkim": "pass", "dmarc": "neutral"}
    assert any("Reply-To differs" in finding["reason"] for finding in body["findings"])
    assert any(url["url"] == "http://203.0.113.10/login" for url in body["urls"])


def test_analyze_legitimate_email_end_to_end() -> None:
    raw_email = (
        "From: Maya <maya@company.example>\n"
        "To: Team <team@company.example>\n"
        "Authentication-Results: mx.company.example; spf=pass; dkim=pass; dmarc=pass\n"
        "Subject: Quarterly meeting agenda\n\n"
        "Hello team, the quarterly meeting is scheduled for Thursday at 10 AM. "
        "Please review the agenda before the call."
    )

    with TestClient(app) as lifespan_client:
        response = lifespan_client.post("/analyze", json={"raw_email": raw_email})

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "completed"
    assert 0 <= body["score"] <= 29
    assert body["classification"] == "Low Risk"
    assert body["authentication"] == {"spf": "pass", "dkim": "pass", "dmarc": "pass"}
    assert body["content_analysis"]["ml_prediction"] == "legitimate"


def test_analyze_phishing_email_end_to_end() -> None:
    raw_email = (
        "From: Security Support <support@bank-notice.example>\n"
        "Reply-To: Verify Desk <verify@unknown-relay.example>\n"
        "Authentication-Results: mx.example; spf=fail; dkim=fail; dmarc=fail\n"
        "Subject: Urgent: Account suspended within 2 hours\n"
        "MIME-Version: 1.0\n"
        "Content-Type: text/html\n\n"
        "<p>Urgent: your bank account will be suspended within two hours.</p>"
        "<p>Verify your password and one-time code immediately at "
        '<a href="http://203.0.113.10/login">https://bank.example/secure</a>.</p>'
    )

    with TestClient(app) as lifespan_client:
        response = lifespan_client.post("/analyze", json={"raw_email": raw_email})

    assert response.status_code == 200
    body = response.json()
    assert 60 <= body["score"] <= 100
    assert body["classification"] == "Likely Phishing"
    assert body["content_analysis"]["ml_prediction"] == "phishing"
    assert len(body["content_analysis"]["suspicious_phrases"]) >= 2
    assert any(u["suspicious"] for u in body["urls"])
    assert body["score_breakdown"]["header_and_sender"] > 0
    assert body["score_breakdown"]["url_indicators"] > 0
    assert body["score_breakdown"]["rule_based_content"] > 0


def test_analyze_returns_insufficient_evidence_for_unusable_input() -> None:
    response = client.post("/analyze", json={"raw_email": "x" * 120})

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "completed"
    assert body["score"] is None
    assert body["classification"] == "Insufficient Evidence"


def test_analyze_makes_no_network_requests(monkeypatch) -> None:
    import socket
    import urllib.request

    def forbid_network(*args, **kwargs):
        raise AssertionError("Outbound network call is forbidden during email analysis")

    monkeypatch.setattr(socket, "create_connection", forbid_network)
    monkeypatch.setattr(urllib.request, "urlopen", forbid_network)

    raw_email = (
        "From: alerts@example.com\n"
        "Subject: Check link\n\n"
        "Visit https://bit.ly/example-test and http://198.51.100.20/verify now."
    )
    response = client.post("/analyze", json={"raw_email": raw_email})

    assert response.status_code == 200
    assert len(response.json()["urls"]) == 2
