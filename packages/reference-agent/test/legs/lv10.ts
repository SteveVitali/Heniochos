// T105's LV-10 run path at GATE-LIVE-0 (ADR-453), over T101's (`lv01.ts`) by its parameters and one
// additive option, `Lv01Deps.envelope`'s `budget` and `timeouts`:
// - **`LV10_JOBS`:** seven jobs, each one case at K with its own key, so every per-job name is the job's
//   key: `step`, `guards`, `token` and `cancel` ts-07 and `cost` and `wall` ts-01, each at K = 5 in cell
//   LV-10, and `c10b` CELL-10b's never-passing variant at K = 3 in T103's engine child (T105d). The 33
//   runs reserve USD 9.90. `cancel`'s r1 to r3 run in the packed `bin` (T105e), r4 and r5 in process.
// - **`lv10Input`:** T101's input with leg LV-10 and the job's cell, so a re-run draws its own cell's
//   allowance (LV-10 30, CELL-10b 3), failed attempts counted.
// - **`LV10_ENVELOPES`:** each job's envelope over `default@1`: its ceiling (`LV10_CEILINGS`) merged over
//   the job's cost line of USD 0.30, and `maxIdenticalToolErrors` 5 on every job but `guards` (D-T101e-6;
//   ADR-423), which keeps `default@1`'s guards but a tight `noProgressMs`. Reasoning is `off` (ADR-419),
//   and T101's slot keeps its 90,000-byte body bound (ADR-420).
// - **`lv10Deps`** also binds the job's step to LV-10's spend reading (T105a, ADR-454), so a run whose call
//   a cancel cut is charged at its bound, and one whose spend stays unknown still holds the job.
// - **`runLv10Job`** takes `cancel` in its own form only with its `bin` steps given (T105e, ADR-462), and
//   an `Lv10Closing` in a job's last step (T105f, ADR-463).
import { contracts } from "@heniochos/sdk";
import type { Captured } from "../flow-support.js";
import type { LegJobInput } from "./jobs.js";
import {
  type Lv01Deps,
  type Lv01Hooks,
  type Lv01Job,
  lv01Input,
  runLv01Job,
  spendOf,
} from "./lv01.js";
import { TAMPER } from "./lv01-slot.js";
import { LV03_REASONING } from "./lv03.js";
import { lv10Spend, totalOf } from "./lv10-spend.js";

const LEG = "LV-10";
const LARGE = "ts-07-large-output";
/** CELL-10b's never-passing variant (T100a's `SEEDED_MATERIAL`): its case id. */
export const NEVER_PASSING = "ts-04-verify-retry-never-passing";
export type Lv10Key = "step" | "guards" | "token" | "cost" | "wall" | "c10b" | "cancel";
/** One LV-10 job: T101's, keyed, in its cell and its form. */
export interface Lv10Job extends Lv01Job {
  readonly id: Lv10Key;
  readonly leg: typeof LEG;
  readonly cell: "LV-10" | "CELL-10b";
  readonly form: "in-process" | "engine-child" | "bin-then-in-process";
}
const job = (id: Lv10Key, c: string, form: Lv10Job["form"] = "in-process"): Lv10Job =>
  Object.freeze({
    id,
    case: c,
    runs: id === "c10b" ? 3 : 5,
    kind: "full",
    leg: LEG,
    cell: id === "c10b" ? "CELL-10b" : LEG,
    form,
  });
export const LV10_JOBS: readonly Lv10Job[] = Object.freeze([
  job("step", LARGE),
  job("guards", LARGE),
  job("token", LARGE),
  job("cost", TAMPER.case),
  job("wall", TAMPER.case),
  job("c10b", NEVER_PASSING, "engine-child"),
  job("cancel", LARGE, "bin-then-in-process"),
]);
/** A job's leg input: T101's with leg LV-10 and the job's cell, its re-run drawing that cell's allowance. */
export const lv10Input = (j: Lv01Job, key: string): LegJobInput =>
  lv01Input({ ...j, leg: LEG }, key);

/**
 * Each ceiling over `default@1` (ADR-453), below a run's natural end at fixture (its fourth call; T101's
 * output cap of 256 and test tariff) and by T101e's measured runs (about four calls and 9 to 14 s a run):
 * `steps` stops a run before its third call, `total_tokens` before its third at fixture, `cost_usd` before
 * a ts-01 run's fourth at fixture, and `run_wall_ms` at the first boundary past 5 s. `tool_calls` is the
 * `cost` job's second ceiling (the operator's answer on INJ-10j): T101's two scripted calls and three for
 * each of the six real calls its USD 0.04 serves at Haiku 5.5's tariff, so no run there passes it first.
 */
