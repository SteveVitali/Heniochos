// T73 AC4 (REQ-RUN-360, REQ-RUN-306) and D-T28-3: the effects kit through T19's runner over the bare
// loop. S2 adopts the hand-rolled `ledger` and `effects` loop; S3 runs every case the earlier slices
// handed the kit, T28's ledger cases over the memory and SQLite stores, the crash matrix and its
// mutants; S4 proves each configuration key, `maxAttempts` among them. S0 and S1 and S2's module-load
// probe are CI-11a's (`krn-221.conformance-kits`); here they are supplied, so the report passes only on
// what this process runs.
import {
  type ConformanceReport,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { kit } from "./kit.js";

describe("the effects kit (T73)", () => {
  it("passes S0 to S4: the hand-rolled adoption, every case, the crash matrix, its mutants and every knob", async () => {
    const report: ConformanceReport = await runStandalone(kit, {
      subject: { version: "0.5.1", implDigest: `sha256:${"4".repeat(64)}` },
      stages: {
        S0: [{ name: "s0.fixture", outcome: "passed" }],
        S1: [{ name: "s1.fixture", outcome: "passed" }],
      },
      probe: () => [{ name: "s2.module-load", outcome: "passed" }],
    });
    expect(validateConformanceReport(report).ok).toBe(true);
    const failing = (["S2", "S3", "S4"] as const).flatMap((s) =>
      report.stages[s].details.filter((d) => d.outcome !== "passed").map((d) => `${s} ${d.name}`),
    );
    expect(failing).toEqual([]);
    for (const s of ["S2", "S3", "S4"] as const) {
      expect(report.stages[s].outcome, s).toBe("passed");
    }
    expect(report.knobs.map((k) => [k.name, k.outcome])).toEqual(
      Object.keys(kit.config ?? {}).map((k) => [k, "passed"]),
    );
    for (const id of ["s2.plain-library", "s2.bare-loop", "s3.teardown", "s3.mutant original"]) {
      expect(
        [...report.stages.S2.details, ...report.stages.S3.details].some((d) => d.name === id),
        id,
      ).toBe(true);
    }
    expect(report.summary.status).toBe("passed");
  }, 300_000);
});
