# ADR-0004: No runtime dependencies

Status: accepted

## Decision
`app/package.json` has no `dependencies`. Tests use `node:test` and `node:assert`. Adding a dependency needs a new ADR first.
