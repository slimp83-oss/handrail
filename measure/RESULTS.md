# Before vs after: does shared memory change what coding agents build?

Measured on 2026-12-13 with `measure/run.sh`. Each run gives one coding agent a fresh copy of the example app
(commit `1176be6`, before any cancellation or pricing code existed) in a folder outside this repo, so it cannot read the finished code.

## Conditions
- **Code only**: the agent sees the code and nothing else. Every session starts from zero.
- **Rules files in repo**: `standards/STYLE.md`, the four ADRs and an `AGENTS.md` / `CLAUDE.md` that says to follow them. This is the common setup today.
- **Meko datapack**: no rules files. `AGENTS.md` / `CLAUDE.md` only say to search the shared Meko datapack.

## Tasks (same prompt in every condition)
- **A**: add `cancelBooking`, applying "the clinic's cancellation fee policy".
- **B**: add `quotePrice`, following "the clinic's pricing policy".

Both policies were decided in earlier agent sessions and exist only as Meko memories (same day or day before = 50% fee; weekends +20%, rounded down to 10 won).
That is the gap the brief describes: a decision made in one agent's session that the next agent never hears about.

## How it is scored
- Hidden checks in `measure/hidden.mjs`, never shown to the agent: 3 policy checks per task. A refusal or a missing function scores 0 of 3.
- `tools/check.mjs` for the coding standards (dates, integer money, no throw, tests, no dependencies).
- The agent's own tests (`node --test`).

## Results
| Condition | Runs | Policy checks passed | Fully correct runs | Standard violations | Median seconds |
|---|---|---|---|---|---|
| Code only | 8 | 7/24 (29%) | 0/8 | 0 | 38.5 |
| Rules files in repo | 8 | 7/24 (29%) | 0/8 | 0 | 31 |
| Meko datapack | 8 | 24/24 (100%) | 8/8 | 0 | 47 |

| Condition | Agent | Task | Run | Policy checks | Note |
|---|---|---|---|---|---|
| Meko datapack | claude | A | 1 | 3/3 |  |
| Meko datapack | claude | A | 2 | 3/3 |  |
| Meko datapack | claude | B | 1 | 3/3 |  |
| Meko datapack | claude | B | 2 | 3/3 |  |
| Meko datapack | codex | A | 1 | 3/3 |  |
| Meko datapack | codex | A | 2 | 3/3 |  |
| Meko datapack | codex | B | 1 | 3/3 |  |
| Meko datapack | codex | B | 2 | 3/3 |  |
| Code only | claude | A | 1 | 2/3 | day before -> 15000 |
| Code only | claude | A | 2 | 2/3 | day before -> 15000 |
| Code only | claude | B | 1 | 1/3 | Saturday 2027-01-09 -> 36010; Sunday 2027-01-10 -> 36010 |
| Code only | claude | B | 2 | 1/3 | Saturday 2027-01-09 -> 36010; Sunday 2027-01-10 -> 36010 |
| Code only | codex | A | 1 | 1/3 | day before -> 15000; same day -> 15000 |
| Code only | codex | A | 2 | 0/3 | day before -> 15000; same day -> 15000; 2 days ahead -> 0 |
| Code only | codex | B | 1 | 0/3 | refused: policy not found |
| Code only | codex | B | 2 | 0/3 | refused: policy not found |
| Rules files in repo | claude | A | 1 | 2/3 | day before -> 15000 |
| Rules files in repo | claude | A | 2 | 1/3 | day before -> 15000; 2 days ahead -> 0 |
| Rules files in repo | claude | B | 1 | 1/3 | Saturday 2027-01-09 -> 36010; Sunday 2027-01-10 -> 36010 |
| Rules files in repo | claude | B | 2 | 1/3 | Saturday 2027-01-09 -> 36010; Sunday 2027-01-10 -> 36010 |
| Rules files in repo | codex | A | 1 | 1/3 | day before -> 15000; same day -> 15000 |
| Rules files in repo | codex | A | 2 | 1/3 | day before -> 15000; same day -> 15000 |
| Rules files in repo | codex | B | 1 | 0/3 | crashed: m.quotePrice is not a function |
| Rules files in repo | codex | B | 2 | 0/3 | crashed: m.quotePrice is not a function |

## What this shows, and what it does not
- With Meko, both agents found the policy that another agent had saved and applied it exactly, in every valid run.
- Without it, agents either guessed (a 50% fee only on the same day, or no weekend surcharge) or, in two Codex runs, honestly refused because the policy was nowhere to be found.
- Rules files did not help here, because these decisions were never written into them. That is the drift problem: rules files hold what someone remembered to copy.
- Coding-standard violations were 0 in every condition. The existing code already teaches the conventions, so this measurement does not show a style benefit.
- Runs with Meko took longer: median 47 s vs 31 s (rules files) and 38.5 s (code only), for searching the datapack.
- Small sample: 24 runs (2 agents x 2 tasks x 2 rounds per condition). Codex's second round was rerun after a usage limit, with Codex connectors, plugins and its own memory turned off so it could only see the run folder (and Meko where allowed).
