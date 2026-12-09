# Testing and Verification

## Backend

From `backend/`:

```powershell
python -m pip install -r requirements.txt
python -m pytest tests -v
python ml\prepare_dataset.py
python ml\train_model.py
```

Current evidence:

- 43 backend tests passed (parser, header, URL, ML model artifact, hybrid NLP, threat scorer, API, and end-to-end scenarios)
- includes checks confirming no outbound network calls and no logging of raw email bodies
- test suite emits only a Starlette/AnyIO deprecation warning

## Frontend

From `frontend/`:

```powershell
npm ci
npm run build
npm run lint
```

Current evidence:

- production build passes (`next build`)
- ESLint passes with 0 errors and 0 warnings

## Phase-level verification

Phase exit evidence is recorded in [../progress.md](../progress.md). Detailed
module behavior is recorded in the other files under this directory.
