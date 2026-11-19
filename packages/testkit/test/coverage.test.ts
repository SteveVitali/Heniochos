// T17 AC6 over synthetic indexes and AC7 (SD-044; REQ-PLAT-401, REQ-PLAT-426): the join gives each C0
// row its fixture cell plus a live cell or a NONE row's statement, and fails on any gap; an
// obligation stays open with its original required evidence until a readout of that evidence
// exists. The join over the spec's own Appendix A is in tooling/test/evidence.test.mjs.
import { describe, expect, it } from "vitest";
import {
  type RequiredEvidence,
  attachReadout,
  joinCoverage,
  obligationStatus,
  openObligation,
  parseHook,
  parseRequirementIndex,
} from "../src/index.js";
import { d } from "./support/cells.js";

const HEADER =
  "| Id | Section | Acceptance hook | Part | Tier | Round | Layer | Disposition | Reason |\n|---|---|---|---|---|---|---|---|---|";
const row = (
  id: string,
  hook: string,
  { part = "testkit", tier = "C0", round = "1", layer = "fixture-verified" } = {},
) => `| ${id} | [§4.4](#x) | ${hook} | ${part} | ${tier} | ${round} | ${layer} | adopted | A-HYP |`;
const CI =
  "LV-11 CI · G-LIVE-0 and G-LIVE-1 · bound to the composed run's build and stores (SR-03)";
const ROWS = [
  row("REQ-A-1", "LV-01 COMPOSED · G-LIVE-0 (3 cases) and G-LIVE-1 (all cases)", {
    layer: "live-executed",
  }),
  row("REQ-A-2", CI),
  row(
    "REQ-A-3",
    "LV-12 HOST · GATE-LIVE-1 on LV-12 only (Q-58) · HOST-12a · bound by source commit (sourceSha) and helper digest",
  ),
  row("REQ-A-4", "NONE (property): closes at fixture-verified; listed as not live-verified"),
  row("REQ-A-5", "fixture-verified: testkit conformance kit in round 2; source F1", {
    tier: "C1",
    round: "2",
  }),
];
const index = (rows: readonly string[]) => {
  const r = parseRequirementIndex(
    `# Appendix A\n\nprose\n\n${HEADER}\n${rows.join("\n")}\n\nafter the table`,
  );
  if (!r.ok) {
    throw new Error(r.error.map((i) => i.code).join());
  }
  return r.value;
};
const gaps = (rows: readonly string[]) =>
  joinCoverage(index(rows)).gaps.map((g) => `${g.code} ${g.requirement}`);

