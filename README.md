# AI-Powered Email Threat Detection and Forensic Intelligence Platform

Local academic prototype using Next.js + TypeScript, Tailwind CSS, and a FastAPI backend. This repository is currently at Phase 1: the frontend remains an independently runnable Phase 0 shell, while the backend accepts raw email text for parsing.

## Prerequisites

- Python 3.11 or newer
- Node.js 20.9 or newer
- npm

## Backend setup

From the repository root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

Run the backend:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Verify the health endpoint:

```text
http://127.0.0.1:8000/health
```

## Frontend setup

From the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Open:

```text
http://localhost:3000
```

The frontend development server must remain running while viewing the application. The Phase 0 Analyze Email button is intentionally not connected to the backend.

## Phase 1 API

Send the complete raw email to `POST http://127.0.0.1:8000/analyze`:

```json
{
  "raw_email": "From: sender@example.com\nSubject: Example\n\nEmail body"
}
```

The response contains normalized parsed fields under `parsed`. It is a parsing result, not a threat verdict.

More details and examples are in `backend/README.md`.

## Backend tests

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m pytest tests -v
```

## Stop local servers

Press `Ctrl+C` in each server terminal.

## Current scope

- Phase 0 frontend and backend skeleton
- Phase 1 raw-email parsing and `POST /analyze`
- No database or external service
- No frontend API integration yet
- No header verdict, URL analysis, NLP, ML, or threat scoring

See `AGENTS.md` and `IMPLEMENTATION_PLAN.md` for mandatory architecture and scope rules.
