"""Analyze sender and authentication headers supplied in a raw email."""

from __future__ import annotations

import re
from email.utils import getaddresses
from typing import Literal


AuthenticationStatus = Literal["pass", "fail", "neutral", "none", "unavailable"]


def _addresses(value: str | None) -> list[str]:
    if not value:
        return []
    return [address.lower().strip() for _, address in getaddresses([value]) if address.strip()]


def _authentication_status(results: list[str], mechanism: str) -> AuthenticationStatus:
    pattern = re.compile(rf"\b{mechanism}\s*=\s*(pass|fail|neutral|none)\b", re.IGNORECASE)
    for result in results:
        match = pattern.search(result)
        if match:
            return match.group(1).lower()  # type: ignore[return-value]
    return "unavailable"


def analyze_headers(parsed_email: dict[str, object]) -> tuple[dict[str, AuthenticationStatus], list[dict[str, str]]]:
    """Return supplied authentication states and explainable header findings."""
    from_address = parsed_email.get("from_address")
    reply_to = parsed_email.get("reply_to")
    return_path = parsed_email.get("return_path")
    raw_results = parsed_email.get("authentication_results")
    auth_results = raw_results if isinstance(raw_results, list) else []
    auth_results = [str(result) for result in auth_results]

    findings: list[dict[str, str]] = []

    from_addresses = _addresses(str(from_address) if isinstance(from_address, str) else None)
    reply_addresses = _addresses(str(reply_to) if isinstance(reply_to, str) else None)
    if from_addresses and reply_addresses:
        if set(from_addresses) != set(reply_addresses):
            findings.append({
                "category": "Header Analysis",
                "severity": "medium",
                "reason": "Reply-To differs from From.",
                "evidence": f"From: {from_address}\nReply-To: {reply_to}",
            })

    return_addresses = _addresses(str(return_path) if isinstance(return_path, str) else None)
    if from_addresses and return_addresses:
        from_domain = from_addresses[0].rsplit("@", 1)[-1] if "@" in from_addresses[0] else ""
        return_domain = return_addresses[0].rsplit("@", 1)[-1] if "@" in return_addresses[0] else ""
        if from_domain and return_domain and from_domain != return_domain:
            findings.append({
                "category": "Header Analysis",
                "severity": "low",
                "reason": "Return-Path domain differs from From domain; this can be legitimate for mailing services.",
                "evidence": f"From: {from_address}\nReturn-Path: {return_path}",
            })

    authentication = {
        "spf": _authentication_status(auth_results, "spf"),
        "dkim": _authentication_status(auth_results, "dkim"),
        "dmarc": _authentication_status(auth_results, "dmarc"),
    }

    for mechanism in ("spf", "dkim", "dmarc"):
        status_value = authentication[mechanism]
        if status_value == "fail":
            pattern = re.compile(rf"\b{mechanism}\s*=\s*fail\b", re.IGNORECASE)
            matching_evidence = next(
                (result for result in auth_results if pattern.search(result)),
                "; ".join(auth_results),
            )
            findings.append({
                "category": "Header Analysis",
                "severity": "high",
                "reason": (
                    f"Supplied Authentication-Results header reports {mechanism.upper()} failure "
                    "(copied from pasted headers, not independently verified via DNS)."
                ),
                "evidence": matching_evidence,
            })

    return authentication, findings
