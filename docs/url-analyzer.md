# URL Analyzer

**Implementation:** [backend/app/url_analyzer.py](../backend/app/url_analyzer.py)

**Phase:** 3

**Status:** Implemented and covered by unit and API tests.

## Responsibility

The URL analyzer extracts and statically inspects URLs from plain-text and HTML
bodies. It makes no network requests and does not open or resolve destinations.

## Extraction

- plain-text HTTP, HTTPS, and FTP-like URL candidates
- HTML anchor `href` destinations
- HTML link text retained as evidence
- repeated URLs deduplicated

## Static checks

- IP-literal host
- documented common URL shortener list
- URL user-info component
- unusually complex subdomain structure
- hyphen-heavy or unusually long host names
- account/security wording in host names
- HTML link-text/destination host mismatch

These checks are explainable indicators, not domain reputation decisions.
Unknown domains and HTTPS alone are not suspicious findings.

## Shortener list

`bit.ly`, `tinyurl.com`, `t.co`, `goo.gl`, `ow.ly`, `is.gd`, `buff.ly`,
`cutt.ly`, and `rebrand.ly`.
