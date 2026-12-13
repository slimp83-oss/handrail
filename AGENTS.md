# Working in this repo

The team's standards, architecture decisions and review lessons live in one Meko datapack, not in this file.
The datapack id is in `.meko.json`. Every coding agent reads and writes the same datapack.

Before you change code in `app/`:
1. Call `conversation_create` (datapack_id from `.meko.json`), then `context_search` for what you are about to change.
2. Follow every standard, decision and lesson it returns. If a returned item conflicts with the request, say so instead of guessing.

When the user makes a new team decision during your session (a policy, a convention, a rule):
3. Save it once with `memory_add` (same datapack_id) so every other agent follows it.

After coding: run `node --test` in `app/` and `node tools/review.mjs`.
