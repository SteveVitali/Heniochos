// T88 AC5, AC2 and AC3 (REQ-DX-111, REQ-KRN-110, REQ-KRN-107): the strategies kit passes S0–S4 through
// T19's runner over the bare loop, each case by name. S2's plain-library check runs over the selection,
// and the bare loop completes with `tool-loop` attached. S3 holds the refusal of a configuration with no
// `strategy`, teardown, one scenario per published fixture with every directive checked, and the
// interpreter checklist. S4's three keys take effect, and each fails `knob-inert` when the construction
// ignores it. S0 and S1 are the CI side's (CI-11a supplies them; krn-221 runs the kit there); the part
// has no real backend, so S6 is not applicable. A strategy that decides out of turn fails S2.
import { knobParity } from "@heniochos/contracts/compose";
import type { ControlStrategy } from "@heniochos/contracts/harness";
import { STRATEGIES, knobRegistration, toolLoop } from "@heniochos/strategies";
import {
  type ConformanceReport as Report,
  type RunOptions,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { adoptStrategy } from "./adopter.js";
import { FIXTURES } from "./fixtures/strategies.fixture.js";
import { type StrategiesConfig, construct, kit, knobsFor, scenariosFor } from "./kit.js";
import type { StrategyFixture } from "./support.js";

const OPTIONS: RunOptions = {
  subject: { version: "0.1.0", implDigest: `sha256:${"8".repeat(64)}` },
  stages: {
    S0: [{ name: "s0.fixture", outcome: "passed" }],
    S1: [{ name: "s1.fixture", outcome: "passed" }],
  },
  probe: () => [{ name: "s2.module-load", outcome: "passed" }],
};
const STAGES = ["S0", "S1", "S2", "S3", "S4"] as const;
const STOPPED = { stop: "end_turn", proposed: 0, truncated: false } as const;
const cases = (report: Report, stage: "S2" | "S3") =>
  report.stages[stage].details.map(
    (d) => `${d.name} ${d.outcome}${d.reason ? ` ${d.reason}` : ""}`,
  );
const knobs = (report: Report) =>
  report.knobs.map((k) => `${k.kind} ${k.name} ${k.outcome}${k.reason ? ` ${k.reason}` : ""}`);

describe("the strategies kit (T88 AC5)", () => {
  it("passes S0 to S4 with S2's checks, S3's cases and S4's keys, each by name", async () => {
    const report = await runStandalone(kit, OPTIONS);
    expect(validateConformanceReport(report).ok).toBe(true);
    expect(cases(report, "S2")).toEqual([
      "s2.plain-library passed",
      "s2.bare-loop passed",
      "s2.module-load passed",
    ]);
    expect(cases(report, "S3")).toEqual([
      "s3.refusal config.strategy passed",
      "s3.teardown passed",
      ...FIXTURES.map((f) => `strategies.fixture ${f.id} passed`),
      "strategies.interpreter-checklist passed",
      "s3.namespace-and-envelope passed",
    ]);
    expect(knobs(report)).toEqual([
      "knob strategy passed",
      "knob onFinal passed",
      "knob maxRounds passed",
    ]);
    expect(STAGES.map((s) => `${s} ${report.stages[s].outcome}`)).toEqual(
      STAGES.map((s) => `${s} passed`),
    );
    expect([report.stages.S6.outcome, report.summary.status]).toEqual(["not-run", "passed"]);
  }, 120_000);

  it("fails each key as inert when the construction ignores it", async () => {
    const pinned = kit.config as StrategiesConfig;
    for (const key of ["strategy", "onFinal", "maxRounds"] as const) {
      const ignoring: typeof construct = (config, deps) =>
        construct({ ...config, [key]: pinned[key] }, deps);
      const report = await runStandalone({ ...kit, knobs: knobsFor(ignoring) }, OPTIONS);
      expect(knobs(report).filter((k) => k.includes(` ${key} `))).toEqual([
        `knob ${key} failed knob-inert`,
      ]);
    }
  }, 120_000);

  it("fails a fixture whose directive differs, and the bare loop under a strategy that decides out of turn", async () => {
    const [first] = FIXTURES;
    const steps = [...(first?.steps ?? [])];
    steps.splice(-1, 1, { observe: { last: STOPPED }, expect: { kind: "yield_turn" } });
    const wrong = { ...(first as StrategyFixture), steps };
    const failing = await runStandalone({ ...kit, scenarios: scenariosFor([wrong]) }, OPTIONS);
    expect(cases(failing, "S3")).toContain(
      `strategies.fixture ${wrong.id} failed scenario-assertion-failed`,
    );
    // A tool-loop that finishes where the loop dispatches: S2's bare loop fails.
    const early: ControlStrategy<unknown> = {
      ...(toolLoop as ControlStrategy<unknown>),
      decide: (s, o) =>
        o.last ? { kind: "finish", reason: "answered" } : toolLoop.decide(s as never, o),
    };
    const selected = { strategy: early, binding: { id: toolLoop.id, version: "0.1.0", knobs: {} } };
    const report = await runStandalone(
      { ...kit, adopt: (seams) => adoptStrategy(selected, seams) },
      OPTIONS,
    );
    expect(cases(report, "S2")).toContain("s2.bare-loop failed adoption-threw");
  }, 120_000);

  it("registers a reader for every declared knob, each with an effect test the kit runs (AC3)", () => {
    const run = new Set(kit.knobs?.map((k) => k.name));
    for (const s of STRATEGIES) {
      const registration = knobRegistration(s);
      expect(knobParity({ ...registration, effectTests: [...run] }), s.id).toEqual([]);
      expect(
        s.knobs.every((k) => run.has(k.effectTest)),
        s.id,
      ).toBe(true);
    }
  });
});
