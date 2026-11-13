// T32 deliverable 6: the keystore kit's T32 slice runs through T19's runner over the bare loop. S2's
// adoption and every S3 case pass by name; the stages this slice gives nothing for (S4, and S6 on
// LV-08) are not-run, never a pass, until T50 and the LV-08 leg, so the report is not a pass either.
import { type ConformanceReport, runStandalone, validateConformanceReport } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { KEYSTORE_CASES } from "./cases.js";
import { kit } from "./kit.js";

describe("the keystore kit (T32 slice)", () => {
  it("passes S2's adoption and every S3 case, and reports the missing stages not-run", async () => {
    const report: ConformanceReport = await runStandalone(kit, { subject: { version: "0.1.0", implDigest: `sha256:${"6".repeat(64)}` }, stages: { S0: [{ name: "s0.fixture", outcome: "passed" }], S1: [{ name: "s1.fixture", outcome: "passed" }] }, probe: () => [{ name: "s2.module-load", outcome: "passed" }] });
    expect(validateConformanceReport(report).ok).toBe(true);
    expect([...report.stages.S2.details, ...report.stages.S3.details].filter((d) => d.outcome === "failed")).toEqual([]);
    for (const c of KEYSTORE_CASES) expect(report.stages.S3.details.some((d) => d.name === c.id && d.outcome === "passed"), c.id).toBe(true);
    expect([report.stages.S2.outcome, report.stages.S3.outcome]).toEqual(["passed", "passed"]);
    expect(report.stages.S6.outcome).not.toBe("passed");
    expect(report.summary.status).not.toBe("passed");
  }, 60_000);
});
