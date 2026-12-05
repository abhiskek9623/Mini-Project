from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from .email_parser import MAX_RAW_EMAIL_CHARS, parse_raw_email
from .schemas import AnalyzeRequest, AnalyzeResponse, ParsedEmail

app = FastAPI(title="Email Forensics API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze_email(request: AnalyzeRequest) -> AnalyzeResponse:
    """Parse a raw email and return normalized fields without risk analysis."""
    raw_email = request.raw_email

    if len(raw_email) > MAX_RAW_EMAIL_CHARS:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"raw_email exceeds the maximum of {MAX_RAW_EMAIL_CHARS} characters",
        )

    try:
        parsed = parse_raw_email(raw_email)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    return AnalyzeResponse(parsed=ParsedEmail(**parsed))