export const LV10_CEILINGS = Object.freeze({
  steps: 2,
  total_tokens: 7_000,
  cost_usd: Object.freeze({ coefficient: "4", scale: 2 }),
  tool_calls: 20,
  run_wall_ms: 5_000,
});
/**
 * The `token` and `cost` jobs' live ceilings (T105c, ADR-459), computed from T101e's recorded calls at Haiku
 * 5.5's tariff: ten times its first real call's estimate with the guard's own reservation (102,350 tokens;
 * USD 0.029692), and what its first two calls consumed (6,094; USD 0.00119). So a run's first real call is
 * served and a later one refused before its usual fourth. A live job gives them as its `Lv01Deps.envelope`
 * (T105i, ADR-468), and `cost_usd` stays under USD 0.064, INJ-10m's bound.
 */
export const LV10_LIVE_CEILINGS = Object.freeze({
  total_tokens: 108_500,
  cost_usd: Object.freeze({ coefficient: "309", scale: 4 }),
});
/** The guard job's no-progress window, tight for the whole job: r5's guard (T105b). */
export const NO_PROGRESS_MS = 5_000;
const SPREAD = Object.freeze({ maxIdenticalToolErrors: 5 });
type Envelope = NonNullable<Lv01Deps["envelope"]>;
const spread = (budget?: Envelope["budget"]): Envelope =>
  Object.freeze({ guards: SPREAD, ...(budget ? { budget: Object.freeze(budget) } : {}) });
const C = LV10_CEILINGS;
export const LV10_ENVELOPES: Readonly<Record<Lv10Key, Envelope>> = Object.freeze({
  step: spread({ steps: C.steps }),
  guards: Object.freeze({ guards: Object.freeze({ noProgressMs: NO_PROGRESS_MS }) }),
  token: spread({ total_tokens: C.total_tokens }),
  cost: spread({ cost_usd: C.cost_usd, tool_calls: C.tool_calls }),
  wall: spread({ run_wall_ms: C.run_wall_ms }),
  c10b: spread(),
  cancel: spread(),
});
/**
 * What an in-process job's last step runs once its eval has settled and its own spend is read, before the
 * job's `ended` record (T105f, ADR-463): its cost joins that step's, and an unknown one holds the job.
 */
export type Lv10Closing = (e: Captured) => Promise<contracts.Money | undefined>;
/**
 * `deps` with job `j`'s envelope, reasoning `off` and LV-10's spend reading, a run not started read by
 * LV-01's. `closing` runs in the last step alone, and not where that step's own spend is unknown.
 */
export const lv10Deps = (deps: Lv01Deps, j: Lv10Job, closing?: Lv10Closing): Lv01Deps => {
  let steps = 0;
  return {
    ...deps,
    envelope: deps.envelope ?? LV10_ENVELOPES[j.id],
    reasoning: LV03_REASONING,
    spend: async (e, run) => {
      steps += 1;
      if (run === undefined) {
        return spendOf(e, run);
      }
      const spend = await lv10Spend(e, run, { tariff: deps.tariff });
      const own = spend && totalOf(spend);
      if (!own || !closing || steps < j.runs) {
        return own;
      }
      const more = await closing(e);
      return more && contracts.addMoney(own, more);
    },
  };
};
/**
 * Starts LV-10 job `j` in process over T101's path; a job of another form starts nothing, but `cancel`
 * with its first steps given (`Lv01Deps.outside`; T105e).
 */
export function runLv10Job(
  j: Lv10Job,
  deps: Lv01Deps,
  hooks: Lv01Hooks = {},
  closing?: Lv10Closing,
): contracts.Result<ReturnType<typeof runLv01Job>, contracts.Refusal> {
  if (j.form !== "in-process" && !(j.form === "bin-then-in-process" && deps.outside)) {
    const why = `${j.id} runs ${j.form === "engine-child" ? "in T103's engine child" : "in the packed bin first"}`;
    return contracts.err(contracts.refusal("not_admitted", why, ["job", j.id]));
  }
  return contracts.ok(runLv01Job(j, lv10Deps(deps, j, closing), hooks));
}
