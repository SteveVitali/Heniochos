// T28 deliverable 5: the effects kit's T28 slice runs through T19's runner over the bare loop. S2's
// adoption and S3's cases pass by name; the stages this slice gives nothing for (construction, S4, S6)
// are not-run, never a pass, until T37 and T73 land, so the report is not a pass either.
import {
  type ConformanceReport,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { EFFECTS_CASES } from "./cases.js";
import { kit } from "./kit.js";

describe("the effects kit (T28 slice)", () => {
  it("passes S2's adoption and every S3 case, and reports the missing stages not-run", async () => {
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
    for (const c of EFFECTS_CASES) {
      expect(
        report.stages.S3.details.some((d) => d.name === c.id && d.outcome === "passed"),
        c.id,
      ).toBe(true);
    }
    expect(report.stages.S3.outcome).toBe("passed");
    expect(report.summary.status).not.toBe("passed");
  }, 60_000);
});
