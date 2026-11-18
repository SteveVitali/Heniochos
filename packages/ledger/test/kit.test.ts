// T21 AC9, T23 and T24: the ledger's kit cases hold over the real registry, its construction refuses a
// missing store, its adoption commits the bare loop's groups through a run writer, the store
// conformance suite holds as a scenario over the memory store and over SQLite, and S4 runs both knobs
// and the per-group limit. S0 and S1 are the CI side's; S6 is a live leg the live-leg tickets run
// through the live hook, so here the report is blocked, never passed.
import { type ConformanceReport, runStandalone, validateConformanceReport } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { LEDGER_CASES, kit } from "./kit.js";

describe("the ledger kit", () => {
  it("passes S2, S3 and S4 over the bare loop, and stays blocked on S6 until a live leg runs it", async () => {
    const report: ConformanceReport = await runStandalone(kit, { subject: { version: "0.3.0", implDigest: `sha256:${"1".repeat(64)}` }, stages: { S0: [{ name: "s0.fixture", outcome: "passed" }], S1: [{ name: "s1.fixture", outcome: "passed" }] }, probe: () => [{ name: "s2.module-load", outcome: "passed" }] });
    expect(validateConformanceReport(report).ok).toBe(true);
    expect([report.stages.S2.outcome, report.stages.S3.outcome, report.stages.S4.outcome]).toEqual(["passed", "passed", "passed"]);
    expect(report.stages.S3.details.filter((d) => d.outcome !== "passed")).toEqual([]);
    for (const c of [...LEDGER_CASES.map((x) => x.id), "s3.refusal deps.store"]) expect(report.stages.S3.details.some((d) => d.name.startsWith(c) && d.outcome === "passed"), c).toBe(true);
    // The one suite, over the memory store and over SQLite, each its own passing scenario.
    for (const c of ["passes-the-store-conformance-suite", "passes-the-store-conformance-suite-on-sqlite"]) expect(report.stages.S3.details.some((d) => d.name === c && d.outcome === "passed"), c).toBe(true);
    expect(report.knobs.map((k) => `${k.kind} ${k.name} ${k.outcome}`).sort()).toEqual(["knob extensions passed", "knob workers passed", "limit maxEventsPerGroup passed"]);
    expect([report.stages.S6.outcome, report.summary.status]).toEqual(["not-run", "blocked"]);
  }, 30_000);
});
