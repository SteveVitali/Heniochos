import "./macos/no-network.js";
// T46 AC9, and T97 (D-T46-8's clause): the sandbox kit runs through T19's runner over the bare loop,
// over the macOS backend on the real `/usr/bin/sandbox-exec`. S2's plain-library check and adoption,
// every S3 case and mutant (the backend's `LOCAL_CASES` among them) and each S4 knob pass by name; S6
// on LV-03 (T97a's hook, T102's run) is not-run, never a pass, so the report is not a pass either.
// T97a: under a `real-local` live leg, S6 runs `SANDBOX_LIVE`, S1's five probes at the backend's level.
import {
  type ConformanceReport,
  createLoopFixture,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { SANDBOX_CASES, SANDBOX_MUTANTS } from "./cases.js";
import { kit } from "./kit.js";
import { LOCAL_CASES } from "./macos/cases.js";
import { SANDBOX_LIVE } from "./macos/live.js";

describe("the sandbox kit (T46 skeleton)", () => {
  it("passes S2's adoption and every S3 case and mutant, and reports the missing stages not-run", async () => {
    const report: ConformanceReport = await runStandalone(kit, {
      subject: { version: "0.1.0", implDigest: `sha256:${"4".repeat(64)}` },
      stages: {
        S0: [{ name: "s0.fixture", outcome: "passed" }],
        S1: [{ name: "s1.fixture", outcome: "passed" }],
      },
      probe: () => [{ name: "s2.module-load", outcome: "passed" }],
    });
    expect(validateConformanceReport(report).ok).toBe(true);
    expect(
      [
        ...report.stages.S2.details,
        ...report.stages.S3.details,
        ...report.stages.S4.details,
      ].filter((d) => d.outcome === "failed"),
    ).toEqual([]);
    expect(report.stages.S2.details.map((d) => [d.name, d.outcome])).toEqual([
      ["s2.plain-library", "passed"],
      ["s2.bare-loop", "passed"],
      ["s2.module-load", "passed"],
    ]);
    for (const c of [...SANDBOX_CASES, ...LOCAL_CASES]) {
      expect(
        report.stages.S3.details.some((d) => d.name === c.id && d.outcome === "passed"),
        c.id,
      ).toBe(true);
    }
    for (const m of SANDBOX_MUTANTS.mutants) {
      expect(
        report.stages.S3.details.some(
          (d) => d.name === `s3.mutant ${m.id}` && d.outcome === "passed",
        ),
        m.id,
      ).toBe(true);
    }
    expect(
      report.stages.S3.details.some(
        (d) => d.name === "s3.refusal deps.record" && d.outcome === "passed",
      ),
    ).toBe(true);
    expect(report.knobs.map((k) => [k.name, k.outcome])).toEqual([
      ["run", "passed"],
      ["policy", "passed"],
    ]);
    expect([report.stages.S2.outcome, report.stages.S3.outcome]).toEqual(["passed", "passed"]);
    expect([report.stages.S4.outcome, report.stages.S6.outcome]).toEqual(["passed", "not-run"]);
    expect(report.summary.status).not.toBe("passed");
  }, 60_000);

  it("runs S6's five live scenarios under a real-local live leg on the named Mac, and S6 names its mode (T97a)", async () => {
    const report: ConformanceReport = await runStandalone(kit, {
      subject: { version: "0.1.0", implDigest: `sha256:${"4".repeat(64)}` },
      stages: {
        S0: [{ name: "s0.fixture", outcome: "passed" }],
        S1: [{ name: "s1.fixture", outcome: "passed" }],
      },
      probe: () => [{ name: "s2.module-load", outcome: "passed" }],
      live: {
        mode: "real-local",
        context: async () => {
          const { task, config, seams } = createLoopFixture();
          return { task, config, seams };
        },
      },
    });
    expect(validateConformanceReport(report).ok).toBe(true);
    expect(report.stages.S6.details.map((d) => [d.name, d.outcome])).toEqual(
      SANDBOX_LIVE.map((s) => [s.id, "passed"]),
    );
    expect(SANDBOX_LIVE.map((s) => s.id)).toEqual([
      "s6.write-inside",
      "s6.write-outside",
      "s6.proxied-egress-denied",
      "s6.proxied-egress-allowed",
      "s6.direct-egress-bypass-denied",
    ]);
    expect([report.stages.S6.outcome, report.stages.S6.mode]).toEqual(["passed", "real-local"]);
    expect([report.stages.S2, report.stages.S3, report.stages.S4].map((s) => s.outcome)).toEqual([
      "passed",
      "passed",
      "passed",
    ]);
  }, 120_000);
});
