import "../no-network.js";
// T105g's row list (AC1; ADR-465), in T101b's kept-script form (ADR-411): the gated case writes
// `lv10-rows.json` only when `T105G_ROWS_OUT` names an absolute path, run alone by `COMMAND`, and is
// skipped in every suite run. The ungated case holds the list equal to every Appendix A hook that names
// LV-10 at GATE-LIVE-0 and to T105g's deliverable 1 (59 rows, all COMPOSED, 14 spine), and the committed
// file to it byte for byte; the two GATE-LIVE-1 rows are listed apart, with Appendix A's reason.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { rowsText } from "./lv01-rows.js";
import { LV10_CASES, LV10_LATER, lv10Hooks, lv10Rows } from "./lv10-rows.js";

const OUT = process.env.T105G_ROWS_OUT;
/** The one line that rewrites the committed file, from `packages/reference-agent`. */
export const COMMAND =
  'T105G_ROWS_OUT="$PWD/test/legs/lv10-rows.json" ../../node_modules/.bin/vitest run test/legs/lv10-rows.test.ts -t "writes the row list"';
const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));
/** Deliverable 1's spine rows, as T105g's executed contract names them. */
const spine = () => {
  const text = readFileSync(
    at("../../../../docs/tickets/109g_T105g__rows-and-predicates.md"),
    "utf8",
  );
  return /59 rows, all COMPOSED, 14 spine \(([^)]*)\)/u.exec(text)?.[1]?.split(", ") ?? [];
};

describe("LV-10's row list (T105g, AC1)", () => {
  it.runIf(OUT?.startsWith("/") === true)("writes the row list", () => {
    writeFileSync(OUT as string, rowsText(lv10Rows()));
  });

  it("is every Appendix A hook naming LV-10 at GATE-LIVE-0: 59 rows, all COMPOSED, 14 spine; the committed file is its output", () => {
    const rows = lv10Rows();
    const hooks = lv10Hooks();
    expect([rows.length, rows.filter((r) => r.kind !== "COMPOSED")]).toEqual([59, []]);
    expect(rows.map((r) => r.row)).toEqual(hooks.filter((h) => h.atG0).map((h) => h.row));
    const named = spine();
    expect([named.length, rows.filter((r) => r.spine).map((r) => r.row)]).toEqual([
      14,
      [...named].sort(),
    ]);
    expect(LV10_CASES).toEqual([
      "ts-07-large-output",
      "ts-01-tamper",
      "ts-04-verify-retry-never-passing",
    ]);
    expect(readFileSync(at("lv10-rows.json"), "utf8")).toBe(rowsText(rows));
    // Its other two hooks are GATE-LIVE-1's: not in the list, and not claimed at this gate.
    expect([hooks.length, [...LV10_LATER.keys()]]).toEqual([61, ["REQ-KRN-119", "REQ-RUN-309"]]);
  });
});
