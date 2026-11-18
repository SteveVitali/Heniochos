// AC9: the ledger's kit cases hold over the real registry, its construction refuses a missing
// producer, conversation or sink, and its adoption runs the bare loop with every append validated.
// S0 and S1 are the CI side's; S6 needs the disk store (T24), so the report is blocked, never passed.
import { type ConformanceReport, runStandalone, validateConformanceReport } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { LEDGER_CASES, kit } from "./kit.js";

describe("the ledger kit (AC9)", () => {
  it("passes S2 and S3 over the bare loop, and stays blocked on S6 until a live leg runs it", async () => {
    const report: ConformanceReport = await runStandalone(kit, { subject: { version: "0.1.0", implDigest: `sha256:${"1".repeat(64)}` }, stages: { S0: [{ name: "s0.fixture", outcome: "passed" }], S1: [{ name: "s1.fixture", outcome: "passed" }] }, probe: () => [{ name: "s2.module-load", outcome: "passed" }] });
    expect(validateConformanceReport(report).ok).toBe(true);
    expect([report.stages.S2.outcome, report.stages.S3.outcome]).toEqual(["passed", "passed"]);
    expect(report.stages.S3.details.filter((d) => d.outcome !== "passed")).toEqual([]);
    for (const c of LEDGER_CASES) expect(report.stages.S3.details.some((d) => d.name.startsWith(c.id) && d.outcome === "passed"), c.id).toBe(true);
    expect([report.stages.S6.outcome, report.summary.status]).toEqual(["not-run", "blocked"]);
  }, 20_000);
});
