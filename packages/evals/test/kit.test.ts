// T92a deliverables 1 and 2 (T92 AC4, moved; REQ-ARCH-1501, REQ-EVAL-501; ADR-292): the full evals kit
// through T19's runner over the bare loop, each case by name. S2's plain-library check runs over the
// local-task runner's construction, and the bare loop completes with the runner adopted. S3 holds the
// runner's refusals, the `re-run` policy case, teardown, T86's construction refusals and every
// kit-ready case of T86, T91 and T92. S4's six keys take effect, and each fails `knob-inert` when the
// construction ignores it. S6 is required (the sandboxed verifier) and reads not-run without the LV-01
// hook, so the report reads blocked, never passed. The adoption fails the bare loop when its own checks
// are broken, and the `lv01.` scenario holds over a stand-in context only while it scores apart from
// the subject. S0 and S1 are the CI side's (CI-11a supplies them; krn-221 runs the kit there).
import type { JsonObject, OutcomeRecord } from "@heniochos/contracts";
import type { Scorer } from "@heniochos/contracts/measurement";
import { MEASUREMENT_SCHEMAS, REWARD_FILE_KIND, declarationDigest } from "@heniochos/evals";
import {
  type KitContext,
  type ConformanceReport as Report,
  type RunOptions,
  createLoopFixture,
  runStandalone,
  validateConformanceReport,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { adoptWith } from "./adopter.js";
import { type Construct, LIVE, SCENARIOS, construct, declaredFor, kit, knobsFor } from "./kit.js";
import { CONFIG } from "./runner-support.js";

const OPTIONS: RunOptions = {
  subject: { version: "0.2.1", implDigest: `sha256:${"8".repeat(64)}` },
  stages: {
    S0: [{ name: "s0.fixture", outcome: "passed" }],
    S1: [{ name: "s1.fixture", outcome: "passed" }],
  },
  probe: () => [{ name: "s2.module-load", outcome: "passed" }],
};
const KEYS = ["runner", "experiment", "cell", "replicates", "definition", "principal"] as const;
const SEAMS = ["engine", "credential", "reader", "wake", "datasets", "open", "verifier", "seams"];
const STAGES = ["S0", "S1", "S2", "S3", "S4"] as const;
const cases = (report: Report, stage: "S2" | "S3" | "S6") =>
  report.stages[stage].details.map(
    (d) => `${d.name} ${d.outcome}${d.reason ? ` ${d.reason}` : ""}`,
  );
const knobs = (report: Report) =>
  report.knobs.map((k) => `${k.kind} ${k.name} ${k.outcome}${k.reason ? ` ${k.reason}` : ""}`);

/** A stand-in live context: the loop fixture's seams, with `scorer` answering `answer` for the terminal. */
function standIn(answer: "scored" | "not-scorable" | "fixture", touch = false): KitContext {
  const f = createLoopFixture();
  if (answer === "fixture") {
    return f;
  }
  const declared = declaredFor({ identity: { kind: REWARD_FILE_KIND, version: "0.2.0" } });
  const address = declarationDigest(declared);
  const scorer: Scorer = {
    identity: { kind: REWARD_FILE_KIND, version: "0.2.0" },
    async score(subject) {
      if (touch) {
        const schema = {
          id: "heniochos/testkit/bare-loop-event@1",
          digest: `sha256:${"0".repeat(64)}`,
        };
        await f.seams.sink.append([
          { kind: "_app.scored", schema, payload: {} as JsonObject },
        ] as never);
      }
      const target = subject.case;
      return (
        answer === "scored"
          ? {
              kind: "scored",
              target,
              scale: {
                schema: MEASUREMENT_SCHEMAS.declaration,
                digest: address.ok ? address.value : target.digest,
              },
              raw: { kind: "assertion", value: true },
              evidence: [],
            }
          : {
              kind: "not-scorable",
              target,
              cause: "instrument",
              reason: { code: "reward_key_missing", schema: MEASUREMENT_SCHEMAS.notScorable },
            }
      ) as OutcomeRecord;
    },
  };
  return { ...f, seams: { ...f.seams, scorer } };
}

describe("the evals kit (T92a deliverable 1)", () => {
  it("passes S0 to S4 by name, and reads blocked with S6 required and not run", async () => {
    const report = await runStandalone(kit, OPTIONS);
    expect(validateConformanceReport(report).ok).toBe(true);
    expect(cases(report, "S2")).toEqual([
      "s2.plain-library passed",
      "s2.bare-loop passed",
      "s2.module-load passed",
    ]);
    expect(cases(report, "S3")).toEqual([
      ...KEYS.map((k) => `s3.refusal config.${k} passed`),
      ...SEAMS.map((s) => `s3.refusal deps.${s} passed`),
      "s3.policy re-run passed",
      "s3.teardown passed",
      "evals.measurement.construction passed",
      ...SCENARIOS.map((c) => `${c.id} passed`),
      "s3.namespace-and-envelope passed",
    ]);
    expect(knobs(report)).toEqual(KEYS.map((k) => `knob ${k} passed`));
    expect(STAGES.map((s) => `${s} ${report.stages[s].outcome}`)).toEqual(
      STAGES.map((s) => `${s} passed`),
    );
    const s6 = report.stages.S6;
    expect([s6.required, s6.outcome, s6.notRun, s6.reason]).toEqual([
      true,
      "not-run",
      "blocked",
      "live-leg-not-run",
    ]);
    expect(kit.live?.length).toBeGreaterThan(0);
    expect(kit.live?.every((s) => s.id.startsWith("lv01."))).toBe(true);
    expect(report.summary.required).toEqual(["S0", "S1", "S2", "S3", "S4", "S6"]);
    expect(report.summary.status).toBe("blocked");
  }, 120_000);

  it("fails each key as inert when the construction ignores it", async () => {
    for (const key of KEYS) {
      const ignoring: Construct = (config, deps) =>
        construct({ ...config, [key]: CONFIG[key] }, deps);
      const only = { part: kit.part, tier: kit.tier, config: CONFIG, knobs: knobsFor(ignoring) };
      const report = await runStandalone(only, OPTIONS);
      expect(knobs(report).filter((k) => k.includes(` ${key} `))).toEqual([
        `knob ${key} failed knob-inert`,
      ]);
    }
  }, 120_000);

  it("fails the bare loop when the adoption's own checks are broken (deliverable 2)", async () => {
    const s2 = async (adopt: ReturnType<typeof adoptWith>) =>
      cases(await runStandalone({ part: kit.part, tier: kit.tier, adopt }, OPTIONS), "S2");
    expect(await s2(adoptWith({ replicates: 2, expected: 2 }))).toEqual([
      "s2.bare-loop passed",
      "s2.module-load passed",
    ]);
    for (const broken of [
      { replicates: 2, expected: 3 },
      { replicates: 2, expected: 2, drop: true },
    ]) {
      expect(await s2(adoptWith(broken))).toEqual([
        "s2.bare-loop failed adoption-threw",
        "s2.module-load passed",
      ]);
    }
  }, 120_000);

  it("holds the lv01 scenario over a stand-in context only while it scores apart from the subject", async () => {
    const [scenario] = LIVE;
    const failing = async (ctx: KitContext) =>
      (await scenario?.run(ctx))?.filter((c) => !c.holds).map((c) => c.name);
    expect(await failing(standIn("scored"))).toEqual([]);
    expect(await failing(standIn("not-scorable"))).toEqual([]);
    expect(await failing(standIn("scored", true))).toEqual([
      "every subject-run record reads the same before and after",
    ]);
    // testkit's fixture scorer answers under its own scale, so the measurement replaces its result.
    expect(await failing(standIn("fixture"))).toEqual([
      "the scorer's own result is one outcome@1, admitted under its declaration",
    ]);
  }, 120_000);
});
