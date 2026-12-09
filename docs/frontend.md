# Frontend

**Implementation:** [frontend/app/page.tsx](../frontend/app/page.tsx)

**Components:** [EmailInput.tsx](../frontend/components/EmailInput.tsx),
[ThreatScore.tsx](../frontend/components/ThreatScore.tsx),
[DeliveryTimeline.tsx](../frontend/components/DeliveryTimeline.tsx),
[FindingsList.tsx](../frontend/components/FindingsList.tsx)

**API Client:** [frontend/lib/api.ts](../frontend/lib/api.ts)

**Phase:** 7 complete

**Status:** Forensic Examination Desk Next.js/TypeScript interface integrated with `POST /analyze`.

## Implemented behavior

- **Forensic Examination Desk UI:** Light and dark theme support (system preference + `Dark Desk` / `Light Desk` toggle), `prefers-reduced-motion` support, and monospace presentation for headers, URLs, and body text.
- **Input controls (`EmailInput.tsx`):** Monospace raw-email textarea, live character counter against the `200,000` limit, `Analyze Email`, `Clear`, `Ctrl/Cmd+Enter` submit shortcut, and two sample loaders (`Load Ordinary Sample`, `Load Suspicious Sample`) using `example.com`-style domains and RFC 5737 documentation IPs.
- **Typed API client (`lib/api.ts`):** Uses `NEXT_PUBLIC_API_URL` (default `http://127.0.0.1:8000`) with `AbortController` timeout handling, `413` / `422` (string or array `detail`) / `500` / offline error handling, and preserves pasted text in memory on error for retry. Types `score`, `classification`, `summary`, `reasons`, `score_breakdown`, and `content_analysis` as optional so the UI renders them only when supplied by the backend and otherwise displays severity counts.
- **Overview (`ThreatScore.tsx`):** Shows subject, sender, High/Medium/Low severity counts, optional backend score/classification when supplied, explicit notice that *no findings does not mean the email is safe*, and `Analyze Another Email` reset.
- **Signature element (`DeliveryTimeline.tsx`):** Reconstructs chronological hops (Sender &rarr; Recipient) by reversing `parsed.received`, explicitly labeled `Header-Reported · Unverified`.
- **Findings, Auth, URLs & Raw Evidence (`FindingsList.tsx`):**
  - `SPF`, `DKIM`, `DMARC` badges for `pass`, `fail`, `neutral`, `none`, and `unavailable` (`unavailable` styled neutrally, never as a failure).
  - Findings sorted by severity (`high` &rarr; `medium` &rarr; `low`), filterable by severity, with expandable raw evidence.
  - Extracted URLs rendered as non-clickable monospace text with suspicious status, reason, evidence, and a `Copy` button.
  - Collapsible `Parsed Email Headers` and `Plain-Text Body` sections rendered strictly as escaped text (never `dangerouslySetInnerHTML` or rendered `html_body`).

All submitted email content is kept only in React memory and is never written to `localStorage`, `sessionStorage`, cookies, or URLs.
