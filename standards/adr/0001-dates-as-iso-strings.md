# ADR-0001: Dates are YYYY-MM-DD strings

Status: accepted

## Context
Bookings were created with `new Date()` in several places. Time zones shifted appointments by one day for users outside Korea.

## Decision
Dates are stored, compared and passed as `YYYY-MM-DD` strings. Date arithmetic lives in `src/dates.mjs` only, which is the single place allowed to construct `Date` objects (always in UTC).

## Consequences
String comparison sorts dates correctly. Any `new Date(` outside `src/dates.mjs` is a review failure.
