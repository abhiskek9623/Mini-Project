# Header Analyzer

**Implementation:** [backend/app/header_analyzer.py](../backend/app/header_analyzer.py)

**Phase:** 2

**Status:** Implemented and covered by unit and API tests.

## Responsibility

The header analyzer inspects sender and authentication data supplied by the raw
email. It performs no DNS lookup or independent verification.

## Findings

### From and Reply-To mismatch

When both headers contain addresses, differing address sets produce a medium
severity finding. A mismatch is evidence for review, not proof of spoofing.

### Return-Path difference

A differing From/Return-Path domain produces a low-severity caution. The reason
states that the difference can be legitimate for mailing services.

### Authentication-Results

The analyzer reads only the pasted `Authentication-Results` header and normalizes:

- `pass`
- `fail`
- `neutral`
- `none`
- `unavailable`

Missing authentication evidence is `unavailable` and is never converted into a
failure finding. When `Authentication-Results` explicitly reports `fail` for SPF,
DKIM, or DMARC, a high-severity finding is emitted citing the pasted header.

## Output

The module returns:

- normalized SPF, DKIM, and DMARC status values
- structured findings containing category, severity, reason, and evidence

## Verification

Tests cover matching senders, mismatches, missing authentication, authentication
failures, and cautious Return-Path differences.
