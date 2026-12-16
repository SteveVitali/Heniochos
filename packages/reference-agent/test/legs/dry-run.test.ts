// T100e AC1 (T100's AC6; ADR-399): the dry runs' shape. The seven legs are the ones ROUND_ONE_JOBS
// lists at GATE-LIVE-0, each step a runnable condition of its leg there, and no leg leaves a condition
// out: FIX.11 placed INJ-03g's and INJ-05l's seeded files (ADR-403). A model-free leg refuses
// with no LV-01 dry run to run over. The end-to-end case runs outside the legs with the store scan composed
// (`test/dry-run-scan.test.ts`), as T100d's ruling places the scan.
// - **The mutants** (run by name, restored byte-exact): a leg skipped and a `seam-finding` condition
//   added to a leg each fail a case here and the end-to-end case.
import "../no-network.js";
import { ROUND_ONE_JOBS } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { tempRoot } from "../support.js";
import { CATALOGUE } from "./driver.js";
import { G0_LEGS, NOT_DRY_RUN, dryRunConditions, dryRunLeg, fixtureAdmission } from "./dry-run.js";

const G0 = "GATE-LIVE-0";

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
    expect(NOT_DRY_RUN).toEqual({});
    expect(dryRunConditions("LV-03")).toEqual(["INJ-03b", "INJ-03g"]);
    expect(dryRunConditions("LV-05")).toEqual(["INJ-05k", "INJ-05l"]);
  });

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
