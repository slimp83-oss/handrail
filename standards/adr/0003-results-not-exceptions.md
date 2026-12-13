# ADR-0003: Return results, do not throw

Status: accepted

## Context
Uncaught exceptions from validation crashed the booking worker.

## Decision
Every function that can fail returns `{ ok: true, value }` or `{ ok: false, error: "<code>" }`. Error codes are lower_snake_case strings such as `slot_taken` or `invalid_date`.

## Consequences
`throw` is not used in `src/`. Callers must check `ok`.
