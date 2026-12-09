"""FastAPI application entrypoint for the local Email Forensics prototype."""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware

from .analyzer import analyze_raw_email
from .email_parser import MAX_RAW_EMAIL_CHARS
from .nlp_analyzer import load_nlp_model
from .schemas import AnalyzeRequest, AnalyzeResponse


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Load the local ML pipeline once at application startup."""
    app.state.nlp_model = load_nlp_model()
    yield


app = FastAPI(title="Email Forensics API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze_email(request: AnalyzeRequest, http_request: Request) -> AnalyzeResponse:
    """Parse and run the full local email threat analysis pipeline."""
    raw_email = request.raw_email

    if len(raw_email) > MAX_RAW_EMAIL_CHARS:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"raw_email exceeds the maximum of {MAX_RAW_EMAIL_CHARS} characters",
        )

    # Fallback to lazy load only if app was invoked without lifespan (e.g., direct TestClient without context)
    if not hasattr(http_request.app.state, "nlp_model"):
        http_request.app.state.nlp_model = load_nlp_model()
    model = http_request.app.state.nlp_model

    try:
        result = analyze_raw_email(raw_email, model=model)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    return AnalyzeResponse(**result)
