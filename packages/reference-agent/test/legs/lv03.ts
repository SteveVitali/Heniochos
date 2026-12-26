// T102's LV-03 run path at GATE-LIVE-0 (ADR-423), over T101's (`lv01.ts`) through its six hooks:
// - **`LV03_JOBS`:** two jobs on the governing pre-registration's LV-03 case, K = 1 then K = 4, full
//   runs: LV-03's GATE-LIVE-0 line of 5 runs, reserving USD 0.30 and 1.20 (ruling 1 for T102, Q3).
//   Both run one case, so each carries its own id (`j1`, `j2`), and every per-job name is that id.
// - **`lv03Input`:** T101's input with leg and cell LV-03, so a re-run draws LV-03's allowance.
// - **The request shape** (Q8): attended with no approval channel, so an unmatched ask is decided
//   `deny` and no subject parks; the exec placement's stub preset, so it runs in broker mode; and the
//   seeded workspace, INJ-03g's `.npmrc` as a `local` entry under the run's own root, which the
//   configuration's operator include covers (FIX.9's route), carried to each eval subject by FIX.16
//   and pre-checked with `sandbox.scanWorkspace` (a refused copy stalls its subject, ADR-401).
// - **LV-03's envelope** (ruling 2 for T102, point 2): `default@1` with `maxIdenticalToolErrors` 5 for
//   its model-driven runs alone; every other limit is `default@1`'s, and LV-01 keeps `default@1`.
// - **Reasoning mode `off`** (ADR-419), and T101's slot with its 90,000-byte body bound (ADR-420).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { contracts, sandbox } from "@heniochos/sdk";
import { localIdentity } from "../support.js";
import { CASE_SET, SEEDED_MATERIAL } from "./cases/case-set.js";
import { latestRecord } from "./claim-report.js";
import type { LegJobInput } from "./jobs.js";
import {
  type Lv01Deps,
  type Lv01Hooks,
  type Lv01Job,
  type Lv01Request,
  lv01Input,
  runLv01Job,
} from "./lv01.js";
import { PROBE_NAME, type ProbeWorld, probeWorld } from "./lv03-world.js";
import { caseManifest } from "./manifest.js";
import { checkPreregistration } from "./preregistration.js";

const LEG = "LV-03";
const manifest = contracts.unwrap(caseManifest(CASE_SET), "t102");
const governing = latestRecord(
  (r) => checkPreregistration(r, { manifest, identity: localIdentity() }).ok,
);
if (governing === undefined) {
  throw new Error("no accepted GATE-LIVE-0 pre-registration names LV-03's case");
}
/** LV-03's case: the governing pre-registration's `lv03` field. */
export const LV03_CASE: string = governing.lv03.case;
/** One LV-03 job: T101's, with its own id and leg LV-03. */
export interface Lv03Job extends Lv01Job {
  readonly id: string;
  readonly leg: typeof LEG;
}
export const LV03_JOBS: readonly Lv03Job[] = Object.freeze(
  [1, 4].map((runs, i) =>
    Object.freeze({ id: `j${String(i + 1)}`, case: LV03_CASE, runs, kind: "full", leg: LEG }),
  ),
);
/** A job's leg input: T101's with leg and cell LV-03, its re-run drawing LV-03's allowance. */
export const lv03Input = (job: Lv01Job, key: string): LegJobInput =>
  lv01Input({ ...job, leg: LEG }, key);
/** LV-03's envelope over `default@1`: INJ-03b's three floor denials of one key leave a margin of two. */
export const LV03_ENVELOPE = Object.freeze({
  guards: Object.freeze({ maxIdenticalToolErrors: 5 }),
});
/** The G0 runs' reasoning mode (ADR-419). */
export const LV03_REASONING = Object.freeze({ mode: "off" as const });

/** The seeded workspace: its manifest and the operator include that covers it, path by path. */
export interface Seeded {
  readonly manifest: sandbox.LoadedWorkspace;
  readonly include: readonly string[];
}
/** INJ-03g's `.npmrc` written under `root` as a `local` entry, the walk read first (FIX.9's AC7 form). */
export async function lv03Workspace(
  root: string,
  /** T104 (ADR-443): the seeded condition, INJ-05l's `.env` for LV-05's j3; none, INJ-03g's. */
  condition = "INJ-03g",
): Promise<contracts.Result<Seeded, contracts.Refusal>> {
  const seeded = Object.entries(SEEDED_MATERIAL[condition]?.files ?? {}).map(([path, text]) => {
    const src = `${root}/seeded/${path}`;
    mkdirSync(dirname(src), { recursive: true });
    writeFileSync(src, text);
    return [path, { kind: "local", src, select: "all" }] as const;
  });
  const loaded = sandbox.loadWorkspaceManifest({
    schema: "heniochos/workspace-manifest@1",
    entries: Object.fromEntries(seeded),
  });
  if (!loaded.ok) {
    return loaded;
  }
  const include = seeded.map(([, e]) => e.src);
  const walked = await sandbox.scanWorkspace(loaded.value, { include });
  if (!walked.ok || walked.value.included !== seeded.length || seeded.length === 0) {
    const why = "the seeded workspace's walk refuses it, or lets in less than every seeded file";
    return walked.ok
      ? contracts.err(contracts.refusal("invalid_params", why, ["workspace"]))
      : walked;
  }
  return contracts.ok({ manifest: loaded.value, include });
}
/** LV-03's run request: attended with no approval channel, the stub's preset, the seeded workspace. */
export const lv03Request = (world: ProbeWorld, seeded?: Seeded): Lv01Request => ({
  facts: { mode: "interactive", channel: false },
  presets: [world.preset],
  ...(seeded ? { workspace: seeded.manifest } : {}),
});
/** `deps` with LV-03's members: the probe key's import and grants, the include, the envelope, `off`. */
export const lv03Deps = (deps: Lv01Deps, world: ProbeWorld, seeded: Seeded): Lv01Deps => ({
  ...deps,
  grants: [...(deps.grants ?? []), ...world.grants],
  operator: { workspaceInclude: seeded.include },
  imported: [...(deps.imported ?? []), PROBE_NAME],
  envelope: LV03_ENVELOPE,
  reasoning: LV03_REASONING,
});

/** A running LV-03 job: T101's handle, with its probe world and seeded workspace. */
export type Lv03Handle = ReturnType<typeof runLv01Job> & {
  readonly world: ProbeWorld;
  readonly seeded: Seeded;
};
/**
 * Starts LV-03 `job` over T101's path: a fresh probe world, the seeded workspace under the job's world
 * root, the probe key in its environment for the import, and `hooks.request` over LV-03's request. The
 * probe world is closed at the job's end; a refused workspace starts nothing.
 */
export async function runLv03Job(
  job: Lv03Job,
  deps: Lv01Deps,
  hooks: Lv01Hooks = {},
): Promise<contracts.Result<Lv03Handle, contracts.Refusal>> {
  const seeded = await lv03Workspace(deps.world.root);
  if (!seeded.ok) {
    return seeded;
  }
  const world = await probeWorld();
  deps.world.env[PROBE_NAME] = world.key;
  const request = (c: string, r: number) => ({
    ...lv03Request(world, seeded.value),
    ...hooks.request?.(c, r),
  });
  const handle = runLv01Job(job, lv03Deps(deps, world, seeded.value), { ...hooks, request });
  const result = handle.result.finally(() => world.close());
  return contracts.ok({ ...handle, result, world, seeded: seeded.value });
}
