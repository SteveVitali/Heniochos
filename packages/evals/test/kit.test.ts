// T86 deliverable 7 (ADR-281) and T92 (ADR-291): the partial evals kit through T19's runner. S3 passes
// with the construction's refusals and every kit-ready case by name, T86's, T91's and T92's; S2 and
// S4 are T92a's and read skipped, and S6 (LV-01) blocked, so the report reads blocked: never passed,
// never failed (T21's partial-kit rule).
import { runStandalone, validateConformanceReport } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { SCENARIOS, kit } from "./kit.js";

describe("the partial evals kit (T86 deliverable 7; T92)", () => {
  it("passes S3 by name and reads blocked, with S2 and S4 skipped and S6 blocked", async () => {
    const report = await runStandalone(kit, {
      subject: { version: "0.1.0", implDigest: `sha256:${"8".repeat(64)}` },
      stages: {
        S0: [{ name: "s0.fixture", outcome: "passed" }],
        S1: [{ name: "s1.fixture", outcome: "passed" }],
      },
    });
    expect(validateConformanceReport(report).ok).toBe(true);
    expect(
      report.stages.S3.details.map(
        (d) => `${d.name} ${d.outcome}${d.reason ? ` ${d.reason}` : ""}`,
      ),
    ).toEqual([
      "s3.refusal config.declarations passed",
      "s3.refusal deps.reader passed",
      "s3.refusal deps.sink passed",
      ...SCENARIOS.map((c) => `${c.id} passed`),
      "s3.namespace-and-envelope passed",
    ]);
    expect(
      ["S2", "S4", "S6"].map((s) => {
        const st = report.stages[s as "S2"];
        return `${s} ${st.outcome} ${st.notRun ?? ""} ${st.reason ?? ""}`;
      }),
    ).toEqual([
      "S2 not-run skipped stage-not-in-kit",
      "S4 not-run skipped stage-not-in-kit",
      "S6 not-run blocked live-leg-not-run",
    ]);
    expect(report.summary.status).toBe("blocked");
  }, 120_000);
});
