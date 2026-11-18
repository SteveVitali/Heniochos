// node order.mjs <UNIT…> — transitive dependents, routed open/deferred findings and owned open obligations, sorted for dispatch.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO, load, reg, lastById, mentions } from "./csv.mjs";
const units = JSON.parse(readFileSync(join(REPO, "docs/planning/units.json"), "utf8")).units;
const rev = new Map(); for (const u of units) for (const d of u.depends_on) (rev.get(d) ?? rev.set(d, []).get(d)).push(u.id);
const tdep = (id) => { const s = new Set(), st = [id]; while (st.length) for (const n of rev.get(st.pop()) ?? []) if (!s.has(n)) { s.add(n); st.push(n); } return s.size; };
const F = [...lastById(load(reg("findings.csv")).rows, "finding_id").values()].filter((r) => /^(open|defer)/i.test(r.disposition));
const O = [...lastById(load(reg("observation-obligations.csv")).rows, "obligation_id").values()].filter((r) => r.status === "open");
const rows = process.argv.slice(2).map((id) => ({ id, tdep: tdep(id), findings: F.filter((r) => mentions(id).test(r.landing)).length, obligations: O.filter((r) => mentions(id).test(r.owner)).length }));
rows.sort((a, b) => b.tdep - a.tdep || b.findings - a.findings);
for (const r of rows) console.log(`${r.id}\ttdep ${r.tdep}\tfindings ${r.findings}\tobligations ${r.obligations}`);
