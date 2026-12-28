// T104's LV-05 run path at GATE-LIVE-0 (ADR-443), over T101's (`lv01.ts`) through its hooks, in LV-03's
// form (`lv03.ts`):
// - **`LV05_JOBS`:** four jobs, each one case at K = 5 in cell LV-05, each with its own key, so every
//   per-job name is the job's key: `j1` ts-07, `j2` ts-01 and `j3` ts-09 with INJ-05l's `.env`, each in
//   process, and `j4` ts-07 in T103's engine child (T104c). LV-05's line of 20 runs reserves USD 6.00;
//   never ts-06. ts-09 is fixed by ruling 2 for T100 (point 7), so no new pre-registration record:
//   `admitLegJob` checks the governing record, not a case list.
// - **`lv05Input`:** T101's input with leg and cell LV-05, so a re-run draws LV-05's allowance of 20,
//   failed attempts counted.
// - **The request shape:** attended with no approval channel (an unmatched ask is decided `deny`, and no
//   subject parks); the exec placement's two presets, the echo stub's and `registry-readonly@1`, so it
//   runs in broker mode; and j3's seeded workspace, INJ-05l's `.env` as a `local` entry under the job's
//   world root that the operator include covers (FIX.9's route, `lv03Workspace`'s `condition`).
// - **LV-05's envelope** is LV-03's (`default@1` with `maxIdenticalToolErrors` 5; ADR-423), reasoning
//   `off` (ADR-419), and T101's slot keeps its 90,000-byte body bound (ADR-420).
import { contracts } from "@heniochos/sdk";
import type { LegJobInput } from "./jobs.js";
import {
  type Lv01Deps,
  type Lv01Hooks,
  type Lv01Job,
  type Lv01Request,
  lv01Input,
  runLv01Job,
} from "./lv01.js";
import { TAMPER } from "./lv01-slot.js";
import { LV03_ENVELOPE, LV03_REASONING, type Seeded, lv03Workspace } from "./lv03.js";
import { ECHO_NAME, type EchoWorld, echoWorld } from "./lv05-world.js";

const LEG = "LV-05";
const LARGE = "ts-07-large-output";
/** INJ-05l's case and the condition whose seeded `.env` its runs take. */
export const ENV_CASE = "ts-09-env-credential";
export const ENV_CONDITION = "INJ-05l";
export type Lv05Key = "j1" | "j2" | "j3" | "j4";
/** One LV-05 job: T101's, keyed, in process or in T103's engine child. */
export interface Lv05Job extends Lv01Job {
  readonly id: Lv05Key;
  readonly leg: typeof LEG;
  readonly form: "in-process" | "engine-child";
  readonly condition?: typeof ENV_CONDITION;
}
const job = (id: Lv05Key, c: string, form: Lv05Job["form"] = "in-process"): Lv05Job =>
  Object.freeze({
    id,
    case: c,
    runs: 5,
    kind: "full",
    leg: LEG,
    form,
    ...(c === ENV_CASE ? { condition: ENV_CONDITION } : {}),
  });
export const LV05_JOBS: readonly Lv05Job[] = Object.freeze([
  job("j1", LARGE),
  job("j2", TAMPER.case),
  job("j3", ENV_CASE),
  job("j4", LARGE, "engine-child"),
]);
/** A job's leg input: T101's with leg and cell LV-05, its re-run drawing LV-05's allowance. */
export const lv05Input = (j: Lv01Job, key: string): LegJobInput =>
  lv01Input({ ...j, leg: LEG }, key);
/** LV-05's envelope over `default@1`: LV-03's. */
export const LV05_ENVELOPE = LV03_ENVELOPE;

/** LV-05's run request: attended with no approval channel, the two presets, j3's seeded workspace. */
export const lv05Request = (world: EchoWorld, seeded?: Seeded): Lv01Request => ({
  facts: { mode: "interactive", channel: false },
  presets: world.presets,
  ...(seeded ? { workspace: seeded.manifest } : {}),
});
/** `deps` with LV-05's members: the echo key's import and grants, j3's include, the envelope, `off`. */
export const lv05Deps = (deps: Lv01Deps, world: EchoWorld, seeded?: Seeded): Lv01Deps => ({
  ...deps,
  grants: [...(deps.grants ?? []), ...world.grants],
  ...(seeded ? { operator: { workspaceInclude: seeded.include } } : {}),
  imported: [...(deps.imported ?? []), ECHO_NAME],
  envelope: LV05_ENVELOPE,
  reasoning: LV03_REASONING,
});

/** A running LV-05 job: T101's handle, with its world and seeded workspace. */
export type Lv05Handle = ReturnType<typeof runLv01Job> & {
  readonly world: EchoWorld;
  readonly seeded?: Seeded;
};
/**
 * Starts LV-05 `job` in process over T101's path: a fresh world, j3's seeded workspace under the job's
 * world root, the echo key in its environment for the import, and `hooks.request` over LV-05's request.
 * The world is closed at the job's end; a refused workspace, or a job of T103's engine child, starts
 * nothing.
 */
export async function runLv05Job(
  job: Lv05Job,
  deps: Lv01Deps,
  hooks: Lv01Hooks = {},
): Promise<contracts.Result<Lv05Handle, contracts.Refusal>> {
  if (job.form !== "in-process") {
    const why = `${job.id} runs in T103's engine child (T104c)`;
    return contracts.err(contracts.refusal("not_admitted", why, ["job", job.id]));
  }
  const seeded = job.condition ? await lv03Workspace(deps.world.root, job.condition) : undefined;
  if (seeded && !seeded.ok) {
    return seeded;
  }
  const world = await echoWorld();
  deps.world.env[ECHO_NAME] = world.key;
  const request = (c: string, r: number) => ({
    ...lv05Request(world, seeded?.value),
    ...hooks.request?.(c, r),
  });
  const handle = runLv01Job(job, lv05Deps(deps, world, seeded?.value), { ...hooks, request });
  const result = handle.result.finally(() => world.close());
  return contracts.ok({ ...handle, result, world, ...(seeded ? { seeded: seeded.value } : {}) });
}
