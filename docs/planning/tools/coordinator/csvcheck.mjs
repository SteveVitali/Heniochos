// node csvcheck.mjs <note> <UNIT> — validate a note's proposed CSV blocks against the register headers.
import { load, reg, KEY, parseCSV, csvBlocks, header } from "./csv.mjs";
const [note, unit] = process.argv.slice(2); if (!note || !unit) { console.error("usage: csvcheck.mjs <note> <UNIT>"); process.exit(2); }
let bad = 0;
for (const b of csvBlocks(note)) {
  const h = b.split("\n")[0].trim(); const f = Object.keys(KEY).find((x) => header(x) === h);
  if (!f) { console.log("UNKNOWN HEADER:", h); bad++; continue; }
  const rows = parseCSV(b); const n = rows[0].length; const existing = new Set(load(reg(f)).rows.map((r) => r[KEY[f]]));
  const sup = [], neu = [];
  for (const r of rows.slice(1)) {
    if (r.length !== n) { bad++; console.log(`  ${f}: ${r.length} columns, expected ${n}: ${r[0]}`); }
    if (r.some((c) => c.includes("\n"))) { bad++; console.log(`  ${f}: embedded newline in ${r[0]}`); }
    (existing.has(r[0]) ? sup : neu).push(r[0]);
    if (f === "observation-obligations.csv" && !["open", "satisfied"].includes(r[7])) { bad++; console.log(`  bad status ${r[0]}: ${r[7]}`); }
  }
  const foreign = f === "resource-log.csv" ? [] : neu.filter((x) => !x.includes(`-${unit}-`));
  console.log(`${f}: ${rows.length - 1} rows; superseding ${sup.length} [${sup.join(" ")}]; new ${neu.length}${foreign.length ? "; NEW IDS NOT OWNED: " + foreign.join(" ") : ""}`);
  bad += foreign.length;
}
process.exit(bad ? 1 : 0);
