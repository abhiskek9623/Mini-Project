"""Pydantic schemas for the public FastAPI contract."""

from typing import Literal

from pydantic import BaseModel, Field


class AnalyzeRequest(BaseModel):
    """Request body for parsing and analyzing a complete raw email."""

    raw_email: str = Field(..., description="Complete raw email text, including headers and body")


class ParsedEmail(BaseModel):
    """Normalized fields extracted from a raw email."""

    from_address: str | None = None
    to_address: str | None = None
    reply_to: str | None = None
    return_path: str | None = None
    subject: str | None = None
    date: str | None = None
    message_id: str | None = None
    received: list[str] = Field(default_factory=list)
    authentication_results: list[str] = Field(default_factory=list)
    plain_text_body: str | None = None
    html_body: str | None = None


class Finding(BaseModel):
    category: str
    severity: Literal["low", "medium", "high"]
    reason: str
    evidence: str


class Authentication(BaseModel):
    spf: Literal["pass", "fail", "neutral", "none", "unavailable"] = "unavailable"
    dkim: Literal["pass", "fail", "neutral", "none", "unavailable"] = "unavailable"
    dmarc: Literal["pass", "fail", "neutral", "none", "unavailable"] = "unavailable"


class URLResult(BaseModel):
    url: str
    suspicious: bool
    reason: str
    evidence: str


class SuspiciousPhrase(BaseModel):
    phrase: str
    category: str
    reason: str


class ContentAnalysis(BaseModel):
    ml_prediction: Literal["legitimate", "phishing", "unavailable"] = "unavailable"
    ml_confidence: float | None = None
    ml_phishing_probability: float | None = None
    suspicious_phrases: list[SuspiciousPhrase] = Field(default_factory=list)


class ScoreBreakdown(BaseModel):
    header_and_sender: int = 0
    url_indicators: int = 0
    rule_based_content: int = 0
    ml_prediction: int = 0
    corroboration: int = 0


class AnalyzeResponse(BaseModel):
    """Full end-to-end threat assessment response."""

    status: Literal["completed"] = "completed"
    score: int | None = None
    classification: Literal[
        "Low Risk",
        "Suspicious",
        "Likely Phishing",
        "Insufficient Evidence",
    ]
    summary: str
    reasons: list[str] = Field(default_factory=list)
    score_breakdown: ScoreBreakdown = Field(default_factory=ScoreBreakdown)
    parsed: ParsedEmail
    findings: list[Finding] = Field(default_factory=list)
    authentication: Authentication = Field(default_factory=Authentication)
    urls: list[URLResult] = Field(default_factory=list)
    content_analysis: ContentAnalysis = Field(default_factory=ContentAnalysis)
