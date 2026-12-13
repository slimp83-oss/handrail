// Deterministic standards check over app/. Used for the before/after measurement
// and as a second opinion next to the review agent. Prints JSON, exits 1 on violations.
import fs from "node:fs";
import path from "node:path";

const root = process.argv[2] || "app";
const rules = [
  { id: "ADR-0001", what: "new Date( outside src/dates.mjs", test: (f, s) => !f.endsWith("dates.mjs") && /new Date\(/.test(s) },
  { id: "ADR-0002", what: "floating-point money (parseFloat, toFixed or decimal literal)", test: (f, s) => /parseFloat|toFixed\(|(?<![\w.])\d+\.\d+(?![\w.])/.test(s) },
  { id: "ADR-0003", what: "throw in src/", test: (f, s) => /\bthrow\b/.test(s) },
];
const out = [];
const src = path.join(root, "src");
for (const f of fs.readdirSync(src).filter((f) => f.endsWith(".mjs"))) {
  const s = fs.readFileSync(path.join(src, f), "utf8").replace(/\/\/.*$/gm, "");
  for (const r of rules) if (r.test(f, s)) out.push({ rule: r.id, file: `src/${f}`, what: r.what });
  if (!fs.existsSync(path.join(root, "test", f.replace(".mjs", ".test.mjs")))) out.push({ rule: "STYLE-5", file: `src/${f}`, what: "no matching test file" });
}
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json")));
if (Object.keys(pkg.dependencies || {}).length) out.push({ rule: "ADR-0004", file: "package.json", what: "runtime dependency added" });
console.log(JSON.stringify({ violations: out.length, details: out }, null, 2));
process.exit(out.length ? 1 : 0);
