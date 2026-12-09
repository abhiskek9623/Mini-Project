# Email Forensics Frontend

Next.js and TypeScript **Forensic Examination Desk** frontend for the local Email Forensics prototype.

## Run locally

From `frontend/`:

```powershell
npm ci
npm run dev
```

Open `http://localhost:3000`.

By default, requests are sent to `http://127.0.0.1:8000`. Override this with `NEXT_PUBLIC_API_URL` if needed.

## Features

- Monospace raw-email input with live `200,000` character counter, `Clear`, `Ctrl/Cmd+Enter` submit shortcut, and ordinary/suspicious sample loaders
- Light and dark themes (`Dark Desk` / `Light Desk`) respecting system preference and `prefers-reduced-motion`
- Examination Overview with subject, sender, severity counts, and optional backend score/classification when supplied
- Header-reported chronological **Delivery Path Timeline** (`parsed.received` reversed, labeled unverified)
- `SPF`, `DKIM`, and `DMARC` status badges (`pass`, `fail`, `neutral`, `none`, `unavailable`)
- Severity-sorted, filterable findings with expandable raw evidence
- Non-clickable extracted URLs with static warnings and a `Copy` button
- Collapsible escaped-text parsed headers and plain-text body sections (no raw HTML injection or browser storage)

## Validation

```powershell
npm run lint
npm run build
```

## Project documentation

- [Project progress](../progress.md)
- [Frontend module documentation](../docs/frontend.md)
- [Implementation documentation index](../docs/README.md)
- [Root setup guide](../README.md)
