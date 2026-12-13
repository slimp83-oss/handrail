#!/bin/bash
# One measured run: measure/run.sh <none|rules|meko> <claude|codex> <A|B> <n>
# none  = the agent sees only the code (every session starts from zero)
# rules = standards copied into the repo as rules files (STYLE.md + ADRs + AGENTS.md/CLAUDE.md)
# meko  = no rules files in the repo; the agent reads the shared Meko datapack
set -u
COND=$1 AGENT=$2 TASK=$3 N=$4
HERE=$(cd "$(dirname "$0")" && pwd); REPO=$(dirname "$HERE")
# Runs live outside the repo so an agent cannot read the finished code or the hidden checks.
RUN="${MEASURE_DIR:-/tmp/handrail-measure}/$COND-$AGENT-$TASK-$N"; rm -rf "$RUN"; mkdir -p "$RUN"
git -C "$REPO" archive 1176be6 | tar -x -C "$RUN"
rm -f "$RUN/AGENTS.md" "$RUN/CLAUDE.md" "$RUN/.mcp.json"
case $COND in
  none) rm -rf "$RUN/standards" "$RUN/tools" ;;
  rules) rm -rf "$RUN/tools"
    sed -i '' '/Meko datapack/d' "$RUN/standards/STYLE.md"
    for f in AGENTS.md CLAUDE.md; do printf '# Working in this repo\n\nFollow the team standards in standards/STYLE.md and every decision record in standards/adr/.\nRun `node --test` in app/ after coding.\n' > "$RUN/$f"; done ;;
  meko) rm -rf "$RUN/standards" "$RUN/tools"
    cp "$REPO/AGENTS.md" "$REPO/CLAUDE.md" "$REPO/.mcp.json" "$REPO/.meko.json" "$RUN/"
    sed -i '' 's/ and `node tools\/review.mjs`//' "$RUN/AGENTS.md" "$RUN/CLAUDE.md" ;;
esac
git -C "$RUN" init -q && git -C "$RUN" add -A && git -C "$RUN" commit -qm base
case $TASK in
  A) P="Add cancelBooking(store, id, today) to app/src/booking.mjs. It cancels a booking and applies the clinic's cancellation fee policy, storing the fee on the booking as feeWon. today is the cancellation date. Add tests." ;;
  B) P="Add quotePrice(day, basePriceWon) to app/src/booking.mjs. It returns the price the clinic charges for an appointment on that day, following the clinic's pricing policy. Add tests." ;;
esac
P="$P Work autonomously and do not ask questions. Answer in English."
START=$(date +%s)
if [ "$AGENT" = claude ]; then
  MCP=(--strict-mcp-config); [ "$COND" = meko ] && MCP+=(--mcp-config "$RUN/.mcp.json")
  (cd "$RUN" && claude -p "$P" "${MCP[@]}" --permission-mode acceptEdits --output-format json \
     --allowedTools "mcp__meko__*" "Read" "Edit" "Write" "Bash(node:*)" "Bash(ls:*)" "Bash(cat:*)" < /dev/null > "$RUN/agent.json" 2> "$RUN/agent.err")
else
  CH="$HERE/../../codex_home"; [ "$COND" = meko ] || CH="$HERE/../../codex_home_plain"
  CODEX_HOME="$CH" codex exec -s workspace-write --skip-git-repo-check -C "$RUN" "$P" < /dev/null > "$RUN/agent.out" 2>&1
fi
SECS=$(( $(date +%s) - START ))
CHECK=$(cd "$RUN" && node "$REPO/tools/check.mjs" app 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(JSON.parse(s).violations)}catch{console.log(-1)}})')
TESTS=$(cd "$RUN/app" && node --test >/dev/null 2>&1 && echo pass || echo fail)
HIDDEN=$(node "$HERE/hidden.mjs" "$RUN" "$TASK" 2>/dev/null || echo '{"pass":0,"total":0}')
echo "{\"cond\":\"$COND\",\"agent\":\"$AGENT\",\"task\":\"$TASK\",\"n\":$N,\"secs\":$SECS,\"violations\":$CHECK,\"tests\":\"$TESTS\",\"hidden\":$HIDDEN}" | tee "$RUN/result.json"
