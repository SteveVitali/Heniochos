// T89 AC7's kit half (REQ-KRN-628 and -632 as T89's parts; REQ-KRN-616, -619, -630): the verify kit
// passes S0–S4 through T19's runner over the bare loop, each case by name. S2's plain-library check runs
// over the construction, and the bare loop completes with the gate on its finish. S3 holds the typed
// refusals of a configuration without `task` and of deps without each seam, teardown, and every case of
// `VERIFY_CASES`, the `sandboxed-exec` path among them. S4's key takes effect and each bound trips at its
// boundary, and each fails when the construction ignores it. S0 and S1 are the CI side's (CI-11a supplies
// them; krn-221 runs the kit there); the part has no real backend, so S6 is not applicable.
import {
  type ConformanceReport as Report,
  type RunOptions,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { VERIFY_CASES } from "./cases.js";
import { type VerifyKitConfig, construct, kit, knobsFor, limitsFor } from "./kit.js";

const OPTIONS: RunOptions = {
  subject: { version: "0.3.0", implDigest: `sha256:${"9".repeat(64)}` },
  stages: {
    S0: [{ name: "s0.fixture", outcome: "passed" }],
    S1: [{ name: "s1.fixture", outcome: "passed" }],
  },
  probe: () => [{ name: "s2.module-load", outcome: "passed" }],
};
const STAGES = ["S0", "S1", "S2", "S3", "S4"] as const;
const cases = (report: Report, stage: "S2" | "S3") =>
  report.stages[stage].details.map(
    (d) => `${d.name} ${d.outcome}${d.reason ? ` ${d.reason}` : ""}`,
  );
const knobs = (report: Report) =>
  report.knobs.map((k) => `${k.kind} ${k.name} ${k.outcome}${k.reason ? ` ${k.reason}` : ""}`);

describe("the verify kit (T89 AC7)", () => {
  it("passes S0 to S4 with S2's checks, S3's cases and S4's key and bounds, each by name", async () => {
    const report = await runStandalone(kit, OPTIONS);
    expect(validateConformanceReport(report).ok).toBe(true);
    expect(cases(report, "S2")).toEqual([
      "s2.plain-library passed",
      "s2.bare-loop passed",
      "s2.module-load passed",
    ]);
    expect(cases(report, "S3")).toEqual([
      "s3.refusal config.task passed",
      "s3.refusal deps.run passed",
      "s3.refusal deps.snapshot passed",
      "s3.refusal deps.validator passed",
      "s3.teardown passed",
      ...VERIFY_CASES.map((c) => `${c.id} passed`),
      "s3.namespace-and-envelope passed",
    ]);
    expect(cases(report, "S3")).toContain("verify.sandboxed-exec.path passed");
    expect(knobs(report)).toEqual([
      "knob task passed",
      "limit attempts passed",
      "limit deadlineMs passed",
    ]);
    expect(STAGES.map((s) => `${s} ${report.stages[s].outcome}`)).toEqual(
      STAGES.map((s) => `${s} passed`),
    );
    expect([report.stages.S6.outcome, report.summary.status]).toEqual(["not-run", "passed"]);
  }, 120_000);

  it("fails the key as inert and each bound as never firing when the construction ignores it", async () => {
    const pinned = kit.config as VerifyKitConfig;
    const expected: Record<keyof VerifyKitConfig, string> = {
      task: "knob task failed knob-inert",
      attempts: "limit attempts failed limit-never-fires",
      deadlineMs: "limit deadlineMs failed limit-never-fires",
    };
    for (const key of ["task", "attempts", "deadlineMs"] as const) {
      const ignoring: typeof construct = (config, deps) =>
        construct({ ...config, [key]: pinned[key] }, deps);
      const report = await runStandalone(
        { ...kit, knobs: knobsFor(ignoring), limits: limitsFor(ignoring) },
        OPTIONS,
      );
      expect(knobs(report).filter((k) => k.includes(` ${key} `))).toEqual([expected[key]]);
    }
  }, 120_000);

  it("fails S2 when the loop's finish is not allowed, and S3 when a case's check fails", async () => {
    const [first] = VERIFY_CASES;
    const broken = {
      id: first?.id ?? "verify.case",
      run: async () => [{ name: "a check that does not hold", holds: false }],
    };
    const failing = await runStandalone(
      { ...kit, scenarios: [broken, ...VERIFY_CASES.slice(1)] },
      OPTIONS,
    );
    expect(cases(failing, "S3")).toContain(`${broken.id} failed scenario-assertion-failed`);
    const refusing = await runStandalone(
      {
        ...kit,
        adopt: async (seams) => {
          const adoption = await kit.adopt?.(seams);
          return {
            ...adoption,
            attach: {
              ...adoption?.attach,
              afterModel: async () => {
                throw new Error("the finish was not allowed");
              },
            },
          };
        },
      },
      OPTIONS,
    );
    expect(cases(refusing, "S2")).toContain("s2.bare-loop failed adoption-threw");
  }, 120_000);
});
