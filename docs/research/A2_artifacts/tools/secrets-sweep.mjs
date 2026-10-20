#!/usr/bin/env node
// secrets-sweep.mjs — check that no credential value has reached a file that is tracked or could be
// committed. Prints only file paths and variable/pattern NAMES, never values (A2 protocol §9.3).
//
// Usage (repo root):
//   node --env-file=.env docs/research/A2_artifacts/tools/secrets-sweep.mjs            # default scope
//   node --env-file=.env docs/research/A2_artifacts/tools/secrets-sweep.mjs PATH ...   # explicit scope
// Default scope: `git ls-files --cached --others --exclude-standard` (tracked files plus untracked
// files that are not gitignored), i.e. everything a commit could pick up, including docs/ and spikes/.
// Options:
//   --names A,B   check these environment variable names instead of the names in .env.example
// Limits: raw values only (a base64- or URL-encoded copy of a secret is not detected); the
// patterns are heuristics. Redact captures before they leave out/ rather than relying on this sweep.
// Exit 1 on any hit, 0 when clean. Values shorter than 8 characters are not searched (collision-prone);
// key-shaped patterns are searched regardless of the environment. Without --env-file only the
// patterns run, and the summary line says so.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const args = process.argv.slice(2);
let names = null; const paths = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--names") names = args[++i].split(",").filter(Boolean);
  else paths.push(args[i]);
}
if (!names) {
  names = existsSync(".env.example")
    ? readFileSync(".env.example", "utf8").split("\n").map((l) => l.match(/^([A-Z][A-Z0-9_]*)=/)?.[1]).filter(Boolean)
    : [];
}
const values = names.map((n) => [n, process.env[n]]).filter(([, v]) => v && v.length >= 8);
const patterns = [
  ["anthropic-key", /sk-ant-[A-Za-z0-9_-]{20,}/],
  ["openai-key", /sk-(?:proj|svcacct|admin)-[A-Za-z0-9_-]{20,}/],
  ["openrouter-key", /sk-or-v1-[a-f0-9]{32,}/],
  ["e2b-key", /e2b_[A-Za-z0-9]{24,}/],
  ["github-token", /gh[pousr]_[A-Za-z0-9]{30,}/],
  ["aws-access-key", /AKIA[0-9A-Z]{16}/],
  ["private-key-block", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["bearer-header", /[Aa]uthorization:\s*Bearer\s+[A-Za-z0-9._~+\/-]{20,}/],
];

const SKIP_DIRS = new Set([".git", "node_modules", ".venv", "out"]);
const files = new Set();
const walk = (p) => {
  if (!existsSync(p)) return;
  const s = statSync(p);
  if (s.isDirectory()) { for (const e of readdirSync(p)) if (!SKIP_DIRS.has(e)) walk(join(p, e)); }
  else if (s.isFile() && s.size <= 5 * 1024 * 1024) files.add(p);
};
if (paths.length) for (const p of paths) walk(p);
else {
  const list = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  for (const f of list.split("\n")) if (f) walk(f);
}
for (const f of [...files]) if (/(^|\/)\.env(\.[^/]*)?$/.test(f) && !f.endsWith(".env.example")) files.delete(f); // the secret store itself

let hits = 0;
for (const f of files) {
  let t; try { t = readFileSync(f, "utf8"); } catch { continue; }
  if (t.includes("\u0000")) continue; // binary
  for (const [n, v] of values) if (t.includes(v)) { console.log(`HIT\t${f}\tvalue-of:${n}`); hits++; }
  for (const [n, re] of patterns) if (re.test(t)) { console.log(`HIT\t${f}\tpattern:${n}`); hits++; }
}
console.error(`secrets-sweep: ${files.size} file(s), ${values.length} env value(s) checked${values.length ? "" : " (no --env-file: patterns only)"}, ${hits} hit(s)`);
process.exit(hits ? 1 : 0);
