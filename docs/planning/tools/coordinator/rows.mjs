// node rows.mjs <UNIT> — open/deferred findings (last row per id) whose landing names the unit, and open obligations it owns or that land on it.
import { load, reg, lastById, mentions } from "./csv.mjs";
const id = process.argv[2]; if (!id) { console.error("usage: rows.mjs <UNIT>"); process.exit(2); }
const re = mentions(id);
const F = lastById(load(reg("findings.csv")).rows, "finding_id");
console.log(`## findings (last row per id; open/defer; landing names ${id})`);
for (const r of F.values()) if (/^(open|defer)/i.test(r.disposition) && re.test(r.landing)) console.log(`- ${r.finding_id} [${r.unit_id}; ${r.severity}; ${r.disposition}] ${r.claim_or_contract} || landing: ${r.landing}`);
const O = lastById(load(reg("observation-obligations.csv")).rows, "obligation_id");
console.log(`## obligations (last row per id; open; owner names ${id})`);
for (const r of O.values()) if (r.status === "open" && re.test(r.owner)) console.log(`- ${r.obligation_id} [owner ${r.owner}; readout ${r.earliest_readout}] ${r.question} || required evidence: ${r.required_evidence}`);
console.log(`## obligations (open; landing or blocks name ${id}, owner does not)`);
for (const r of O.values()) if (r.status === "open" && !re.test(r.owner) && (re.test(r.landing) || re.test(r.blocks))) console.log(`- ${r.obligation_id} [owner ${r.owner}] ${r.question}`);
