// Summarise measure/results.jsonl into a table. Runs cut off by a usage limit are excluded.
import fs from "node:fs";
const rows = fs.readFileSync(new URL("results.jsonl", import.meta.url), "utf8").trim().split("\n").map(JSON.parse).filter((r) => !r.invalid);
const conds = ["none", "rules", "meko"], label = { none: "Code only", rules: "Rules files in repo", meko: "Meko datapack" };
const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : "-");
const lines = ["| Condition | Runs | Policy checks passed | Fully correct runs | Standard violations | Median seconds |", "|---|---|---|---|---|---|"];
for (const c of conds) {
  const rs = rows.filter((r) => r.cond === c);
  // A run that refused or crashed scores 0 of the task's 3 checks.
  const pass = rs.reduce((s, r) => s + r.hidden.pass, 0), total = rs.length * 3;
  const full = rs.filter((r) => r.hidden.pass === 3).length;
  const secs = rs.map((r) => r.secs).sort((a, b) => a - b)[Math.floor(rs.length / 2)];
  lines.push(`| ${label[c]} | ${rs.length} | ${pass}/${total} (${pct(pass, total)}) | ${full}/${rs.length} | ${rs.reduce((s, r) => s + Math.max(r.violations, 0), 0)} | ${secs ?? "-"} |`);
}
lines.push("", "| Condition | Agent | Task | Run | Policy checks | Note |", "|---|---|---|---|---|---|");
for (const r of rows.sort((a, b) => (a.cond + a.agent + a.task + a.n).localeCompare(b.cond + b.agent + b.task + b.n)))
  lines.push(`| ${label[r.cond]} | ${r.agent} | ${r.task} | ${r.n} | ${r.hidden.total === 1 ? 0 : r.hidden.pass}/3 | ${r.refused ? "refused: policy not found" : r.hidden.cases.filter((c) => !c[1]).map((c) => c[0]).join("; ")} |`);
console.log(lines.join("\n"));
