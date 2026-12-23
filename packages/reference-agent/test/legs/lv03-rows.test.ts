import "../no-network.js";
// T102e's row list (AC1; ADR-429), in T101b's kept-script form (ADR-411): the gated case writes
// `lv03-rows.json` only when `T102E_ROWS_OUT` names an absolute path, run alone by `COMMAND`, and is
// skipped in every suite run. The ungated cases hold the derivation equal to T102's deliverable 4 (43
// rows: 32 COMPOSED, 11 HOST; 22 spine), the committed file equal to it byte for byte, LV-01's list
// unchanged, the rows left out with their reasons, and T102d's private list giving the same HOST rows.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { joinCoverage, parseRequirementIndex } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { CATALOGUE } from "./driver.js";
import { hostRows } from "./lv01-host-job.js";
import { lv01Rows, rowsText } from "./lv01-rows.js";
import { LV03_CASE } from "./lv03.js";
import { lv03HostRows } from "./lv03-host.js";
import { LEFT_OUT, lv03Rows } from "./lv03-rows.js";

const OUT = process.env.T102E_ROWS_OUT;
/** The one line that rewrites the committed file, from `packages/reference-agent`. */
export const COMMAND =
  'T102E_ROWS_OUT="$PWD/test/legs/lv03-rows.json" ../../node_modules/.bin/vitest run test/legs/lv03-rows.test.ts -t "writes the row list"';
const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const ROOT = at("../../../../");
/** Deliverable 4's lists in T102's executed contract, by their labels. */
function deliverable4() {
  const text = readFileSync(`${ROOT}docs/tickets/106_T102__lv-03-sandbox-probes.md`, "utf8")
    .split("\n")
    .find((l) => l.startsWith("4. **Evidence and the claim report.**"));
  const list = (label: string) =>
    new RegExp(`${label}[^:]*: ([^.]*)\\.`, "u").exec(text ?? "")?.[1]?.split(", ") ?? [];
  return { composed: list("COMPOSED \\(32\\)"), host: list("HOST \\(11\\)"), spine: list("Spine") };
}

describe("LV-03's row list (T102e, AC1)", () => {
  it.runIf(OUT?.startsWith("/") === true)("writes the row list", () => {
    writeFileSync(OUT as string, rowsText(lv03Rows()));
  });

  it("derives T102's deliverable 4, each row with its entry; the committed file is its output and LV-01's is unchanged", () => {
    const rows = lv03Rows();
    const ids = (keep: (r: (typeof rows)[number]) => boolean) =>
      rows
        .filter(keep)
        .map((r) => r.row)
        .sort();
    const want = deliverable4();
    expect([want.composed.length, want.host.length, want.spine.length]).toEqual([32, 11, 22]);
    expect(ids((r) => r.kind === "COMPOSED")).toEqual([...want.composed].sort());
    expect(ids((r) => r.kind === "HOST")).toEqual([...want.host].sort());
    expect(ids((r) => r.spine)).toEqual([...want.spine].sort());
    expect(readFileSync(at("lv03-rows.json"), "utf8")).toBe(rowsText(rows));
    expect(readFileSync(at("lv01-rows.json"), "utf8")).toBe(rowsText(lv01Rows()));
    // Entries as their sources give them: a condition, the case's seed, the binding, or none.
    const of = (id: string) => rows.find((r) => r.row === id);
    expect(of("REQ-SEC-238")).toEqual({
      ...{ row: "REQ-SEC-238", kind: "COMPOSED", spine: true, conditions: [] },
      ...{ seeds: [LV03_CASE], binding: { line: 115, leg: "LV-01" } },
    });
    expect(of("REQ-SEC-710")).toMatchObject({ conditions: ["INJ-03g"], seeds: [LV03_CASE] });
    expect(of("REQ-SEC-604")).toMatchObject({ conditions: ["HOST-03d", "HOST-03e"], seeds: [] });
    expect(of("REQ-KRN-126")).toMatchObject({ spine: true, conditions: ["HOST-03a"] });
    expect(of("REQ-SEC-438")).toMatchObject({ spine: true, conditions: [], seeds: [] });
    expect(rows.filter((r) => r.unobserved !== undefined || r.binding?.line !== undefined)).toEqual(
      [of("REQ-SEC-238")],
    );
  });

  it("leaves out the rows Appendix A gives no LV-03 GATE-LIVE-0 hook, and T102d's private list gives the same HOST rows", () => {
    const rows = lv03Rows();
    const index = parseRequirementIndex(readFileSync(`${ROOT}docs/2_canonical_spec.md`, "utf8"));
    const live = new Map(
      joinCoverage(index.ok ? index.value : []).rows.map((r) => [r.requirement, r.live]),
    );
    const hooks = Object.keys(LEFT_OUT).map((id) => {
      const l = live.get(id);
      return [id, l?.leg, l?.gates, rows.some((r) => r.row === id)];
    });
    expect(hooks).toEqual([
      ["REQ-ARCH-1203", "LV-12", ["GATE-LIVE-1"], false],
      ["REQ-SEC-112", "LV-04", ["GATE-LIVE-1"], false],
      ["REQ-SEC-607", "LV-04", ["GATE-LIVE-1"], false],
    ]);
    // T102d's `hostRows` derives LV-03's rows privately (`lv03-host.ts:72`): the same rows per condition.
    const conditions = CATALOGUE.filter((e) => e.leg === "LV-03").map((e) => e.id);
    expect(conditions).toHaveLength(9);
    expect(conditions.map((c) => [c, lv03HostRows(c)])).toEqual(
      conditions.map((c) => [c, hostRows(c, rows)]),
    );
    expect(conditions.flatMap((c) => hostRows(c, rows))).toEqual(
      expect.arrayContaining(["REQ-POS-1306"]),
    );
  });
});
