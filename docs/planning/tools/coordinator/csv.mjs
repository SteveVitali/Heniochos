// Shared helpers for the coordinator scripts (read-only except merge.mjs --apply).
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
export const reg = (f) => join(REPO, "docs/planning/registers", f);
export const REGISTERS = ["sources.csv", "findings.csv", "observation-obligations.csv", "resource-log.csv"];
export const KEY = { "sources.csv": "source_id", "findings.csv": "finding_id", "observation-obligations.csv": "obligation_id", "resource-log.csv": "unit_id" };

export function parseCSV(text) {
  const rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n") { row.push(f); rows.push(row); row = []; f = ""; }
    else if (c !== "\r") f += c;
  }
  if (f.length || row.length) { row.push(f); rows.push(row); }
  return rows.filter((r) => !(r.length === 1 && r[0] === ""));
}
export function load(path) {
  const r = parseCSV(readFileSync(path, "utf8")); const h = r[0];
  return { h, rows: r.slice(1).map((x) => Object.fromEntries(h.map((k, i) => [k, x[i] ?? ""]))) };
}
export function lastById(rows, key) { const m = new Map(); for (const r of rows) m.set(r[key], r); return m; }
export const mentions = (id) => new RegExp(`(^|[^A-Za-z0-9])${id}([^A-Za-z0-9]|$)`);
export function doneUnits() {
  const s = new Set();
  for (const l of readFileSync(join(REPO, "docs/research-ledger.md"), "utf8").split("\n")) { const m = l.match(/^\| (\w+) \| .* \| done \|/); if (m) s.add(m[1]); }
  return s;
}
export const csvBlocks = (note) => [...readFileSync(note, "utf8").matchAll(/```csv\n([\s\S]*?)```/g)].map((m) => m[1]);
export const header = (f) => readFileSync(reg(f), "utf8").split("\n")[0].trim();
