import "./no-network.js";
// T69 AC6: the tools kit passes S0–S4 through T19's runner over the bare loop, with every T54, T68 and
// T69 case by name, each required key and seam refused at construction, and every configuration key's
// knob effective. S0 and S1 are the CI side's (CI-11a supplies them; krn-221 runs the kit there); tools
// has no real backend, so S6 is not applicable.
import {
  type ConformanceReport,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { TOOLS_CASES } from "./cases.js";
import { CODING_CASES } from "./coding.js";
import { kit } from "./kit.js";
import { PIPELINE_CASES } from "./pipeline.js";

describe("the tools kit", () => {
  it("passes S0–S4 with every case, and each configuration key takes effect", async () => {
    const report: ConformanceReport = await runStandalone(kit, {
      subject: { version: "0.3.0", implDigest: `sha256:${"6".repeat(64)}` },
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
    for (const id of [...TOOLS_CASES, ...PIPELINE_CASES, ...CODING_CASES]
      .map((c) => c.id)
      .concat(
        "s3.refusal config.root",
        "s3.refusal config.fence",
        "s3.refusal deps.spill",
        "s3.teardown",
      )) {
      expect(
        report.stages.S3.details.some((d) => d.name === id && d.outcome === "passed"),
        id,
      ).toBe(true);
    }
    expect(report.knobs.map((k) => `${k.name} ${k.outcome}`).sort()).toEqual([
      "environment passed",
      "fence passed",
      "output passed",
      "root passed",
    ]);
    expect([report.stages.S6.outcome, report.summary.status]).toEqual(["not-run", "passed"]);
  }, 120_000);
});
