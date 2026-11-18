// T35 deliverable 7: the model kit's T35 slice runs through T19's runner over the bare loop. S2's
// adoption passes; the stages this slice gives nothing for (construction, S3's cases, S4, S6) are
// not-run, never a pass, until T44 and T45 land, so the report is not a pass either.
import "./no-network.js";
import { type ConformanceReport, runStandalone, validateConformanceReport } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { kit } from "./kit.js";

describe("the model kit (T35 slice)", () => {
  it("passes S2's adoption over the bare loop and reports the missing stages not-run", async () => {
    const report: ConformanceReport = await runStandalone(kit, { subject: { version: "0.1.0", implDigest: `sha256:${"6".repeat(64)}` }, stages: { S0: [{ name: "s0.fixture", outcome: "passed" }], S1: [{ name: "s1.fixture", outcome: "passed" }] }, probe: () => [{ name: "s2.module-load", outcome: "passed" }] });
    expect(validateConformanceReport(report).ok).toBe(true);
    expect(report.stages.S2.details.filter((d) => d.outcome === "failed")).toEqual([]);
    expect(report.stages.S2.details.some((d) => d.name === "s2.bare-loop" && d.outcome === "passed")).toBe(true);
    expect(report.stages.S3.outcome).not.toBe("passed");
    expect(report.summary.status).not.toBe("passed");
  }, 60_000);
});
