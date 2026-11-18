// node regcheck.mjs — every register parses with a constant column count and ends with a newline.
import { readFileSync } from "node:fs";
import { reg, parseCSV } from "./csv.mjs";
let bad = 0;
for (const f of ["sources.csv", "findings.csv", "observation-obligations.csv", "resource-log.csv", "dispatch.csv"]) {
  const t = readFileSync(reg(f), "utf8"); const rows = parseCSV(t); const n = rows[0].length; const off = rows.filter((r) => r.length !== n);
  bad += off.length + (t.endsWith("\n") ? 0 : 1);
  console.log(`${f}: ${rows.length - 1} rows, ${off.length} bad${off.length ? " (" + off.slice(0, 3).map((r) => r[0]).join(" ") + ")" : ""}${t.endsWith("\n") ? "" : ", NO TRAILING NEWLINE"}`);
}
process.exit(bad ? 1 : 0);
