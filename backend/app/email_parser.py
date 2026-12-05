"""Parse raw email text into a normalized, non-verdict representation."""

from __future__ import annotations

import os
from email import policy
from email.header import decode_header, make_header
from email.message import Message
from email.parser import Parser


MAX_RAW_EMAIL_CHARS = int(os.getenv("MAX_RAW_EMAIL_CHARS", "200000"))


def decode_mime_header(value: str | None) -> str | None:
    """Decode an RFC 2047 encoded header without inventing a missing value."""
    if value is None:
        return None

    try:
        decoded = str(make_header(decode_header(value)))
    except (LookupError, UnicodeDecodeError, ValueError):
        decoded = value

    return decoded.strip() or None


def _decode_text_payload(part: Message) -> str:
    """Decode a text MIME payload using its declared charset when available."""
    charset = part.get_content_charset() or "utf-8"
    payload = part.get_payload(decode=True)

    if payload is None:
        raw_payload = part.get_payload()
        if isinstance(raw_payload, str):
            return raw_payload
        return ""

    if isinstance(payload, str):
        return payload

    try:
        return payload.decode(charset, errors="replace")
    except (LookupError, UnicodeDecodeError):
        return payload.decode("utf-8", errors="replace")


def _header(message: Message, name: str) -> str | None:
    value = message.get(name)
    return decode_mime_header(str(value) if value is not None else None)


def parse_raw_email(raw_email: str) -> dict[str, object]:
    """Parse a complete raw email and return normalized field values."""
    if not isinstance(raw_email, str):
        raise ValueError("raw_email must be a string")

    if not raw_email.strip():
        raise ValueError("raw_email must not be empty")

    message = Parser(policy=policy.default).parsestr(raw_email)

    plain_parts: list[str] = []
    html_parts: list[str] = []

    if message.is_multipart():
        for part in message.walk():
            if part.is_multipart():
                continue

            if part.get_content_disposition() == "attachment":
                continue

            content_type = part.get_content_type()
            if content_type == "text/plain":
                plain_parts.append(_decode_text_payload(part))
            elif content_type == "text/html":
                html_parts.append(_decode_text_payload(part))
    else:
        content_type = message.get_content_type()
        if content_type == "text/plain":
            plain_parts.append(_decode_text_payload(message))
        elif content_type == "text/html":
            html_parts.append(_decode_text_payload(message))

    return {
        "from_address": _header(message, "From"),
        "to_address": _header(message, "To"),
        "reply_to": _header(message, "Reply-To"),
        "return_path": _header(message, "Return-Path"),
        "subject": _header(message, "Subject"),
        "date": _header(message, "Date"),
        "message_id": _header(message, "Message-ID"),
        "received": [str(value) for value in message.get_all("Received", [])],
        "authentication_results": [
            str(value) for value in message.get_all("Authentication-Results", [])
        ],
        "plain_text_body": "\n".join(part.strip() for part in plain_parts if part.strip()) or None,
        "html_body": "\n".join(part.strip() for part in html_parts if part.strip()) or None,
    }
