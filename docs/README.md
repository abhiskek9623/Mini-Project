# Implementation Documentation

This directory documents the implemented modules of the Email Forensics
prototype. [../progress.md](../progress.md) summarizes overall phase status.

## Documentation index

- [Architecture and API](api.md)
- [Email parser](email-parser.md)
- [Header analyzer](header-analyzer.md)
- [URL analyzer](url-analyzer.md)
- [ML dataset and training](ml-training.md)
- [Hybrid NLP analyzer](nlp-analyzer.md)
- [Threat scoring and orchestration](threat-scoring.md)
- [Frontend](frontend.md)
- [Testing and verification](testing.md)

## Documentation rules

- Human setup instructions live in [../README.md](../README.md).
- Agent and engineering constraints live in [../AGENTS.md](../AGENTS.md).
- Sequential requirements live in
  [../IMPLEMENTATION_PLAN.md](../IMPLEMENTATION_PLAN.md).
- Module behavior and current implementation status live in the module files
  listed above.

When behavior or an API contract changes, update the affected module document,
the API document, tests, and [../progress.md](../progress.md) together.
