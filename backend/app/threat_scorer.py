"""Explainable heuristic threat scoring engine for email investigation support."""

from __future__ import annotations

import re
from typing import Literal


Classification = Literal[
    "Low Risk",
    "Suspicious",
    "Likely Phishing",
    "Insufficient Evidence",
]

# Documented category caps (sum = 100)
CATEGORY_CAPS: dict[str, int] = {
    "header_and_sender": 20,
    "url_indicators": 20,
    "rule_based_content": 25,
    "ml_prediction": 25,
    "corroboration": 10,
}

# Header & sender signal weights (applied once per signal)
HEADER_WEIGHTS: dict[str, int] = {
    "reply_to_mismatch": 12,
    "return_path_mismatch": 3,
    "spf_fail": 8,
    "dkim_fail": 8,
    "dmarc_fail": 10,
}

# Static URL signal weights (applied once per unique signal type across all URLs)
URL_SIGNAL_WEIGHTS: dict[str, int] = {
    "ip_literal": 14,
    "html_mismatch": 14,
    "user_info": 12,
    "shortener": 8,
    "lookalike_wording": 8,
    "complex_host": 5,
}

# Rule-based NLP category weights (applied once per distinct matched rule category)
CONTENT_RULE_WEIGHTS: dict[str, int] = {
    "credential_request": 10,
    "payment_pressure": 8,
    "sensitive_info": 8,
    "account_threat": 7,
    "call_to_action": 6,
    "urgency": 5,
}

# Classification thresholds (prototype heuristic bands)
CLASSIFICATION_THRESHOLDS: tuple[tuple[int, Classification], ...] = (
    (60, "Likely Phishing"),
    (30, "Suspicious"),
    (0, "Low Risk"),
)


def _has_sufficient_evidence(
    parsed_email: dict[str, object],
    readable_text: str,
    header_findings: list[dict[str, str]],
    url_findings: list[dict[str, str]],
    content_findings: list[dict[str, str]],
    urls: list[dict[str, object]],
) -> bool:
    has_key_headers = any(
        bool(parsed_email.get(field))
        for field in (
            "from_address",
            "to_address",
            "reply_to",
            "return_path",
            "subject",
            "authentication_results",
        )
    )
    if has_key_headers or urls or header_findings or url_findings or content_findings:
        return True

    words = re.findall(r"[A-Za-z]{2,}", readable_text)
    return len(words) >= 4


def _classify_score(score: int) -> Classification:
    for threshold, label in CLASSIFICATION_THRESHOLDS:
        if score >= threshold:
            return label
    return "Low Risk"


def _score_headers(
    authentication: dict[str, str],
    header_findings: list[dict[str, str]],
) -> tuple[int, list[str], bool]:
    points = 0
    reasons: list[str] = []
    material_signal = False

    reasons_text = [finding.get("reason", "") for finding in header_findings]
    if any("Reply-To differs" in reason for reason in reasons_text):
        points += HEADER_WEIGHTS["reply_to_mismatch"]
        reasons.append("Reply-To address differs from the From address.")
        material_signal = True

    if any("Return-Path domain differs" in reason for reason in reasons_text):
        points += HEADER_WEIGHTS["return_path_mismatch"]
        reasons.append("Return-Path domain differs from From domain (can occur on legitimate mailing services).")

    for mechanism in ("spf", "dkim", "dmarc"):
        if authentication.get(mechanism) == "fail":
            points += HEADER_WEIGHTS[f"{mechanism}_fail"]
            reasons.append(f"Supplied Authentication-Results header reports {mechanism.upper()} failure.")
            material_signal = True

    return min(CATEGORY_CAPS["header_and_sender"], points), reasons, material_signal


def _score_urls(url_findings: list[dict[str, str]]) -> tuple[int, list[str]]:
    seen_signals: set[str] = set()
    reasons: list[str] = []

    signal_matchers: tuple[tuple[str, str, str], ...] = (
        ("ip_literal", "IP-literal host", "Email contains a URL using a raw IP address instead of a domain name."),
        ("html_mismatch", "different destination host", "HTML link text displays a different host than its actual destination URL."),
        ("user_info", "user-info component", "Email contains a URL with embedded user-info (@) credentials/obfuscation."),
        ("shortener", "URL-shortening domain", "Email contains a shortened URL whose final destination cannot be inspected statically."),
        ("lookalike_wording", "lookalike wording", "URL hostname uses security or account-verification wording."),
        ("complex_host", "subdomain structure", "URL uses an unusually complex subdomain structure."),
        ("complex_host", "hyphenated characters", "URL hostname contains many hyphenated segments."),
    )

    for finding in url_findings:
        reason_text = finding.get("reason", "")
        for signal_key, needle, summary_reason in signal_matchers:
            if needle in reason_text and signal_key not in seen_signals:
                seen_signals.add(signal_key)
                reasons.append(summary_reason)

    points = sum(URL_SIGNAL_WEIGHTS[key] for key in seen_signals)
    return min(CATEGORY_CAPS["url_indicators"], points), reasons


