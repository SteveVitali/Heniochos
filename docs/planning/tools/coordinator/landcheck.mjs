// node landcheck.mjs <note> <UNIT> — new rows of the unit whose landing or owner names a done unit (route those to downstream owners).
import { parseCSV, csvBlocks, doneUnits } from "./csv.mjs";
const [note, unit] = process.argv.slice(2); if (!note || !unit) { console.error("usage: landcheck.mjs <note> <UNIT>"); process.exit(2); }
const done = doneUnits(); done.delete(unit); let hits = 0;
for (const b of csvBlocks(note)) {
  const rows = parseCSV(b); const h = rows[0];
  for (const r of rows.slice(1)) {
    if (!r[0]?.includes(`-${unit}-`)) continue;
    for (const col of ["landing", "owner"]) { const i = h.indexOf(col); if (i < 0 || !r[i]) continue;
      const toks = [...new Set((r[i].match(/\b[A-Z][0-9]+[a-z0-9]*\b/g) || []).filter((x) => done.has(x)))];
      if (toks.length) { hits++; console.log(`${r[0]} ${col} names done: ${toks.join(" ")} | ${r[i].slice(0, 160)}`); } }
  }
}
console.log(`landcheck: ${hits} row(s) name done units (references in parentheses can be fine; landings that assign work must not)`);
