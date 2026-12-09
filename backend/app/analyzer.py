"""Analysis orchestrator connecting parsing, header, URL, NLP, and scoring modules."""

from __future__ import annotations

from typing import Any

from .email_parser import parse_raw_email
from .header_analyzer import analyze_headers
from .nlp_analyzer import analyze_content, extract_readable_text
from .threat_scorer import calculate_threat_score
from .url_analyzer import analyze_urls


def analyze_raw_email(raw_email: str, model: Any | None = None) -> dict[str, object]:
    """Run the full local analysis pipeline on a raw email string."""
    parsed = parse_raw_email(raw_email)
    authentication, header_findings = analyze_headers(parsed)
    urls, url_findings = analyze_urls(parsed)
    _, _, readable_text = extract_readable_text(parsed)
    content_analysis, content_findings, matched_rule_ids = analyze_content(
        parsed,
        model=model,
    )
    threat_assessment = calculate_threat_score(
        parsed_email=parsed,
        readable_text=readable_text,
        authentication=authentication,
        header_findings=header_findings,
        urls=urls,
        url_findings=url_findings,
        content_analysis=content_analysis,
        content_findings=content_findings,
        matched_rule_ids=matched_rule_ids,
    )

    return {
        "status": "completed",
        "score": threat_assessment["score"],
        "classification": threat_assessment["classification"],
        "summary": threat_assessment["summary"],
        "reasons": threat_assessment["reasons"],
        "score_breakdown": threat_assessment["score_breakdown"],
        "parsed": parsed,
        "findings": header_findings + url_findings + content_findings,
        "authentication": authentication,
        "urls": urls,
        "content_analysis": content_analysis,
    }
