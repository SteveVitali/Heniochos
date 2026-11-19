// T29 deliverable 6 and T30 deliverable 5: the authority kit's T29 and T30 slices run through T19's runner over the bare loop. S2's
// adoption, S3's floor case and every case pass by name, the parser admission sets among them; the stages
// this slice gives nothing for (S4, S6) are not-run, never a pass, until T74 lands, so the report is not a
// pass either.
import {
  type ConformanceReport,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { AUTHORITY_CASES, PARSER_ADMISSION_SCENARIOS, RUNTIME_INPUTS } from "./cases.js";
import { kit } from "./kit.js";

describe("the authority kit (T29 slice)", () => {
  it("passes S2's adoption, the floor case and every S3 case, and reports the missing stages not-run", async () => {
    const report: ConformanceReport = await runStandalone(kit, {
      subject: { version: "0.1.0", implDigest: `sha256:${"5".repeat(64)}` },
      stages: {
        S0: [{ name: "s0.fixture", outcome: "passed" }],
        S1: [{ name: "s1.fixture", outcome: "passed" }],
      },
      probe: () => [{ name: "s2.module-load", outcome: "passed" }],
    });
    expect(validateConformanceReport(report).ok).toBe(true);
    expect(
      [...report.stages.S2.details, ...report.stages.S3.details].filter(
        (d) => d.outcome === "failed",
      ),
    ).toEqual([]);
    for (const c of AUTHORITY_CASES) {
      expect(
        report.stages.S3.details.some((d) => d.name === c.id && d.outcome === "passed"),
        c.id,
      ).toBe(true);
    }
    for (const id of PARSER_ADMISSION_SCENARIOS) {
      expect(
        AUTHORITY_CASES.some((c) => c.id === id),
        id,
      ).toBe(true);
    }
    const floor = report.stages.S3.details.filter((d) => d.name.startsWith("s3.floor "));
    expect(floor.map((d) => d.name.slice("s3.floor ".length))).toEqual(
      RUNTIME_INPUTS.map((i) => i.name),
    );
    expect(floor.every((d) => d.outcome === "passed")).toBe(true);
    expect(
      ["prompt content", "tool output", "a mode switch"].every((n) =>
        floor.some((d) => d.name === `s3.floor ${n}`),
      ),
    ).toBe(true);
    expect([report.stages.S2.outcome, report.stages.S3.outcome]).toEqual(["passed", "passed"]);
    expect(report.summary.status).not.toBe("passed");
  }, 60_000);
});
