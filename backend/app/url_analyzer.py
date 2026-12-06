"""Extract and statically inspect URLs without making network requests."""

from __future__ import annotations

import html
import ipaddress
import re
from html.parser import HTMLParser
from urllib.parse import unquote, urlparse


SHORTENERS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd",
    "buff.ly", "cutt.ly", "rebrand.ly",
}

URL_PATTERN = re.compile(r"(?i)\b(?:https?|ftp)://[^\s<>\"]+", re.MULTILINE)


class _LinkParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.links: list[tuple[str, str]] = []
        self._href: str | None = None
        self._text: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag.lower() == "a":
            self._href = dict(attrs).get("href")
            self._text = []

    def handle_data(self, data: str) -> None:
        if self._href is not None:
            self._text.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() == "a" and self._href:
            self.links.append((html.unescape(self._href).strip(), " ".join(self._text).strip()))
            self._href = None
            self._text = []


def _normalize_url(url: str) -> str:
    return html.unescape(unquote(url.strip().rstrip(".,);]")))


def _host_is_ip(host: str) -> bool:
    try:
        ipaddress.ip_address(host)
        return True
    except ValueError:
        return False


def _warnings(url: str) -> list[str]:
    warnings: list[str] = []
    try:
        parsed = urlparse(url)
        host = (parsed.hostname or "").lower().rstrip(".")
    except ValueError:
        return ["URL parsing could not determine a valid hostname."]

    if not host:
        return warnings

    if _host_is_ip(host):
        warnings.append("Uses an IP-literal host.")
    if host in SHORTENERS:
        warnings.append("Uses a known URL-shortening domain.")
    if parsed.username:
        warnings.append("URL contains a user-info component.")

    labels = [label for label in host.split(".") if label]
    if len(labels) >= 5:
        warnings.append("Host has an unusually complex subdomain structure.")
    if "-" in host and len(host) >= 20:
        warnings.append("Host contains many hyphenated characters.")
    if re.search(r"(?:secure|verify|login|account|password|bank).*(?:-|\.)", host, re.IGNORECASE):
        warnings.append("Host name uses security or account-related lookalike wording.")
    return warnings


def analyze_urls(parsed_email: dict[str, object]) -> tuple[list[dict[str, object]], list[dict[str, str]]]:
    """Return deduplicated URL records and static warning findings."""
    text_parts: list[str] = []
    for key in ("plain_text_body", "html_body"):
        value = parsed_email.get(key)
        if isinstance(value, str) and value:
            text_parts.append(value)

    candidates: dict[str, str | None] = {}
    for text in text_parts:
        for match in URL_PATTERN.findall(text):
            url = _normalize_url(match)
            if url:
                candidates.setdefault(url, None)

    html_body = parsed_email.get("html_body")
    parser = _LinkParser()
    if isinstance(html_body, str):
        parser.feed(html_body)
    for href, display_text in parser.links:
        url = _normalize_url(href)
        if not url:
            continue
        candidates.setdefault(url, display_text or None)

    url_results: list[dict[str, object]] = []
    findings: list[dict[str, str]] = []

    for href, display_text in parser.links:
        url = _normalize_url(href)
        if not url:
            continue
        display_match = re.search(r"(?i)https?://([^\s/<]+)", display_text or "")
        if display_match:
            text_host = display_match.group(1).lower()
            href_host = (urlparse(url).hostname or "").lower()
            if text_host != href_host:
                findings.append({
                    "category": "URL Analysis",
                    "severity": "medium",
                    "reason": "HTML link text suggests a different destination host.",
                    "evidence": f"Link text: {display_text}\nDestination: {url}",
                })

    for url, display_text in candidates.items():
        if url.endswith("#mismatch"):
            continue
        warnings = _warnings(url)
        suspicious = bool(warnings)
        url_results.append({
            "url": url,
            "suspicious": suspicious,
            "reason": "; ".join(warnings) if warnings else "No static suspicious pattern detected.",
            "evidence": f"Link text: {display_text}" if display_text else url,
        })
        for warning in warnings:
            findings.append({
                "category": "URL Analysis",
                "severity": "medium",
                "reason": warning,
                "evidence": url,
            })

    return url_results, findings
