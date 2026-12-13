// Put the team standards into one Meko datapack: documents into the knowledge base,
// short decision statements into shared memory. Writes the datapack id to .meko.json.
import fs from "node:fs";
import crypto from "node:crypto";
import { call } from "./meko.mjs";

const CFG = new URL("../.meko.json", import.meta.url);
const cfg = fs.existsSync(CFG) ? JSON.parse(fs.readFileSync(CFG)) : {};
const conv = await call("conversation_create", { agent_id: "handrail:seed", title: "seed team standards", datapack_id: cfg.datapack_id });
const cid = conv.id;

if (!cfg.datapack_id) {
  const dp = await call("datapack_create", {
    name: `handrail-demo-${crypto.randomBytes(3).toString("hex")}`,
    conversation_id: cid,
    description: "Team coding standards, architecture decisions and learned review lessons for the clinic-booking example app. Shared by every coding agent and the review agent.",
  });
  cfg.datapack_id = dp.datapack_id;
  fs.writeFileSync(CFG, JSON.stringify(cfg, null, 2) + "\n");
}
const datapack_id = cfg.datapack_id;

const docs = ["standards/STYLE.md", ...fs.readdirSync("standards/adr").map((f) => `standards/adr/${f}`)];
for (const path of docs) {
  const buf = fs.readFileSync(path);
  const up = await call("knowledgebase_upload_document", {
    filename: path.split("/").pop(), size: buf.length,
    content_hash: crypto.createHash("sha256").update(buf).digest("hex"),
    conversation_id: cid, content_head_base64: buf.subarray(0, 3072).toString("base64"), datapack_id,
  });
  if (up.url) {
    const form = new FormData();
    for (const [k, v] of Object.entries(up.fields)) form.append(k, v);
    form.append("file", new Blob([buf], { type: "text/markdown" }), path.split("/").pop());
    const r = await fetch(up.url, { method: "POST", body: form });
    console.log(`kb  ${path} -> ${r.status}`);
  } else console.log(`kb  ${path} -> ${up.status ?? "already uploaded"}`);
}

const decisions = [
  "ADR-0001: Dates are stored and passed as YYYY-MM-DD strings. Only src/dates.mjs may construct Date objects.",
  "ADR-0002: Money is an integer number of won. Apply percentages with integer math and round down to 10 won with roundDownTo10 from src/money.mjs. No parseFloat, toFixed or decimal literals.",
  "ADR-0003: Functions that can fail return { ok: true, value } or { ok: false, error: '<lower_snake_case_code>' }. Never throw in src/.",
  "ADR-0004: app/package.json has no runtime dependencies. Use node:test and node:assert.",
  "Standard: every module in app/src has a matching node:test file in app/test. Exported functions start with a verb.",
];
for (const text of decisions) {
  await call("memory_add", { text, conversation_id: cid, agent_id: "handrail:team", datapack_id, metadata: JSON.stringify({ kind: "standard" }) });
  console.log(`mem ${text.slice(0, 60)}...`);
}
console.log(`datapack ${datapack_id}`);
