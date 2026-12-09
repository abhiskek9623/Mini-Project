import logging
from pathlib import Path

from fastapi.testclient import TestClient

from app.main import app


FIXTURES = Path(__file__).parent / "fixtures"


def fixture(name: str) -> str:
    return (FIXTURES / name).read_text(encoding="utf-8")


def test_e2e_legitimate_email_scenario() -> None:
    with TestClient(app) as client:
        response = client.post("/analyze", json={"raw_email": fixture("legitimate_sample.eml")})

    assert response.status_code == 200
    body = response.json()
    assert body["classification"] == "Low Risk"
    assert body["score"] is not None and body["score"] <= 29
    assert body["authentication"] == {"spf": "pass", "dkim": "pass", "dmarc": "pass"}
    assert body["content_analysis"]["ml_prediction"] == "legitimate"


def test_e2e_phishing_urgent_reply_to_url_and_credentials_scenario() -> None:
    with TestClient(app) as client:
        response = client.post("/analyze", json={"raw_email": fixture("phishing_sample.eml")})

    assert response.status_code == 200
    body = response.json()
    assert body["classification"] == "Likely Phishing"
    assert body["score"] is not None and body["score"] >= 60
    assert body["authentication"] == {"spf": "fail", "dkim": "fail", "dmarc": "fail"}
    assert any("Reply-To differs" in f["reason"] for f in body["findings"])
    assert any(u["url"] == "http://203.0.113.10/login" and u["suspicious"] for u in body["urls"])
    assert body["content_analysis"]["ml_prediction"] == "phishing"
    assert len(body["content_analysis"]["suspicious_phrases"]) >= 2


def test_e2e_auth_failure_and_payment_pressure_scenario() -> None:
    with TestClient(app) as client:
        response = client.post("/analyze", json={"raw_email": fixture("auth_failure.eml")})

    assert response.status_code == 200
    body = response.json()
    assert body["authentication"] == {"spf": "fail", "dkim": "pass", "dmarc": "unavailable"}
    assert any("SPF failure" in f["reason"] for f in body["findings"])
    assert any(
        phrase["category"] == "Payment or Invoice Pressure"
        for phrase in body["content_analysis"]["suspicious_phrases"]
    )
    assert body["score"] is not None and body["score"] >= 30


def test_e2e_incomplete_headers_do_not_create_false_auth_failures() -> None:
    with TestClient(app) as client:
        response = client.post("/analyze", json={"raw_email": fixture("minimal.eml")})

    assert response.status_code == 200
    body = response.json()
    assert body["authentication"] == {
        "spf": "unavailable",
        "dkim": "unavailable",
        "dmarc": "unavailable",
    }
    assert body["score_breakdown"]["header_and_sender"] == 0
    assert body["classification"] == "Low Risk"


def test_e2e_malformed_email_returns_controlled_response() -> None:
    with TestClient(app) as client:
        malformed_res = client.post("/analyze", json={"raw_email": fixture("malformed.eml")})
        unusable_res = client.post("/analyze", json={"raw_email": "??? --- 12345"})

    assert malformed_res.status_code == 200
    malformed_body = malformed_res.json()
    assert malformed_body["status"] == "completed"
    assert malformed_body["classification"] in {"Low Risk", "Insufficient Evidence"}

    assert unusable_res.status_code == 200
    unusable_body = unusable_res.json()
    assert unusable_body["status"] == "completed"
    assert unusable_body["classification"] == "Insufficient Evidence"
    assert unusable_body["score"] is None


def test_e2e_raw_email_content_is_not_logged(caplog) -> None:
    secret_marker = "SECRET-BODY-TOKEN-998877"
    raw_email = (
        "From: alice@example.com\n"
        "Subject: Sensitive check\n\n"
        f"Please keep {secret_marker} private and out of logs."
    )

    with caplog.at_level(logging.DEBUG):
        with TestClient(app) as client:
            response = client.post("/analyze", json={"raw_email": raw_email})

    assert response.status_code == 200
    assert secret_marker not in caplog.text
