// T34 deliverable 8: the budget kit's T34 slice runs through T19's runner over the bare loop. S2's
// adoption passes; the stages this slice gives nothing for (construction, S3's cases, S4, S6) are
// not-run, never a pass, until T36 and T43 land, so the report is not a pass either.
import { type ConformanceReport, runStandalone, validateConformanceReport } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { kit } from "./kit.js";

describe("the budget kit (T34 slice)", () => {
  it("passes S2's adoption over the bare loop and reports the missing stages not-run", async () => {
    const report: ConformanceReport = await runStandalone(kit, { subject: { version: "0.1.0", implDigest: `sha256:${"5".repeat(64)}` }, stages: { S0: [{ name: "s0.fixture", outcome: "passed" }], S1: [{ name: "s1.fixture", outcome: "passed" }] }, probe: () => [{ name: "s2.module-load", outcome: "passed" }] });
    expect(validateConformanceReport(report).ok).toBe(true);
    expect(report.stages.S2.details.filter((d) => d.outcome === "failed")).toEqual([]);
    expect(report.stages.S2.details.some((d) => d.name === "s2.bare-loop" && d.outcome === "passed")).toBe(true);
    expect(report.stages.S3.outcome).not.toBe("passed");
    expect(report.summary.status).not.toBe("passed");
  }, 60_000);
});
