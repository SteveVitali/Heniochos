// T27 AC6, AC7 and AC9: the documents kit, over documents-yaml, passes S2, S3 and S4 through T19's
// runner over the bare loop, with every case by name; S4 shows each cap fires at its boundary and the
// deadline takes effect. S0 and S1 are the CI side's (CI-11a supplies them); there is no real backend,
// so S6 is not applicable.
import {
  type ConformanceReport,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { DOCUMENTS_CASES } from "./cases.js";
import { kit } from "./kit.js";

describe("the documents kit (documents-yaml)", () => {
  it("every case holds by name", async () => {
    for (const c of DOCUMENTS_CASES) {
      for (const r of await c.run(undefined as never)) {
        expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
      }
    }
  }, 60_000);

  it("passes S0–S4, its caps fire at their boundaries and its deadline takes effect", async () => {
    const report: ConformanceReport = await runStandalone(kit, {
      subject: { version: "0.1.0", implDigest: `sha256:${"3".repeat(64)}` },
      stages: {
        S0: [{ name: "s0.fixture", outcome: "passed" }],
        S1: [{ name: "s1.fixture", outcome: "passed" }],
      },
      probe: () => [{ name: "s2.module-load", outcome: "passed" }],
    });
    expect(validateConformanceReport(report).ok).toBe(true);
    expect(
      [...report.stages.S2.details, ...report.stages.S3.details].filter(
        (d) => d.outcome !== "passed",
      ),
    ).toEqual([]);
    expect([report.stages.S2.outcome, report.stages.S3.outcome, report.stages.S4.outcome]).toEqual([
      "passed",
      "passed",
      "passed",
    ]);
    for (const id of [
      ...DOCUMENTS_CASES.map((c) => c.id),
      "runs-an-effect-test-for-every-knob",
      "s3.refusal config.maxBytes",
      "s3.refusal config.deadlineMs",
      "s3.teardown",
    ]) {
      expect(
        report.stages.S3.details.some((d) => d.name === id && d.outcome === "passed"),
        id,
      ).toBe(true);
    }
    expect(report.knobs.map((k) => `${k.kind} ${k.name} ${k.outcome}`).sort()).toEqual([
      "knob deadlineMs passed",
      "limit maxBytes passed",
      "limit maxDepth passed",
      "limit maxNodes passed",
    ]);
    expect([report.stages.S6.outcome, report.summary.status]).toEqual(["not-run", "passed"]);
  }, 120_000);
});
