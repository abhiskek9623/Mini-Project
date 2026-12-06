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

- 24 backend tests passed
- parser, API, header, URL, and model artifact tests pass
- test suite is expected to emit only dependency/deprecation warnings

## Frontend

From `frontend/`:

```powershell
npm ci
npm run build
npm run lint
```

Current evidence:

- production build passes
- lint passes with one unused `Image` import warning in
  [frontend/app/page.tsx](../frontend/app/page.tsx)

## Phase-level verification

Phase exit evidence is recorded in [../progress.md](../progress.md). Detailed
module behavior is recorded in the other files under this directory.
