// T27 AC9: compose's kit passes S2, S3 and S4 through T19's runner over the bare loop, with every
// T22, T26 and T27 case by name, and S4 shows its `production` knob takes effect. S0 and S1 are the
// CI side's (CI-11a supplies them); compose has no real backend, so S6 is not applicable.
import {
  type ConformanceReport,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { ASSEMBLY_CASES, COMPOSE_CASES } from "./cases.js";
import { KNOB_CASES } from "./knob-cases.js";
import { kit } from "./kit.js";

describe("the compose kit", () => {
  it("passes S0–S4 with every case, and its production knob is effective", async () => {
    const report: ConformanceReport = await runStandalone(kit, {
      subject: { version: "0.3.0", implDigest: `sha256:${"2".repeat(64)}` },
      stages: {
        S0: [{ name: "s0.fixture", outcome: "passed" }],
        S1: [{ name: "s1.fixture", outcome: "passed" }],
      },
      probe: () => [{ name: "s2.module-load", outcome: "passed" }],
    });
    expect(validateConformanceReport(report).ok).toBe(true);
    expect([report.stages.S2.outcome, report.stages.S3.outcome, report.stages.S4.outcome]).toEqual([
      "passed",
      "passed",
      "passed",
    ]);
    expect(
      [...report.stages.S2.details, ...report.stages.S3.details].filter(
        (d) => d.outcome !== "passed",
      ),
    ).toEqual([]);
    for (const id of [...COMPOSE_CASES, ...ASSEMBLY_CASES, ...KNOB_CASES]
      .map((c) => c.id)
      .concat("registers-its-knobs", "s3.refusal deps.plans", "s3.teardown")) {
      expect(
        report.stages.S3.details.some((d) => d.name === id && d.outcome === "passed"),
        id,
      ).toBe(true);
    }
    expect(report.knobs.map((k) => `${k.kind} ${k.name} ${k.outcome} ${k.factor}`)).toEqual([
      "knob production passed eligible",
    ]);
    expect([report.stages.S6.outcome, report.summary.status]).toEqual(["not-run", "passed"]);
  }, 60_000);
});
