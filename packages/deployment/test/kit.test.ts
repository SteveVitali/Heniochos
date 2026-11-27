// T85a AC1 (REQ-PLAT-325): the deployment kit passes S0–S4 through T19's runner over the bare loop.
// S2's plain-library check runs over T85's construction, and the bare loop completes with the adopter.
// S3's obligatory cases pass by name: the configuration key and each seam refused at construction,
// teardown, and the namespace and envelope scan. S4's one knob takes effect, and fails `knob-inert`
// when the construction ignores its key. S0 and S1 are the CI side's (CI-11a supplies them; krn-221
// runs the kit there); `platform` has no real backend, so S6 is not applicable. With the adopter's
// custody held not ready, S2's bare-loop case fails.
import {
  type ConformanceReport as Report,
  type RunOptions,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { HOME, adoptWith } from "./adopter.js";
import { type FakeDeployment, fakeDeployment } from "./fakes.js";
import { construct, kit, knobsFor } from "./kit.js";

const OPTIONS: RunOptions = {
  subject: { version: "0.1.0", implDigest: `sha256:${"5".repeat(64)}` },
  stages: {
    S0: [{ name: "s0.fixture", outcome: "passed" }],
    S1: [{ name: "s1.fixture", outcome: "passed" }],
  },
  probe: () => [{ name: "s2.module-load", outcome: "passed" }],
};
const STAGES = ["S0", "S1", "S2", "S3", "S4"] as const;
const SEAMS = kit.required?.seams ?? [];
const cases = (report: Report, stage: "S2" | "S3") =>
  report.stages[stage].details.map(
    (d) => `${d.name} ${d.outcome}${d.reason ? ` ${d.reason}` : ""}`,
  );
const knobs = (report: Report) =>
  report.knobs.map((k) => `${k.kind} ${k.name} ${k.outcome}${k.reason ? ` ${k.reason}` : ""}`);

describe("the deployment kit (T85a AC1)", () => {
  it("passes S0 to S4 with S2's checks, S3's obligatory cases and S4's knob, each by name", async () => {
    const report = await runStandalone(kit, OPTIONS);
    expect(validateConformanceReport(report).ok).toBe(true);
    expect(cases(report, "S2")).toEqual([
      "s2.plain-library passed",
      "s2.bare-loop passed",
      "s2.module-load passed",
    ]);
    expect(cases(report, "S3")).toEqual([
      "s3.refusal config.deployment passed",
      ...SEAMS.map((seam) => `s3.refusal deps.${seam} passed`),
      "s3.teardown passed",
      "s3.namespace-and-envelope passed",
    ]);
    expect(SEAMS).toEqual(["host", "custody", "store", "engine"]);
    expect(knobs(report)).toEqual(["knob deployment passed"]);
    expect(STAGES.map((s) => `${s} ${report.stages[s].outcome}`)).toEqual(
      STAGES.map((s) => `${s} passed`),
    );
    expect([report.stages.S6.outcome, report.summary.status]).toEqual(["not-run", "passed"]);
  }, 120_000);

  it("fails the knob as inert when the construction ignores its key", async () => {
    const pinned = kit.config?.deployment ?? "";
    const ignoring: typeof construct = (config, deps) =>
      construct({ ...config, deployment: pinned }, deps);
    const report = await runStandalone({ ...kit, knobs: knobsFor(ignoring) }, OPTIONS);
    expect(knobs(report)).toEqual(["knob deployment failed knob-inert"]);
    expect(report.summary.status).toBe("failed");
  }, 120_000);

  it("fails the bare-loop adoption while the adopter's custody is held not ready", async () => {
    const fakes: FakeDeployment[] = [];
    const notReady = () => {
      const fake = fakeDeployment({ home: HOME });
      fake.ready.custody = false;
      fakes.push(fake);
      return adoptWith(fake);
    };
    const report = await runStandalone({ ...kit, adopt: notReady }, OPTIONS);
    expect(cases(report, "S2")).toContain("s2.bare-loop failed adoption-threw");
    // No store or engine started behind a custody that never became ready.
    for (const fake of fakes) {
      expect(fake.log.filter((line) => line.endsWith(".start"))).toEqual(["custody.start"]);
    }
    expect(fakes.length).toBeGreaterThan(0);
  }, 120_000);
});
