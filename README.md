# Handrail

**One memory for every coding agent on the team.**

Claude Code and Codex work on the same repo, but each session starts from zero.
A decision made with one agent on Monday ("late cancellations cost 50%") never reaches the other agent on Tuesday.
Rules files (`CLAUDE.md`, `AGENTS.md`) only hold what someone remembered to copy into them, and they drift apart.

Handrail puts the team's standards, decisions and review lessons in one Meko datapack.
Every agent reads it before coding and writes new decisions back to it. A review agent checks each change against the same memory.

## Does it work? Before vs after

24 measured runs: 2 agents (Claude Code, Codex) x 2 tasks x 2 rounds, for each of three conditions.
Each run starts from a fresh copy of the app in a folder outside this repo. Hidden checks the agents never see score whether they applied the clinic's policy.

| Condition | Policy checks passed | Fully correct runs | Standard violations |
|---|---|---|---|
| Code only | 7/24 (29%) | 0/8 | 0 |
| Rules files in repo | 7/24 (29%) | 0/8 | 0 |
| **Meko datapack (Handrail)** | **24/24 (100%)** | **8/8** | 0 |

Without shared memory, agents guessed the policy or refused because they could not find it.
With Handrail, both agents found the decision another agent had saved and applied it exactly.
Method, limits and every run: [`measure/RESULTS.md`](measure/RESULTS.md).

## How it works

```
 Claude Code ──┐                         ┌── review agent (tools/review.mjs)
               ├──  one Meko datapack  ──┤
 Codex ────────┘   standards, ADRs,      └── checker (tools/check.mjs)
                   decisions, lessons
```

1. **Seed** (`tools/seed.mjs`): uploads `standards/` (style guide and four ADRs) as knowledge documents and saves each rule as a team memory.
2. **Read before coding**: `AGENTS.md` and `CLAUDE.md` hold no rules. They only tell the agent to call `conversation_create`, then `context_search` the datapack, and follow what comes back.
3. **Write decisions back**: when the person decides something new in a session, the agent saves it with `memory_add`. The next agent, of either brand, finds it.
4. **Review** (`tools/review.mjs`): collects the diff, pulls the matching standards, decisions and lessons from Meko, and asks a reviewer model to judge the change against that memory only, citing memory ids. It also runs a mechanical checker and records its reasoning, token usage and report back to Meko. `--learn "text"` saves a review lesson that every agent will see from then on.

### Meko tools used

`conversation_create`, `context_search`, `memory_add`, `memory_search`, `knowledgebase_upload_document`, `datapack_create`, `conversation_add_message`, `artifact_put`, `track_token_usage`.

## The example app

`app/` is a small clinic booking module with no dependencies (Node.js 20+): create, cancel, refund quote.
`cancelBooking` was written by Claude Code, which saved the cancellation policy to Meko.
`quoteRefund` was written by Codex, which was not told the policy and found it in Meko. See the git log.

## Run it

You need Node.js 20+, a Meko API key, and the Claude Code and Codex CLIs.

```bash
export MEKO_API_KEY=...            # never commit it
node tools/seed.mjs                # creates a datapack and writes .meko.json (git-ignored)
cd app && node --test && cd ..
node tools/check.mjs               # mechanical standards check
node tools/review.mjs              # review the current change against team memory
```

Connect the agents to the same datapack:

- **Claude Code**: `.mcp.json` in this repo (reads `MEKO_API_KEY` from the environment).
  `claude -p "your task" --strict-mcp-config --mcp-config .mcp.json`
- **Codex**: add to its `config.toml`
  ```toml
  [mcp_servers.meko]
  url = "https://mcp.mekodata.ai/mcp"
  bearer_token_env_var = "MEKO_API_KEY"
  ```

Reproduce the measurement: `measure/run.sh <none|rules|meko> <claude|codex> <A|B> <n>`, then `node measure/summary.mjs`.

## Limits

- Small sample (24 runs). Coding-standard violations were 0 in every condition, because the existing code already shows the conventions, so this measurement shows no style benefit.
- Runs with Meko take a few seconds longer (searching the datapack).
- The review agent uses Claude Code as its model; any model that returns JSON would do.
