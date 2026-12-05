from pathlib import Path

import pytest

from app.email_parser import parse_raw_email


FIXTURES = Path(__file__).parent / "fixtures"


def fixture(name: str) -> str:
    return (FIXTURES / name).read_text(encoding="utf-8")


def test_plain_text_email_extracts_headers_and_body() -> None:
    parsed = parse_raw_email(fixture("plain_text.eml"))

    assert parsed["from_address"] == "Alice Example <alice@example.com>"
    assert parsed["to_address"] == "Bob Example <bob@example.net>"
    assert parsed["reply_to"] == "Alice Replies <replies@example.org>"
    assert parsed["return_path"] == "<bounce@example.com>"
    assert parsed["subject"] == "Quarterly update"
    assert parsed["date"] == "Fri, 05 Dec 2025 10:30:00 +0000"
    assert parsed["message_id"] == "<plain-123@example.com>"
    assert parsed["received"]
    assert parsed["authentication_results"]
    assert "Hello Bob" in str(parsed["plain_text_body"])
    assert parsed["html_body"] is None


def test_multipart_email_decodes_headers_and_bodies() -> None:
    parsed = parse_raw_email(fixture("multipart.eml"))

    assert parsed["from_address"] is not None
    assert "Jane" in str(parsed["from_address"])
    assert parsed["subject"] == "Encoded Subject for MIME"
    assert parsed["plain_text_body"] == "Hello from the plain text part."
    assert parsed["html_body"] == "<p>Hello from the HTML part.</p>"


def test_standalone_html_email_extracts_html_body_and_date() -> None:
    parsed = parse_raw_email(fixture("standalone_html.eml"))

    assert parsed["date"] == "Sat, 06 Dec 2025 09:15:00 +0000"
    assert parsed["plain_text_body"] is None
    assert parsed["html_body"] is not None
    assert "<h1>Welcome</h1>" in str(parsed["html_body"])
    assert "This is standalone HTML." in str(parsed["html_body"])


def test_supported_text_transfer_encodings_are_decoded() -> None:
    parsed = parse_raw_email(fixture("transfer_encodings.eml"))

    plain_text = str(parsed["plain_text_body"])
    assert "Quoted-printable café" in plain_text
    assert "continued here." in plain_text
    assert "Seven-bit plain text body." in plain_text
    assert "Eight-bit plain text body." in plain_text


def test_missing_headers_are_represented_without_exceptions() -> None:
    parsed = parse_raw_email(fixture("minimal.eml"))

    assert parsed["subject"] == "Minimal malformed-style message"
    assert parsed["from_address"] is None
    assert parsed["to_address"] is None
    assert parsed["reply_to"] is None
    assert parsed["return_path"] is None
    assert parsed["received"] == []
    assert parsed["authentication_results"] == []


def test_malformed_input_is_parsed_without_crashing() -> None:
    parsed = parse_raw_email(fixture("malformed.eml"))

    assert isinstance(parsed, dict)
    assert parsed["plain_text_body"] is not None


@pytest.mark.parametrize("raw_email", ["", "   ", "\n\t"])
def test_empty_input_is_rejected(raw_email: str) -> None:
    with pytest.raises(ValueError, match="must not be empty"):
        parse_raw_email(raw_email)
