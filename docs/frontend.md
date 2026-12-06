# Frontend

**Implementation:** [frontend/app/page.tsx](../frontend/app/page.tsx)

**Phase:** 0 shell complete; Phase 7 integration pending

**Status:** Independently buildable Next.js/TypeScript shell.

## Current behavior

- Next.js application title and email input shell
- Raw-email textarea
- Analyze Email button shell
- Tailwind CSS styling
- Desktop and responsive base layout

The Analyze Email button is not connected to `/analyze` yet.

## Pending Phase 7 behavior

- typed API client
- empty-input validation
- loading state
- backend/network error state
- threat score and classification
- findings and evidence
- authentication summary
- extracted URL display
- clear/reset behavior

All submitted email content must continue to be rendered as text and must never
be injected as raw HTML.
