// T46 AC9: the sandbox kit skeleton runs through T19's runner over the bare loop. S2's adoption and
// every S3 case and mutant pass by name; the stages this skeleton gives nothing for (S4, and S6 on
// LV-03) are not-run, never a pass, until T61 and T97, so the report is not a pass either.
import {
  type ConformanceReport,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { SANDBOX_CASES, SANDBOX_MUTANTS } from "./cases.js";
import { kit } from "./kit.js";

describe("the sandbox kit (T46 skeleton)", () => {
  it("passes S2's adoption and every S3 case and mutant, and reports the missing stages not-run", async () => {
    const report: ConformanceReport = await runStandalone(kit, {
      subject: { version: "0.1.0", implDigest: `sha256:${"4".repeat(64)}` },
      stages: {
        S0: [{ name: "s0.fixture", outcome: "passed" }],
        S1: [{ name: "s1.fixture", outcome: "passed" }],
      },
      probe: () => [{ name: "s2.module-load", outcome: "passed" }],
    });
    expect(validateConformanceReport(report).ok).toBe(true);
    expect(
      [...report.stages.S2.details, ...report.stages.S3.details].filter(
        (d) => d.outcome === "failed",
      ),
    ).toEqual([]);
    for (const c of SANDBOX_CASES) {
      expect(
        report.stages.S3.details.some((d) => d.name === c.id && d.outcome === "passed"),
        c.id,
      ).toBe(true);
    }
    for (const m of SANDBOX_MUTANTS.mutants) {
      expect(
        report.stages.S3.details.some(
          (d) => d.name === `s3.mutant ${m.id}` && d.outcome === "passed",
        ),
        m.id,
      ).toBe(true);
    }
    expect(
      report.stages.S3.details.some(
        (d) => d.name === "s3.refusal deps.record" && d.outcome === "passed",
      ),
    ).toBe(true);
    expect([report.stages.S2.outcome, report.stages.S3.outcome]).toEqual(["passed", "passed"]);
    expect([report.stages.S4.outcome, report.stages.S6.outcome]).toEqual(["not-run", "not-run"]);
    expect(report.summary.status).not.toBe("passed");
  }, 60_000);
});
