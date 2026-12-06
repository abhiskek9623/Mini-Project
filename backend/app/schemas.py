"""Pydantic schemas for the public FastAPI contract."""

from typing import Literal

from pydantic import BaseModel, Field


class AnalyzeRequest(BaseModel):
    """Request body for parsing a complete raw email."""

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


class AnalyzeResponse(BaseModel):
    """Phase 2/3 response with parsed data and header/URL findings."""

    status: Literal["completed"] = "completed"
    parsed: ParsedEmail
    findings: list[Finding] = Field(default_factory=list)
    authentication: Authentication = Field(default_factory=Authentication)
    urls: list[URLResult] = Field(default_factory=list)
