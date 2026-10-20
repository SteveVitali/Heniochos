#!/usr/bin/env node
// budget-status.mjs — Q-17 spend against allocation, read from the registers (read-only; A2 §9.4).
//
// Usage (repo root):
//   node docs/research/A2_artifacts/tools/budget-status.mjs [--cap 150] [--reserve-floor 40] [--pool NAME=USD ...] [--plan UNIT=USD]
// Reads docs/planning/units.json (spike.budget_usd) and docs/planning/registers/resource-log.csv.
// - USD categories (inference_usd, sandbox_usd, other_usd) count toward the cap; elapsed_minutes does not.
// - measure_kind actual and estimate both count (an estimate is a conservative stand-in).
// - not-measured rows (or blank amounts) are reported as unknown exposure, never as zero.
// - Rows whose unit has no allocation (PRE, SETUP, ...) are charged to a matching --pool prefix, else
//   to the unallocated reserve.
// - --plan UNIT=USD previews a planned paid leg: it is added to UNIT's spend before the checks.
// Exit 1 if the cap is breached, the reserve falls below the floor, or any bucket is overdrawn.
import { readFileSync } from "node:fs";

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const multi = (k) => argv.flatMap((a, i) => (a === k ? [argv[i + 1]] : []));
const cap = +opt("--cap", 150), floor = +opt("--reserve-floor", 40);
const pools = Object.fromEntries(multi("--pool").map((s) => { const [k, v] = s.split("="); return [k, +v]; }));
const plans = multi("--plan").map((s) => { const [k, v] = s.split("="); return [k, +v]; });

const units = JSON.parse(readFileSync("docs/planning/units.json", "utf8")).units;
const alloc = Object.fromEntries(units.filter((u) => u.spike?.budget_usd > 0).map((u) => [u.id, u.spike.budget_usd]));
const allocated = Object.values(alloc).reduce((a, b) => a + b, 0) + Object.values(pools).reduce((a, b) => a + b, 0);
const reserve = cap - allocated;

const split = (l) => { const o = []; let c = "", q = false;
  for (let i = 0; i < l.length; i++) { const ch = l[i];
    if (q) { if (ch === '"') { if (l[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"') q = true; else if (ch === ",") { o.push(c); c = ""; } else c += ch; }
  o.push(c); return o; };
const rows = readFileSync("docs/planning/registers/resource-log.csv", "utf8").trim().split("\n").slice(1).map(split);
const bucketOf = (unit) => (alloc[unit] !== undefined ? unit : Object.keys(pools).find((p) => unit.startsWith(p)) || "RESERVE");
const spent = {}, unknown = {};
for (const [unit, category, amount, , kind] of rows) {
  if (!category || !category.endsWith("_usd")) continue;
  const b = bucketOf(unit);
  if (kind === "not-measured" || amount === "") { unknown[b] = (unknown[b] || 0) + 1; continue; }
  spent[b] = (spent[b] || 0) + Number(amount);
}
for (const [u, v] of plans) { const b = bucketOf(u); spent[b] = (spent[b] || 0) + v; }

const fmt = (x) => x.toFixed(4);
console.log("bucket\tallocation_usd\tspent_usd(actual+estimate)\tremaining_usd\tnot_measured_rows");
let bad = false;
for (const [b, a] of [...Object.entries(alloc), ...Object.entries(pools), ["RESERVE", reserve]]) {
  const s = spent[b] || 0, rem = a - s;
  if (rem < 0) bad = true;
  console.log([b, a, fmt(s), fmt(rem), unknown[b] || 0].join("\t"));
}
const total = Object.values(spent).reduce((a, b) => a + b, 0);
const reserveLeft = reserve - (spent.RESERVE || 0);
console.log(`TOTAL\tcap ${cap}\t${fmt(total)}\t${fmt(cap - total)}\tunallocated reserve ${reserve} (floor ${floor}; ${fmt(reserveLeft)} left)${plans.length ? "\t(includes --plan preview)" : ""}`);
if (allocated > cap || reserve < floor || total > cap || reserveLeft < floor) bad = true;
process.exit(bad ? 1 : 0);
