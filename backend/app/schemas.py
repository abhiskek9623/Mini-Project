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


class AnalyzeResponse(BaseModel):
    """Phase 1 baseline response: parsed email information only."""

    status: Literal["completed"] = "completed"
    parsed: ParsedEmail
