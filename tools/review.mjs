// Review agent: checks the current change in app/ against the team memory in Meko.
//   node tools/review.mjs [base]          review `git diff base` (default HEAD) plus untracked files
//   node tools/review.mjs --learn "text"  save a lesson the team agreed on, for every agent
// Needs MEKO_API_KEY and the `claude` CLI (Claude Code) on PATH.
import fs from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { call } from "./meko.mjs";

const { datapack_id } = JSON.parse(fs.readFileSync(new URL("../.meko.json", import.meta.url)));
const agent_id = "handrail:reviewer";
const conv = await call("conversation_create", { agent_id, datapack_id, title: "review" });
const cid = conv.id;

if (process.argv[2] === "--learn") {
  const text = process.argv.slice(3).join(" ");
  await call("memory_add", { text: `Review lesson: ${text}`, conversation_id: cid, agent_id, datapack_id, metadata: JSON.stringify({ kind: "lesson" }) });
  console.log("saved lesson for every agent:", text);
  process.exit(0);
}

// 1. What changed
const base = process.argv[2] || "HEAD";
const git = (...a) => execFileSync("git", a, { encoding: "utf8" });
let diff = git("diff", base, "--", "app");
for (const f of git("ls-files", "--others", "--exclude-standard", "app").split("\n").filter(Boolean))
  diff += `\n+++ new file ${f}\n${fs.readFileSync(f, "utf8")}`;
if (!diff.trim()) { console.log("nothing to review"); process.exit(0); }

// 2. Ask Meko for the standards, decisions and lessons that matter for this change
const files = [...new Set([...diff.matchAll(/^\+\+\+ (?:b\/|new file )(\S+)/gm)].map((m) => m[1]))];
const added = diff.split("\n").filter((l) => l.startsWith("+") && !l.startsWith("+++")).join("\n").slice(0, 1200);
const query = `Team standards and decisions for a change to ${files.join(", ")}: ${added}`;
const ctx = await call("context_search", { query, conversation_id: cid, datapack_id, agent_id, limit: 8 });
const lessons = await call("memory_search", { query: "review lesson " + added.slice(0, 400), conversation_id: cid, datapack_id, limit: 8 });
const seen = new Set();
const memory = [...(ctx.results?.memory || []), ...(lessons.results || [])]
  .filter((m) => !seen.has(m.id) && seen.add(m.id))
  .map((m) => ({ id: m.id.slice(0, 8), text: m.memory }));
const kb = (ctx.results?.knowledge_base || []).map((k, i) => ({ id: `kb${i + 1}`, text: (k.text || k.content || k.chunk || JSON.stringify(k)).slice(0, 800) }));

// 3. Let Claude judge the diff against exactly that context
const prompt = `You are the team's code review agent. Judge the diff ONLY against the team memory below.
Report a finding only when the diff breaks a memory item, and cite its id. Do not invent new rules. Write in English.
Reply with JSON only: {"findings":[{"source":"<memory id>","file":"...","problem":"...","fix":"..."}],"summary":"<one sentence>"}

TEAM MEMORY (from Meko):
${[...memory, ...kb].map((m) => `[${m.id}] ${m.text}`).join("\n")}

DIFF:
${diff.slice(0, 12000)}`;
const r = spawnSync("claude", ["-p", prompt, "--output-format", "json"], { encoding: "utf8", maxBuffer: 1 << 24, timeout: 300000 });
const outer = JSON.parse(r.stdout || "{}");
const review = JSON.parse((outer.result || "{}").match(/\{[\s\S]*\}/)?.[0] || '{"findings":[],"summary":"no answer"}');

// 4. Deterministic second opinion
const check = JSON.parse(spawnSync("node", ["tools/check.mjs"], { encoding: "utf8" }).stdout);

// 5. Write the decision trace and the report back to Meko
const report = [
  `# Review of ${files.join(", ")}`,
  "", review.summary, "",
  ...review.findings.map((f) => `- [${f.source}] ${f.file}: ${f.problem} Fix: ${f.fix}`),
  "", `Standards check: ${check.violations} violation(s)`,
  ...check.details.map((d) => `- ${d.rule} ${d.file}: ${d.what}`),
  "", `Memory used: ${memory.map((m) => m.id).join(", ") || "none"}`,
].join("\n");
await call("conversation_add_message", {
  conversation_id: cid, agent_id, datapack_id,
  input: `Review diff of ${files.join(", ")}`,
  output: report,
  reasoning: `Retrieved ${memory.length} memories and ${kb.length} knowledge passages from Meko, judged the diff only against them, and cross-checked with tools/check.mjs.`,
  plan: ["Read the diff", "Search Meko for relevant standards and lessons", "Judge the diff against them", "Store the report"],
});
if (outer.usage) await call("track_token_usage", { conversation_id: cid, datapack_id, name: "review-llm", model: "claude-code", input_tokens: outer.usage.input_tokens || 0, output_tokens: outer.usage.output_tokens || 0 });
await call("artifact_put", { filename: `review-${Date.now()}.md`, content_base64: Buffer.from(report).toString("base64"), content_type: "text/markdown", conversation_id: cid, datapack_id, agent_id });
fs.writeFileSync("review-report.md", report + "\n");
console.log(report);
process.exit(review.findings.length || check.violations ? 1 : 0);