def _score_content_rules(matched_rule_ids: list[str]) -> tuple[int, list[str]]:
    unique_ids = list(dict.fromkeys(matched_rule_ids))
    rule_descriptions = {
        "credential_request": "Body includes language requesting passwords, OTPs, or login credentials.",
        "payment_pressure": "Body includes urgent payment, invoice, bank-detail, or gift-card pressure.",
        "sensitive_info": "Body requests sensitive personal or identity information.",
        "account_threat": "Body warns of account suspension, closure, or unauthorized access.",
        "call_to_action": "Body pushes the reader to click a link or log in to verify an account.",
        "urgency": "Body uses urgent deadlines or time-pressure wording.",
    }
    points = sum(CONTENT_RULE_WEIGHTS.get(rule_id, 0) for rule_id in unique_ids)
    reasons = [rule_descriptions[rule_id] for rule_id in unique_ids if rule_id in rule_descriptions]
    return min(CATEGORY_CAPS["rule_based_content"], points), reasons


def _score_ml(
    ml_prediction: str,
    ml_phishing_probability: float | None,
) -> tuple[int, list[str]]:
    if ml_prediction != "phishing":
        return 0, []

    if ml_phishing_probability is not None:
        scaled = round(CATEGORY_CAPS["ml_prediction"] * ml_phishing_probability)
        points = min(CATEGORY_CAPS["ml_prediction"], max(10, scaled))
        pct = round(ml_phishing_probability * 100)
        return points, [
            f"Local TF-IDF + Logistic Regression model flagged the text as phishing-like ({pct}% model probability; indicator only, not proof)."
        ]

    return 10, [
        "Local TF-IDF + Logistic Regression model flagged the text as phishing-like (indicator only, not proof)."
    ]


def calculate_threat_score(
    parsed_email: dict[str, object],
    readable_text: str,
    authentication: dict[str, str],
    header_findings: list[dict[str, str]],
    urls: list[dict[str, object]],
    url_findings: list[dict[str, str]],
    content_analysis: dict[str, object],
    content_findings: list[dict[str, str]],
    matched_rule_ids: list[str],
) -> dict[str, object]:
    """Compute a bounded, deduplicated threat score and explanation."""
    if not _has_sufficient_evidence(
        parsed_email=parsed_email,
        readable_text=readable_text,
        header_findings=header_findings,
        url_findings=url_findings,
        content_findings=content_findings,
        urls=urls,
    ):
        return {
            "score": None,
            "classification": "Insufficient Evidence",
            "summary": (
                "Insufficient email headers or readable content to produce a reliable threat score. "
                "Paste complete raw email headers and body for investigation."
            ),
            "reasons": [
                "No email headers, URLs, or sufficient readable text were found in the submitted input."
            ],
            "score_breakdown": {
                "header_and_sender": 0,
                "url_indicators": 0,
                "rule_based_content": 0,
                "ml_prediction": 0,
                "corroboration": 0,
            },
        }

    header_points, header_reasons, header_material = _score_headers(authentication, header_findings)
    url_points, url_reasons = _score_urls(url_findings)
    rule_points, rule_reasons = _score_content_rules(matched_rule_ids)

    ml_prediction = str(content_analysis.get("ml_prediction", "unavailable"))
    raw_prob = content_analysis.get("ml_phishing_probability")
    ml_prob = float(raw_prob) if isinstance(raw_prob, (int, float)) else None
    ml_points, ml_reasons = _score_ml(ml_prediction, ml_prob)

    active_domains = sum([
        header_material,
        url_points > 0,
        rule_points > 0,
        ml_points > 0,
    ])
    if active_domains >= 3:
        corroboration_points = CATEGORY_CAPS["corroboration"]
    elif active_domains == 2:
        corroboration_points = 5
    else:
        corroboration_points = 0

    total_score = min(
        100,
        max(0, header_points + url_points + rule_points + ml_points + corroboration_points),
    )
    classification = _classify_score(total_score)

    reasons = header_reasons + url_reasons + rule_reasons + ml_reasons
    if corroboration_points > 0:
        reasons.append(
            f"Multiple independent analysis modules ({active_domains} categories) surfaced indicators."
        )

    if not reasons:
        if ml_prediction == "legitimate":
            reasons.append("No suspicious header, URL, or content rules matched, and the local ML model predicted legitimate.")
        else:
            reasons.append("No suspicious header, URL, or content indicators were detected in the supplied text.")

    if classification == "Likely Phishing":
        summary = (
            "Multiple high-risk phishing indicators were detected across the supplied email. "
            "Treat this result as investigation support and verify independently before taking action."
        )
    elif classification == "Suspicious":
        summary = (
            "Some suspicious indicators require review. "
            "Inspect the flagged headers, links, and phrases before trusting the message."
        )
    else:
        summary = (
            "Low risk based on supplied headers, static URL inspection, and content analysis. "
            "Missing headers or unverified domains still warrant normal caution."
        )

    return {
        "score": total_score,
        "classification": classification,
        "summary": summary,
        "reasons": reasons,
        "score_breakdown": {
            "header_and_sender": header_points,
            "url_indicators": url_points,
            "rule_based_content": rule_points,
            "ml_prediction": ml_points,
            "corroboration": corroboration_points,
        },
    }
