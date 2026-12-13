# Clinic Booking: team coding standards

These standards apply to every change in `app/`, whichever coding agent or person writes it.
The source of truth is the Meko datapack. This file is the human-readable copy that was uploaded to it.

1. Dates are stored and passed as `YYYY-MM-DD` strings. Only `src/dates.mjs` may create `Date` objects. See ADR-0001.
2. Money is an integer number of won. No floating-point amounts, no `parseFloat`, no `toFixed`. See ADR-0002.
3. Functions that can fail return `{ ok: true, value }` or `{ ok: false, error }`. Do not `throw`. See ADR-0003.
4. No runtime dependencies. Use the Node.js standard library. See ADR-0004.
5. Every module in `src/` has a matching test file in `test/` using `node:test`.
6. Exported functions are named with a verb first: `createBooking`, `cancelBooking`, `quoteFee`.
