# AI-Powered Email Threat Detection and Forensic Intelligence Platform

Local academic prototype using Next.js + TypeScript, Tailwind CSS, and a FastAPI backend. All analysis runs locally without a database or external threat-intelligence APIs.

## Prerequisites

- Python 3.12 (recommended for prebuilt scikit-learn wheels on Windows)
- Node.js 20.9 or newer
- npm

## Backend setup and run

From the repository root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Verify the health endpoint at `http://127.0.0.1:8000/health`.

## Frontend setup and run

In a second terminal from the repository root:

```powershell
cd frontend
npm ci
npm run dev
```

Open `http://localhost:3000` in your browser.

## End-to-end usage

1. Open `http://localhost:3000` (configure `NEXT_PUBLIC_API_URL` if the backend runs on a different URL; defaults to `http://127.0.0.1:8000`).
2. Paste a complete raw email (headers, subject, and body) or click **Load Ordinary Sample** / **Load Suspicious Sample**, then click **Analyze Email** (or press `Ctrl/Cmd + Enter`).
3. Review the Examination Overview, header-reported **Delivery Path Timeline**, supplied SPF/DKIM/DMARC statuses, filterable findings with expandable evidence, statically inspected URLs with copy buttons, and collapsible raw headers/body.
4. Click **Analyze Another Email** or **Clear** to reset, or toggle **Dark Desk** / **Light Desk** in the header.

## Verification commands

Backend tests (from `backend/`):

```powershell
.\.venv\Scripts\python.exe -m pytest tests -v
```

Frontend build and lint (from `frontend/`):

```powershell
npm run build
npm run lint
```

## Known limitations

- **Synthetic ML corpus:** The local TF-IDF + Logistic Regression model is trained on a small 48-example synthetic dataset (`backend/ml/dataset.csv`) for academic demonstration. Its predictions are heuristic indicators and do not generalize as production accuracy.
- **No live DNS or reputation lookups:** SPF, DKIM, and DMARC statuses are read solely from pasted `Authentication-Results` headers (`unavailable` when missing) and are not independently verified.
- **Static URL inspection only:** Extracted URLs are never fetched, resolved, or crawled.
- **Investigation support only:** Scores and findings do not prove maliciousness, identify an attacker, or determine physical location.
- **No persistence or file upload:** Emails are pasted directly and processed in memory without database storage, `.eml` upload, or PDF export.

## Documentation

- [Project progress](progress.md)
- [Implementation documentation index](docs/README.md)
- [API documentation](docs/api.md)
- [Agent and engineering instructions](AGENTS.md)
- [Implementation plan](IMPLEMENTATION_PLAN.md)
