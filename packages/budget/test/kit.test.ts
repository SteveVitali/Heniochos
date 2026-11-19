// T43 AC8 (and D-T34-1, D-T36-1): the budget kit passes S2, S3 and S4 through T19's runner over the
// bare loop. S3 lists T34's accounting cases and T36's meter cases beside T43's, each passing by name;
// S4 passes every configuration key's knob and every configured limit. S0 and S1 are the CI side's,
// supplied here as fixtures; S5 is C1, so the report's required stages are S0–S4.
import {
  type ConformanceReport,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { ACCOUNTING_CASES, METER_CASES } from "./cases.js";
import { GUARD_CASES } from "./guard-cases.js";
import { kit } from "./kit.js";
import { CONFIGURED_LIMITS } from "./limits.js";

describe("the budget kit", () => {
  it("passes S2, S3 and S4 over the bare loop, with T34's, T36's and T43's cases by name", async () => {
    const report: ConformanceReport = await runStandalone(kit, {
      subject: { version: "0.3.0", implDigest: `sha256:${"5".repeat(64)}` },
      stages: {
        S0: [{ name: "s0.fixture", outcome: "passed" }],
        S1: [{ name: "s1.fixture", outcome: "passed" }],
      },
      probe: () => [{ name: "s2.module-load", outcome: "passed" }],
    });
    expect(validateConformanceReport(report).ok).toBe(true);
    for (const s of ["S2", "S3", "S4"] as const) {
      expect(
        report.stages[s].details.filter((d) => d.outcome !== "passed"),
        s,
      ).toEqual([]);
    }
    expect(report.stages.S2.details.map((d) => d.name).sort()).toEqual([
      "s2.bare-loop",
      "s2.module-load",
      "s2.plain-library",
    ]);
    for (const c of [...ACCOUNTING_CASES, ...METER_CASES, ...GUARD_CASES]) {
      expect(
        report.stages.S3.details.some((d) => d.name === c.id && d.outcome === "passed"),
        c.id,
      ).toBe(true);
    }
    for (const r of [
      "config.policy",
      "config.run",
      "config.account",
      "config.principal",
      "deps.meter",
      "deps.sink",
      "deps.reader",
    ]) {
      expect(
        report.stages.S3.details.some(
          (d) => d.name === `s3.refusal ${r}` && d.outcome === "passed",
        ),
        r,
      ).toBe(true);
    }
    expect(
      report.knobs
        .filter((k) => k.kind === "knob")
        .map((k) => `${k.name} ${k.outcome}`)
        .sort(),
    ).toEqual(["account passed", "policy passed", "principal passed", "run passed"]);
    expect(
      report.knobs
        .filter((k) => k.kind === "limit")
        .map((k) => `${k.name} ${k.outcome}`)
        .sort(),
    ).toEqual(CONFIGURED_LIMITS.map((l) => `${l} passed`).sort());
    expect(report.summary.required).toEqual(["S0", "S1", "S2", "S3", "S4"]);
    expect(report.summary.status).toBe("passed");
  }, 120_000);
});