describe("the coverage join (AC6; REQ-PLAT-401)", () => {
  it("joins each C0 row to its fixture cell and its live cell or NONE statement, counting kinds, groups, legs and bindings", () => {
    const r = joinCoverage(index(ROWS));
    expect(r.gaps).toEqual([]);
    expect(r.counts).toEqual({
      ids: 5,
      c0: 4,
      kinds: { COMPOSED: 1, HOST: 1, CI: 1, NONE: 1 },
      noneGroups: { review: 0, property: 1, later: 0, release: 0 },
      legs: { "LV-01": 1, "LV-11": 1, "LV-12": 1 },
      bindings: { composed: 1, "composed-build": 1, "source-commit": 1 },
    });
    expect(r.rows[2]).toEqual({
      requirement: "REQ-A-3",
      layer: "fixture-verified",
      fixture: { kit: "testkit", round: "1" },
      live: {
        leg: "LV-12",
        kind: "HOST",
        gates: ["GATE-LIVE-1"],
        cells: ["HOST-12a"],
        binding: "source-commit",
      },
      noLive: null,
    });
    expect(r.rows[3]?.noLive).toEqual({
      group: "property",
      statement: "closes at fixture-verified; listed as not live-verified",
    });
    expect(r.rows[0]?.live?.gates).toEqual(["GATE-LIVE-0", "GATE-LIVE-1"]);
  });

  it("fails a synthetic index whose C0 row is missing its fixture cell or its live cell", () => {
    expect(gaps([...ROWS, row("REQ-A-6", CI, { part: "" })])).toEqual([
      "fixture_cell_missing REQ-A-6",
    ]);
    expect(gaps([...ROWS, row("REQ-A-6", "")])).toEqual(["live_cell_missing REQ-A-6"]);
    expect(gaps([...ROWS, row("REQ-A-6", "LV-11 CI · no gate named")])).toEqual([
      "live_cell_missing REQ-A-6",
    ]);
    expect(
      gaps([...ROWS, row("REQ-A-6", "fixture-verified: testkit conformance kit in round 2")]),
    ).toEqual(["live_cell_missing REQ-A-6"]);
  });

  it("fails a NONE row without its statement, or with an unknown group", () => {
    expect(gaps([...ROWS, row("REQ-A-6", "NONE (review)")])).toEqual([
      "no_live_statement_missing REQ-A-6",
    ]);
    expect(gaps([...ROWS, row("REQ-A-6", "NONE (review):  ")])).toEqual([
      "no_live_statement_missing REQ-A-6",
    ]);
    expect(gaps([...ROWS, row("REQ-A-6", "NONE (someday): closes later")])).toEqual([
      "no_live_statement_missing REQ-A-6",
    ]);
  });

  it("fails a live-executed row whose cell is not composed, and a repeated id", () => {
    expect(gaps([...ROWS, row("REQ-A-6", CI, { layer: "live-executed" })])).toEqual([
      "live_layer_without_composed_cell REQ-A-6",
    ]);
    expect(gaps([...ROWS, ROWS[1] as string])).toEqual(["duplicate_id REQ-A-2"]);
  });

  it("refuses an index with no Appendix A table, or a row missing columns", () => {
    expect(parseRequirementIndex("| Id | Hook |\n|---|---|\n| REQ-A-1 | x |")).toMatchObject({
      ok: false,
      error: [{ code: "index_table_missing" }],
    });
    expect(parseRequirementIndex(`${HEADER}\n| REQ-A-1 | x | y |`)).toMatchObject({
      ok: false,
      error: [{ code: "index_row_malformed", path: [3] }],
    });
  });

  it("reads named cells and both gate spellings from a hook", () => {
    expect(
      parseHook("LV-04 COMPOSED · GATE-LIVE-1 only · INJ-04f (refusal); LV-11 CI (TTY negatives)"),
    ).toEqual({
      leg: "LV-04",
      kind: "COMPOSED",
      gates: ["GATE-LIVE-1"],
      cells: ["INJ-04f"],
      binding: "composed",
    });
    expect(
      parseHook(
        "LV-12 (with LV-03 for macOS) HOST · GATE-LIVE-1 on LV-12 only · bound by source commit",
      ),
    ).toMatchObject({ leg: "LV-12", kind: "HOST", binding: "source-commit" });
  });
});

describe("routed obligations (AC7; REQ-PLAT-426)", () => {
  const required: RequiredEvidence = {
    leg: "LV-11",
    kind: "CI",
    gate: "GATE-LIVE-0",
    layer: "fixture-verified",
  };
  const readout = (
    over: Partial<RequiredEvidence & { outcome: "passed" | "failed" | "not-run" }> = {},
  ) => ({
    ...required,
    report: d(6),
    at: "2026-11-13T00:00:00Z",
    outcome: "passed" as const,
    ...over,
  });

  it("stays open, with its original required evidence, until a readout of that evidence is attached", () => {
    const open = openObligation("D-T17-1", ["REQ-PLAT-402"], required);
    expect(obligationStatus(open)).toEqual({ status: "open" });
    let ob = open;
    for (const other of [
      readout({ leg: "LV-01" }),
      readout({ kind: "HOST" }),
      readout({ gate: "GATE-LIVE-1" }),
      readout({ layer: "engineered" }),
      readout({ outcome: "not-run" }),
    ]) {
      ob = attachReadout(ob, other);
      expect(obligationStatus(ob)).toEqual({ status: "open" });
      expect(ob.required).toEqual(required);
    }
    const read = attachReadout(ob, readout({ layer: "live-executed", outcome: "failed" }));
    expect(obligationStatus(read)).toEqual({
      status: "read",
      readout: readout({ layer: "live-executed", outcome: "failed" }),
    });
    expect(read.readouts).toHaveLength(6);
    expect(read.required).toEqual(required);
    expect(obligationStatus(open)).toEqual({ status: "open" });
  });

  it("cannot be edited in place", () => {
    const ob = openObligation("D-T17-1", ["REQ-PLAT-402"], required);
    expect(
      Object.isFrozen(ob) && Object.isFrozen(ob.required) && Object.isFrozen(ob.readouts),
    ).toBe(true);
  });
});
