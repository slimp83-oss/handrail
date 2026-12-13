# ADR-0002: Money is an integer number of won

Status: accepted

## Context
A fee of 12,345 won times 0.1 produced 1234.5000000000002 and an off-by-one refund.

## Decision
All amounts are integers in won. Percentages are applied with integer math and rounded down to the nearest 10 won using `roundDownTo10` from `src/money.mjs`.

## Consequences
No decimal literals, `parseFloat` or `toFixed` in `src/` for amounts.
