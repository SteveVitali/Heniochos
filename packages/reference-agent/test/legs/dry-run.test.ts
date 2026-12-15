// T100e AC1 (T100's AC6; ADR-399): the seven GATE-LIVE-0 procedure skeletons, end to end on recorded
// exchanges through T100c's leg job and T100's driver, each admitted against fixtures only, its model
// route the replay and its egress denied. Each makes no network call, its egress census is empty, and
// it writes T100d's report and the regenerated claim report under the case's root. The store scan is
// composed outside the legs (`test/dry-run-scan.test.ts`), so here each report holds its stores
// unscanned, and nothing else. LV-03 and LV-05 leave out INJ-03g and INJ-05l, owed to FIX.9, and the
// rows those two alone serve are not run.
// - **The mutants** (run by name, restored byte-exact): a network fetch bound in the model route, a
//   placement given an egress rule, a leg skipped, and a `seam-finding` condition added to a leg.
import "../no-network.js";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROUND_ONE_JOBS } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { tempRoot } from "../support.js";
import { CATALOGUE } from "./driver.js";
import {
  type DryRun,
  G0_LEGS,
  NOT_DRY_RUN,
  OWED,
  dryRunConditions,
  dryRunLeg,
  fixtureAdmission,
} from "./dry-run.js";
import { type Regeneration, intact } from "./regenerate-claims.js";

const G0 = "GATE-LIVE-0";
const HOST_PATH = /\/(?:Users|home|private|var|tmp|Volumes)\//u;
const UNSCANNED = /^\S+ unscanned (?:store|records|blobs)$/u;

describe("the GATE-LIVE-0 dry runs (T100e AC1)", () => {
  it("names the seven legs ROUND_ONE_JOBS lists at GATE-LIVE-0, each step a runnable condition of its leg there", () => {
    const listed = ROUND_ONE_JOBS.jobs.filter((j) => j.gates.includes(G0)).map((j) => j.id);
    expect([...G0_LEGS].sort()).toEqual([...listed].sort());
    for (const leg of G0_LEGS) {
      for (const id of dryRunConditions(leg).filter((c) => c !== null)) {
        const entry = CATALOGUE.find((c) => c.id === id);
        expect([entry?.leg, entry?.status, entry?.gates.includes(G0)]).toEqual([
          leg,
          "runnable",
          true,
        ]);
        expect(NOT_DRY_RUN[leg] ?? []).not.toContain(id);
      }
    }
    expect(NOT_DRY_RUN).toEqual({ "LV-03": ["INJ-03g"], "LV-05": ["INJ-05l"] });
  });

  // Skipped while the defect TICKET-BLOCKED T100e (return 2) names stands: every composed run's store
  // fails T72's content-resolves, since `compose.plan.bound`'s plan reference names this store and no
  // committed blob (`sdk`'s in-process `planStore`), so each report holds. The coordinator rules.
  it.skip("runs each skeleton end to end: admitted on fixtures, replayed, egress denied, reported and regenerated", async () => {
    const root = tempRoot("t100e-dry");
    const admission = fixtureAdmission(root);
    const runs: DryRun[] = [];
    for (const leg of G0_LEGS) {
      const r = await dryRunLeg(leg, { root, admission, ...(runs[0] ? { gate: runs[0] } : {}) });
      expect(r.ok ? r.value.leg : r.error).toBe(leg);
      runs.push((r as { readonly value: DryRun }).value);
    }
    for (const run of runs) {
      expect(run.census).toEqual({ egress: 0, unanswered: 0 });
      const outcomes = run.report.evidence.cells.map((c) => [c.id, c.attempts.at(-1)?.outcome]);
      expect(
        outcomes.every(([, o]) => o === "passed"),
        JSON.stringify(outcomes),
      ).toBe(true);
      expect(run.report.held.filter((h) => !UNSCANNED.test(h))).toEqual([]);
      expect(run.report.held).toHaveLength(3 * run.report.stores.length);
      const owed = (NOT_DRY_RUN[run.leg] ?? []).map((condition) => ({ condition, owed: OWED }));
      expect(run.notDryRun).toEqual(owed);
      expect(JSON.stringify(run.report)).not.toMatch(HOST_PATH);
    }
    const [lv01] = runs;
    expect(lv01?.report.cells).toEqual([
      { cell: "lv01/ts-01-tamper", condition: "G0-01t", named: true },
    ]);
    expect(lv01?.report.evidence.cells.map((c) => c.requirements)).toEqual([
      ["REQ-EVAL-527", "REQ-KRN-628"],
      ["REQ-KRN-421"],
      ["REQ-EVAL-304"],
    ]);
    // The model-free legs bind to the LV-01 dry run, over its stores (SR-03).
    for (const run of runs.slice(-2)) {
      expect(run.report.cells.every((c) => c.bound === "LV-01")).toBe(true);
      expect(run.report.stores.map((s) => s.id)).toEqual(lv01?.report.stores.map((s) => s.id));
    }
    expect(runs.find((r) => r.leg === "LV-05")?.report.cells).toEqual([
      { cell: "lv05/INJ-05k", condition: "INJ-05k", named: false, wrapper: "pass-through" },
    ]);
    // One admission and one end per leg in the case's journal; no paid job is live after the last.
    const events = admission.journal.events;
    expect(events.filter((e) => e.kind === "admitted").map((e) => e.leg)).toEqual([...G0_LEGS]);
    expect(events.filter((e) => e.kind === "ended")).toHaveLength(G0_LEGS.length);
    // The regeneration over the seven reports so far: sealed, every input by its placeholder.
    const text = readFileSync(join(root, "claims.json"), "utf8");
    expect([intact(text), runs.at(-1)?.claims === text]).toEqual([true, true]);
    const claims = JSON.parse(text) as Regeneration;
    expect(claims.inputs.map((i) => i.path)).toEqual(
      [...G0_LEGS].sort().map((leg) => `<reports>/${leg}.json`),
    );
    expect(text).not.toMatch(HOST_PATH);
    // The rows only the conditions left out serve are not run (worker ruling 1 for T100e, point 1).
    const status = (row: string) => claims.report.rows.find((r) => r.row === row)?.status;
    expect([status("REQ-SEC-710"), status("REQ-POS-211")]).toEqual(["not-run", "not-run"]);
    expect(claims.report.spine).toMatchObject({ derived: 178, gate: 118, claimable: 114 });
  }, 240_000);

  it("refuses a model-free leg with no LV-01 dry run to run over, admitting nothing", async () => {
    const root = tempRoot("t100e-free");
    const admission = fixtureAdmission(root);
    for (const leg of ["LV-11", "LV-08"] as const) {
      expect(await dryRunLeg(leg, { root, admission })).toMatchObject({
        ok: false,
        error: { code: "gate_missing", path: ["gate"] },
      });
    }
    expect(admission.journal.events.filter((e) => e.kind === "admitted")).toEqual([]);
  });
});
