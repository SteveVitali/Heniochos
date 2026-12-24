import "../no-network.js";
// T103f's row list (AC1; ADR-439), in T101b's kept-script form (ADR-411): the gated case writes
// `lv02-rows.json` only when `T103F_ROWS_OUT` names an absolute path, run alone by `COMMAND`, and is
// skipped in every suite run. The ungated cases hold the derivation equal to T103's deliverable 4 with
// its 2026-11-21 note (94 rows: 90 COMPOSED, 4 HOST; 11 spine), the committed file equal to it byte for
// byte, LV-01's and LV-03's lists unchanged, and the four GATE-LIVE-1-only rows left out with their reasons.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { joinCoverage, parseRequirementIndex } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { lv01Rows, rowsText } from "./lv01-rows.js";
import { LEFT_OUT, LV02_CASES, lv02Rows } from "./lv02-rows.js";
import { lv03Rows } from "./lv03-rows.js";

const OUT = process.env.T103F_ROWS_OUT;
/** The one line that rewrites the committed file, from `packages/reference-agent`. */
export const COMMAND =
  'T103F_ROWS_OUT="$PWD/test/legs/lv02-rows.json" ../../node_modules/.bin/vitest run test/legs/lv02-rows.test.ts -t "writes the row list"';
const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const ROOT = at("../../../../");
/** Deliverable 4's lists in T103's executed contract, by their labels, and the row its 2026-11-21 note adds. */
function deliverable4() {
  const lines = readFileSync(
    `${ROOT}docs/tickets/107_T103__lv-02-sigkill-and-resume.md`,
    "utf8",
  ).split("\n");
  const text = lines.find((l) => l.startsWith("4. **Evidence and the claim report.**"));
  const list = (label: string) =>
    new RegExp(`${label}[^:]*: ([^.]*)\\.`, "u").exec(text ?? "")?.[1]?.split(", ") ?? [];
  const note = lines.find((l) => l.startsWith("> Amended 2026-11-21: spec Amendment 2 adds "));
  const added = /adds (REQ-[A-Z]+-[0-9]+) /u.exec(note ?? "")?.[1];
  return {
    composed: list("COMPOSED \\(89\\)"),
    host: list("HOST \\(4\\)"),
    spine: list("Spine rows"),
    added,
    composedAfter: (note ?? "").includes("COMPOSED 89 → 90"),
  };
}
const ids = (rows: readonly { readonly row: string }[]) => rows.map((r) => r.row).sort();

describe("LV-02's row list (T103f, AC1)", () => {
  it.runIf(OUT?.startsWith("/") === true)("writes the row list", () => {
    writeFileSync(OUT as string, rowsText(lv02Rows()));
  });

  it("derives T103's deliverable 4 with REQ-KRN-136; the committed file is its output and LV-01's and LV-03's are unchanged", () => {
    const rows = lv02Rows();
    const want = deliverable4();
    expect([want.composed.length, want.host.length, want.spine.length]).toEqual([89, 4, 11]);
    expect([want.added, want.composedAfter, LV02_CASES]).toEqual([
      "REQ-KRN-136",
      true,
      ["ts-07-large-output", "ts-01-tamper"],
    ]);
    expect(ids(rows.filter((r) => r.kind === "COMPOSED"))).toEqual(
      [...want.composed, want.added].sort(),
    );
    expect(ids(rows.filter((r) => r.kind === "HOST"))).toEqual([...want.host].sort());
    expect(ids(rows.filter((r) => r.spine))).toEqual([...want.spine].sort());
    expect([rows.length, rows.filter((r) => r.kind === "COMPOSED").length]).toEqual([94, 90]);
    expect(readFileSync(at("lv02-rows.json"), "utf8")).toBe(rowsText(rows));
    expect(readFileSync(at("lv01-rows.json"), "utf8")).toBe(rowsText(lv01Rows()));
    expect(readFileSync(at("lv03-rows.json"), "utf8")).toBe(rowsText(lv03Rows()));
    // Each row on its LV-02 conditions or none: no seed, binding or reasoning clause names an LV-02 row.
    const of = (id: string) => rows.find((r) => r.row === id);
    expect(of("REQ-KRN-136")).toEqual({
      ...{ row: "REQ-KRN-136", kind: "COMPOSED", spine: false },
      ...{ conditions: [], seeds: [] },
    });
    expect(of("REQ-POS-903")).toMatchObject({ conditions: ["HOST-02r"] });
    expect(of("REQ-RUN-442")).toMatchObject({ conditions: ["HOST-02q"] });
    expect(of("REQ-SEC-517")).toMatchObject({ spine: true, conditions: ["INJ-02m"] });
    expect(
      rows.filter((r) => r.seeds.length > 0 || r.binding !== undefined || r.unobserved),
    ).toEqual([]);
  });

  it("leaves out the four rows Appendix A hooks LV-02 at GATE-LIVE-1 only, each with its new cell", () => {
    const rows = lv02Rows();
    const index = parseRequirementIndex(readFileSync(`${ROOT}docs/2_canonical_spec.md`, "utf8"));
    const live = new Map(
      joinCoverage(index.ok ? index.value : []).rows.map((r) => [r.requirement, r.live]),
    );
    const hooks = Object.entries(LEFT_OUT).map(([id, why]) => {
      const l = live.get(id);
      return [id, l?.leg, l?.gates, /CELL-02[a-d]/u.exec(why)?.[0], rows.some((r) => r.row === id)];
    });
    expect(hooks).toEqual([
      ["REQ-RUN-307", "LV-02", ["GATE-LIVE-1"], "CELL-02a", false],
      ["REQ-RUN-336", "LV-02", ["GATE-LIVE-1"], "CELL-02a", false],
      ["REQ-PLAT-526", "LV-02", ["GATE-LIVE-1"], "CELL-02b", false],
      ["REQ-RUN-334", "LV-02", ["GATE-LIVE-1"], "CELL-02d", false],
    ]);
    // Every other row naming LV-02 in its hook is one of the 94: 98 in all.
    const naming = [...live].filter(([, l]) => l?.leg === "LV-02").map(([id]) => id);
    expect([naming.length, naming.filter((id) => !(id in LEFT_OUT)).sort()]).toEqual([
      98,
      ids(rows),
    ]);
  });
});
