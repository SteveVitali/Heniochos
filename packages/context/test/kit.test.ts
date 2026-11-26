import "./no-network.js";
// T76 AC6 and AC7: the context kit passes S0–S4 through T19's runner over the bare loop, with every
// T52, T66, T67, T75, T75a and T76 case by name, STATE-PRES-1's grid at S3, each required key and seam
// refused at construction, and every configuration key's knob effective. S0 and S1 are the CI side's
// (CI-11a supplies them; krn-221 runs the kit there); context has no real backend, so S6 is not
// applicable. The kit imports no kernel (its S1 rule is held in state.test.ts's closure check).
import {
  type ConformanceReport,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { kit } from "./kit.js";

describe("the context kit", () => {
  it("passes S0–S4 with every case, STATE-PRES-1 at S3, and each configuration key takes effect", async () => {
    const report: ConformanceReport = await runStandalone(kit, {
      subject: { version: "0.6.0", implDigest: `sha256:${"7".repeat(64)}` },
      stages: {
        S0: [{ name: "s0.fixture", outcome: "passed" }],
        S1: [{ name: "s1.fixture", outcome: "passed" }],
      },
      probe: () => [{ name: "s2.module-load", outcome: "passed" }],
    });
    expect(validateConformanceReport(report).ok).toBe(true);
    const failing = (["S2", "S3", "S4"] as const).flatMap((s) =>
      report.stages[s].details.filter((d) => d.outcome !== "passed").map((d) => `${s} ${d.name}`),
    );
    expect(failing).toEqual([]);
    for (const id of (kit.scenarios ?? [])
      .map((c) => c.id)
      .concat(
        "state-pres.grid summarize-oldest/evict",
        "state-pres.grid summarize-oldest/summarise",
        "s3.refusal config.window",
        "s3.refusal deps.content",
        "s3.refusal deps.capture",
        "s3.refusal deps.counter",
        "s3.teardown",
      )) {
      expect(
        report.stages.S3.details.some((d) => d.name === id && d.outcome === "passed"),
        id,
      ).toBe(true);
    }
    expect(report.knobs.map((k) => `${k.name} ${k.outcome}`).sort()).toEqual([
      "block passed",
      "limits passed",
      "window passed",
    ]);
    expect([report.stages.S6.outcome, report.summary.status]).toEqual(["not-run", "passed"]);
  }, 600_000); // ADR-271 (addendum 15): measured at 343,692 ms under load, past its 300 s bound
});
