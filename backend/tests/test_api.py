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
