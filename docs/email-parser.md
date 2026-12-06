# Email Parser

**Implementation:** [backend/app/email_parser.py](../backend/app/email_parser.py)

**Phase:** 1

**Status:** Implemented and covered by parser/API tests.

## Responsibility

The email parser converts complete raw email text into normalized fields for the
analysis modules. It uses Python's standard-library `email` package.

## Extracted fields

- From
- To
- Reply-To
- Return-Path
- Subject
- Date
- Message-ID
- Received headers
- Authentication-Results headers
- Plain-text body
- HTML body

Missing headers are returned as `null` or empty lists. Header values are
MIME-decoded when possible.

## Supported behavior

- Plain-text emails
- Standalone HTML emails
- Multipart/alternative emails
- Base64 and quoted-printable text payloads
- MIME-encoded subject and sender headers
- Attachment parts excluded from body selection
- Malformed and incomplete raw email text handled without exceptions
- Configurable 200,000-character default raw-input limit

The parser does not decide whether a message is malicious and does not calculate
a threat score.

## Public functions

- `decode_mime_header(value)`
- `parse_raw_email(raw_email)`

## Verification

Representative fixtures cover plain text, HTML, multipart MIME, encoded
transfer values, missing headers, and malformed input under
[backend/tests/fixtures](../backend/tests/fixtures).
