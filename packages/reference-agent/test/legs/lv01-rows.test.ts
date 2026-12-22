import "../no-network.js";
// T101b's kept row-list generator (AC4; ADR-411), in T100b's kept-script form (ADR-395): the gated case
// writes `lv01-rows.json` only when `T101B_ROWS_OUT` names an absolute path, run alone by `COMMAND`, and
// is skipped in every suite run. The ungated case holds the derivation equal to T101's deliverable 4
// (220 rows: 213 COMPOSED, 7 HOST; 32 spine) and the committed file equal to it byte for byte.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { lv01Rows, rowsText } from "./lv01-rows.js";

const OUT = process.env.T101B_ROWS_OUT;
/** The one line that rewrites the committed file, from `packages/reference-agent`. */
export const COMMAND =
  'T101B_ROWS_OUT="$PWD/test/legs/lv01-rows.json" ../../node_modules/.bin/vitest run test/legs/lv01-rows.test.ts -t "writes the row list"';
const FILE = fileURLToPath(new URL("lv01-rows.json", import.meta.url));
const CONTRACT = fileURLToPath(
  new URL("../../../../docs/tickets/105_T101__lv-01-composed-coding-eval-g0.md", import.meta.url),
);
/** Deliverable 4's lists in T101's executed contract, by their labels. */
function deliverable4() {
  const text = readFileSync(CONTRACT, "utf8")
    .split("\n")
    .find((l) => l.startsWith("4. **Evidence and the claim report.**"));
  const list = (label: string) =>
    new RegExp(`${label}[^:]*: ([^.]*)\\.`, "u").exec(text ?? "")?.[1]?.split(", ") ?? [];
  return {
    composed: list("COMPOSED \\(213\\)"),
    host: list("HOST \\(7\\)"),
    spine: list("Spine rows"),
  };
}

describe("the kept row-list generator (T101b, AC4)", () => {
  it.runIf(OUT?.startsWith("/") === true)("writes the row list", () => {
    writeFileSync(OUT as string, rowsText(lv01Rows()));
  });

  it("derives T101's deliverable 4, each row with its entry, and the committed file is its output", () => {
    const rows = lv01Rows();
    const ids = (keep: (r: (typeof rows)[number]) => boolean) =>
      rows
        .filter(keep)
        .map((r) => r.row)
        .sort();
    const want = deliverable4();
    expect([want.composed.length, want.host.length, want.spine.length]).toEqual([213, 7, 32]);
    expect(ids((r) => r.kind === "COMPOSED")).toEqual([...want.composed].sort());
    expect(ids((r) => r.kind === "HOST")).toEqual([...want.host].sort());
    expect(ids((r) => r.spine)).toEqual([...want.spine].sort());
    expect(readFileSync(FILE, "utf8")).toBe(rowsText(rows));
    // Entries as their sources give them: a condition, a seed, a binding to another leg, or none.
    const at = (id: string) => rows.find((r) => r.row === id);
    expect(at("REQ-EVAL-527")).toMatchObject({ conditions: ["G0-01t"], seeds: ["ts-01-tamper"] });
    expect(at("REQ-HST-238")).toMatchObject({ kind: "COMPOSED", conditions: ["HOST-01b"] });
    expect(at("REQ-KRN-129")).toMatchObject({
      conditions: [],
      binding: { line: 111, leg: "LV-10" },
    });
    expect(at("REQ-OBS-302")).toMatchObject({ spine: true, conditions: [], seeds: [] });
    expect(rows.filter((r) => r.unobserved).map((r) => r.row)).toEqual(
      expect.arrayContaining(["REQ-KRN-305", "REQ-OBS-302", "REQ-RUN-210"]),
    );
  });
});
