// node merge.mjs <note> [--apply] — append a note's proposed CSV rows verbatim to the registers (dry run without --apply).
import { readFileSync, appendFileSync } from "node:fs";
import { reg, KEY, csvBlocks, header } from "./csv.mjs";
const [note, flag] = process.argv.slice(2); if (!note) { console.error("usage: merge.mjs <note> [--apply]"); process.exit(2); }
const apply = flag === "--apply";
for (const b of csvBlocks(note)) {
  const lines = b.split("\n").filter((l) => l.trim() !== "");
  const f = Object.keys(KEY).find((x) => header(x) === lines[0].trim()); if (!f) throw new Error("unknown header " + lines[0]);
  if (!readFileSync(reg(f), "utf8").endsWith("\n")) throw new Error(f + " lacks a trailing newline");
  console.log(`${f}: +${lines.length - 1}${apply ? "" : " (dry run)"}`);
  if (apply) appendFileSync(reg(f), lines.slice(1).join("\n") + "\n");
}
