import "./no-network.js";
// T81a AC1 (REQ-KRN-700): the instructions kit passes S2 to S4 through T19's runner over the bare
// loop, with every case of T53, T80 and T81 by name, the configuration key and each seam refused at
// construction, and each knob and cap effective. S0 and S1 are the CI side's (CI-11a supplies them;
// krn-221 runs the kit there); `instructions` has no real backend, so S6 is not applicable.
import {
  type ConformanceReport,
  type RunOptions,
  type Scenario,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { INSTRUCTIONS_CASES } from "./cases.js";
import { kit } from "./kit.js";
import { SKILL_CASES } from "./skill-cases.js";
import { TRUST_CASES } from "./trust-cases.js";

const OPTIONS: RunOptions = {
  subject: { version: "0.2.1", implDigest: `sha256:${"8".repeat(64)}` },
  stages: {
    S0: [{ name: "s0.fixture", outcome: "passed" }],
    S1: [{ name: "s1.fixture", outcome: "passed" }],
  },
  probe: () => [{ name: "s2.module-load", outcome: "passed" }],
};
const OWED = [
  "s3.refusal config.generation",
  ...(kit.required?.seams ?? []).map((s) => `s3.refusal deps.${s}`),
  "s3.teardown",
  "s3.namespace-and-envelope",
];
const ids = (lists: readonly (readonly Scenario[])[]) => lists.flat().map((c) => c.id);
/** Each case id of `lists`, and each case every kit owes, that S3 did not pass by name. */
const unheld = (report: ConformanceReport, lists: readonly (readonly Scenario[])[]) =>
  [...ids(lists), ...OWED].filter(
    (id) => !report.stages.S3.details.some((d) => d.name === id && d.outcome === "passed"),
  );
const LISTS = [INSTRUCTIONS_CASES, TRUST_CASES, SKILL_CASES];

describe("the instructions kit", () => {
  it("passes S2 to S4 with every case by name, each required key and seam refused, and every knob and cap effective", async () => {
    const report = await runStandalone(kit, OPTIONS);
    expect(validateConformanceReport(report).ok).toBe(true);
    const failing = (["S2", "S3", "S4"] as const).flatMap((s) =>
      report.stages[s].details.filter((d) => d.outcome !== "passed").map((d) => `${s} ${d.name}`),
    );
    expect(failing).toEqual([]);
    expect(unheld(report, LISTS)).toEqual([]);
    expect(report.stages.S2.details.map((d) => d.name)).toEqual([
      "s2.plain-library",
      "s2.bare-loop",
      "s2.module-load",
    ]);
    expect(report.knobs.map((k) => `${k.kind} ${k.name} ${k.outcome}`).sort()).toEqual([
      "knob generation passed",
      "knob limits passed",
      ...[
        "bodyBytes",
        "depth",
        "entries",
        "files",
        "indexBytes",
        "reads",
        "resourceBytes",
        "sources",
        "treeBytes",
      ].map((k) => `limit limits.${k} passed`),
    ]);
    expect([report.stages.S6.outcome, report.summary.status]).toEqual(["not-run", "passed"]);
  }, 120_000);

  it("fails when a case module is dropped from S3's lists", async () => {
    // The kit with T80's module dropped, and the other cases stubbed to pass, so only the drop
    // shows.
    const { knobs: _knobs, limits: _limits, ...rest } = kit;
    const kept = [...INSTRUCTIONS_CASES, ...SKILL_CASES].map((c) => ({
      id: c.id,
      run: () => Promise.resolve([{ name: "stub", holds: true }]),
    }));
    const report = await runStandalone({ ...rest, scenarios: kept }, OPTIONS);
    expect(unheld(report, LISTS)).toEqual(TRUST_CASES.map((c) => c.id));
  }, 120_000);
});
