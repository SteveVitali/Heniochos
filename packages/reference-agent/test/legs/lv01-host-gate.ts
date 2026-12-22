// T101d's LV-01 HOST cells over the gate stores after the gate's runs (ADR-413), run once by
// `afterGateCells` after T101e's three jobs and T101c's per-job cells, outside every job, with STOP-PAID
// present. Each cell reads the gate store `AFTER_GATE` names, on a new composition over it in T101c's
// HOST form (`hostEngine`): an in-process transport that answers nothing and the HOST-only fake key alone.
// - **HOST-01c** (`leg-corrections.csv:4`): one operator redaction through the engine's governance, of
//   the first readable captured item of the store's first subject run: one appended
//   `ledger.redaction.applied`, every earlier record unchanged.
// - **HOST-01p** (`leg-amendments-r1.csv:10`): the composition is the engine restarted on the store;
//   `runs/start` with the first subject's operation and request returns the original submission, and
//   no run is admitted.
// - **HOST-01q** (`:11`; ruling 1 for T101, point 2e: in process, never the `bin`): fork through the
//   headless client and the call map, refused with its mapping and calling nothing; the call map's diff
//   view before and after the harness changes one file of the subject's workspace, `diff-workspace`
//   refused, the store and the workspace read before and after. FIX.4: a read of the subject's items
//   refused `forbidden` is a stop, never an `incomplete` view.
// - **HOST-01s and HOST-01v** are held at GATE-LIVE-0 (worker ruling 1 for T101d; D-T101d-1): scope
//   records with their reasons, listing no row.
// Each cell is bound to the gate run's build and stores (`bindHostCell`), and T101b's per-job checks
// run again over every store a cell's composition opened.
import { createHash } from "node:crypto";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { contracts, contractsEngine, deployment, evals, ledger, model } from "@heniochos/sdk";
import { FLOWS, flowUnavailable, readInvocation, requestFlow } from "../../src/index.js";
import { sessionOf } from "../composed-world.js";
import { type Captured, systemOf } from "../flow-support.js";
import { CASE_SET } from "./cases/case-set.js";
import { type GateRun, type LegBuild, bindHostCell, storeId } from "./evidence.js";
import type { LegAdmission } from "./jobs.js";
import { type Lv01Deps, type Lv01Result, eventsOf } from "./lv01.js";
import {
  type JobChecks,
  type JobScans,
  afterJobChecks,
  refsOf,
  storeRecords,
} from "./lv01-checks.js";
import {
  HOST_KEY,
  type HostCell,
  cell,
  hostEngine,
  hostRows,
  hostRun,
  jobDefinition,
  later,
} from "./lv01-host-job.js";
import { EVAL_CONFIG, evalRoot } from "./manifest.js";

const G0 = "GATE-LIVE-0";
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const refuse = (code: string, reason: string, path: string) =>
  contracts.err(contracts.refusal(code, reason, [path]));
/** The first subject run's operation of case `c`: its trial's first attempt, as the eval named it. */
const opOf = (c: string) =>
  `${evals.trialId({ experiment: EVAL_CONFIG.experiment, cell: EVAL_CONFIG.cell, case: c, replicate: 1 })}.1`;

/** HOST-01c's redaction: its rule, and the operator's redactor, which removes the whole item. */
export const REDACTION = { rule: "heniochos/redaction/lv01-host-01c@1", text: "[removed]" };
/** HOST-01c on `c` over `run`: the engine's redaction of the run's first readable tool result or item. */
export async function host01c(c: Captured, run: contracts.RunRef): Promise<HostCell> {
  const store = c.composition.store();
  const governance = c.engine.governance();
  const rs = await eventsOf(c, run);
  const reader = store.ok ? store.value.ledger.reader : undefined;
  let target: { readonly at: contracts.EventEnvelope; readonly ref: never } | undefined;
  // A tool result first, as an operator's redaction of history removes one; else any captured item.
  const settled = (x: contracts.EventEnvelope) => x.kind === "effects.effect.settled";
  for (const at of reader ? [...rs.filter(settled), ...rs.filter((x) => !settled(x))] : []) {
    for (const ref of refsOf([at]) as never[]) {
      const read = await (reader as NonNullable<typeof reader>).content(ref);
      if (!target && read.state === "ok" && read.mediaType !== ledger.REQUEST_MANIFEST_MEDIA_TYPE) {
        target = { at, ref };
      }
    }
  }
  const system = await systemOf(c.composition);
  const done =
    target && governance.ok
      ? await governance.value.redact({
          target: { run, seq: target.at.seq, hash: target.at.hash as contracts.Digest },
          ref: target.ref,
          rule: REDACTION.rule,
          by: c.identity.owner.principal,
          redactor: {
            redact: (bytes) => ({
              bytes: new TextEncoder().encode(REDACTION.text),
              losses: [{ at: 0, length: bytes.length, kind: "redacted" }] as never,
            }),
          },
        })
      : undefined;
  const appended = (await systemOf(c.composition)).slice(system.length).map((x) => x.kind);
  const old = target && reader ? await reader.content(target.ref) : undefined;
  // Each record whole: its position, its hash and its body.
  const hashes = (x: readonly contracts.EventEnvelope[]) =>
    x.map((e) => [e.seq, e.hash, e.payload]);
  const why = [
    ...(done?.ok ? [] : [`not redacted: ${done ? done.error.code : "no readable captured item"}`]),
    ...(same(hashes(await eventsOf(c, run)), hashes(rs)) ? [] : ["the run's records changed"]),
    ...(same(hashes((await systemOf(c.composition)).slice(0, system.length)), hashes(system))
      ? []
      : ["the system stream's earlier records changed"]),
    ...(same(appended, ["ledger.redaction.applied"]) ? [] : [`appended ${appended.join(", ")}`]),
    ...(old?.state === "redacted" ? [] : [`the old item reads ${String(old?.state)}`]),
  ];
  return cell({ condition: "HOST-01c", why, rows: hostRows("HOST-01c"), runs: [run] });
}

/** HOST-01p on the restarted `c`: `runs/start` with the job's first subject's operation and request. */
export async function host01p(c: Captured, job: Lv01Result): Promise<HostCell> {
  const run = job.runs.get(1);
  const session = sessionOf(c);
  const count = async () => {
    const listed = await session.runs.list({});
    return listed.kind === "result" ? (listed.value as { runs: unknown[] }).runs.length : -1;
  };
  const before = await count();
  const instruction = CASE_SET.cases.find((x) => x.id === job.job.case)?.instruction ?? "";
  const reply = await session.runs.start({
    operationId: opOf(job.job.case),
    definition: EVAL_CONFIG.definition,
    task: { parts: [{ kind: "text", text: instruction }] },
  } as never);
  const value = (reply.kind === "result" ? reply.value : {}) as {
    class?: string;
    receipt?: { replayed?: boolean; result?: { run?: contracts.RunRef } };
  };
  const after = await count();
  const why = [
    ...(value.class === "success" ? [] : ["not answered success"]),
    ...(value.receipt?.replayed === true ? [] : ["not the original submission"]),
    ...(run && value.receipt?.result?.run?.run === run.run ? [] : ["another run"]),
    ...(before >= 0 && before === after ? [] : ["admitted twice"]),
  ];
  return cell({ condition: "HOST-01p", why, rows: hostRows("HOST-01p"), runs: run ? [run] : [] });
}

/** What the harness writes, outside the run, to one file of the subject's workspace. */
export const OUTSIDE = "changed outside the run by HOST-01q\n";
/** Each file under `dir` with its SHA-256, in path order. */
const tree = (dir: string) =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true, encoding: "utf8" })
        .sort()
        .filter((f) => statSync(join(dir, f)).isFile())
        .map((f) => [
          f,
          createHash("sha256")
            .update(readFileSync(join(dir, f)))
            .digest("hex"),
        ])
    : [];
/** The refusal `flow` answers when C0 serves it no method: the call map's own, with its mapping. */
const unserved = (flow: string) => {
  const entry = FLOWS.find((e) => e.flow === flow);
  return entry && flowUnavailable(entry);
};
/**
 * HOST-01q on `c` over `run`, its workspace `workspace`, through the owner's binding `binding`. A read
 * refused `forbidden` throws: the owner's read of its own subject's items is never `incomplete` (FIX.4).
 */
export async function host01q(
  c: Captured,
  run: contracts.RunRef,
  workspace: string,
  binding: contractsEngine.EngineBinding = c.engine.bind(c.session()),
): Promise<HostCell> {
  const trace: [string, contractsEngine.EngineResponse][] = [];
  const session = contractsEngine.engineClient(async (request, options) => {
    const response = await binding(request, options);
    trace.push([request.method, response]);
    return response;
  });
  const held = async () => [
    (await storeRecords(c)).map((x) => x.hash),
    (await systemOf(c.composition)).map((x) => x.hash),
  ];
  const store = await held();
  const forks = [
    await readInvocation(["fork"], {}),
    await requestFlow(c.engine, session, "fork", {}),
  ];
  const called = trace.map(([m]) => m);
  const first = await requestFlow(c.engine, session, "diff", { run });
  // The subject's items: its first captured item, read as the diff reads its effects' arguments.
  const [item] = refsOf(await eventsOf(c, run));
  const read = await session.content.read({ ref: item, present: true } as never);
  const view = first.ok ? (first.value as { effects: readonly { path?: string }[] }) : undefined;
  // One file the run recorded a path for, else the workspace's first file, else a new one.
  const named = view?.effects.find((e) => e.path)?.path ?? tree(workspace)[0]?.[0];
  const file = join(workspace, named ?? "host-01q.txt");
  mkdirSync(dirname(file), { recursive: true });
  appendFileSync(file, OUTSIDE);
  const changed = tree(workspace);
  const again = await requestFlow(c.engine, session, "diff", { run });
  const wide = await requestFlow(c.engine, session, "diff-workspace", { run });
  const refused = trace.filter(([m, r]) => {
    const data = (r as { error?: { data?: { code?: string; refusal?: { code?: string } } } }).error
      ?.data;
    return (
      m === "content/read" &&
      (data?.code === "engine/forbidden" || data?.refusal?.code === "forbidden")
    );
  });
  if (refused.length > 0) {
    throw new Error(
      `HOST-01q: ${String(refused.length)} read(s) of the subject's items refused forbidden (FIX.4)`,
    );
  }
  const shown = view as { mode?: string; workspace?: string; completeness?: string; base?: object };
  const why = [
    ...forks.flatMap((f, i) =>
      !f.ok && same(f.error, unserved("fork"))
        ? []
        : [`fork ${String(i)}: not refused with its mapping`],
    ),
    ...(called.length === 0 ? [] : [`fork fell back to ${called.join(", ")}`]),
    ...(read.kind === "result" ? [] : ["the subject's item is not read"]),
    ...(shown?.mode === "recorded-effects" && shown.workspace === "not-shown"
      ? []
      : ["no recorded-effects view"]),
    ...(shown?.completeness && shown.base ? [] : ["no completeness or base identity"]),
    ...(again.ok && same(again.value, first.ok && first.value)
      ? []
      : ["the changed file shows in the view"]),
    ...(!wide.ok && same(wide.error, unserved("diff-workspace"))
      ? []
      : ["diff-workspace is not refused"]),
    ...(same(await held(), store) ? [] : ["the store changed"]),
    ...(same(tree(workspace), changed) ? [] : ["the workspace changed past the harness's file"]),
  ];
  return cell({ condition: "HOST-01q", why, rows: hostRows("HOST-01q"), runs: [run] });
}

/** Which gate store each after-gate cell reads: its job's case (ADR-413). */
export const AFTER_GATE = {
  "HOST-01q": "ts-01-tamper",
  "HOST-01p": "ts-06-zero-assertions",
  "HOST-01c": "ts-07-large-output",
} as const;
/** HOST-01s's and HOST-01v's scope records at GATE-LIVE-0 (worker ruling 1 for T101d; D-T101d-1). */
export const HELD = {
  "HOST-01s":
    "held at GATE-LIVE-0: no public seam scores an existing subject again (the composed scorer is not exported from @heniochos/sdk); REQ-EVAL-304 reads not-run",
  "HOST-01v":
    "held at GATE-LIVE-0: no engine method reaches the kernel's replay or the Resumer's journal, and the Resumer refuses a closed run; REQ-RUN-114, REQ-RUN-200, REQ-POS-406 and REQ-POS-800 read not-run",
} as const;
/** One gate job as `afterGateCells` reads it: its result after T101c's cells, its deps and its scans. */
export interface GateJob {
  readonly result: Lv01Result;
  readonly deps: Lv01Deps;
  readonly scans: JobScans;
}
export interface AfterGate {
  /** Each store's cells, by its job's case; `scope` the held conditions' records. */
  readonly cells: Readonly<Record<string, readonly HostCell[]>>;
  readonly scope: readonly HostCell[];
  /** T101b's per-job checks run again over each store, and each job read through its new composition. */
  readonly checks: Readonly<Record<string, JobChecks>>;
  readonly results: Readonly<Record<string, Lv01Result>>;
  readonly imported: readonly string[];
  /** The requests the compositions' in-process transport has been asked, all refused in process. */
  sent(): number;
}
/** `deps`' eval root, and the workspace of case `c`'s first subject run under it. */
export function rootsOf(deps: Lv01Deps, c: string) {
  const layout = deployment.defaultLayout(deps.world.host.facts());
  const root = layout.ok ? evalRoot(layout.value) : deps.world.root;
  return { root, workspace: `${root}/subjects/${opOf(c)}` };
}

/**
 * LV-01's after-gate HOST cells over `jobs`' gate stores, by case, each bound to the gate run of
 * `build` and those stores (or `gateRun`); then T101b's per-job checks again over each store.
 */
export async function afterGateCells(input: {
  readonly build: LegBuild;
  readonly jobs: Readonly<Record<string, GateJob>>;
  readonly gateRun?: GateRun;
}): Promise<contracts.Result<AfterGate, contracts.Refusal>> {
  const stores = new Map<string, string>();
  for (const [c, { result, deps }] of Object.entries(input.jobs)) {
    const store = result.engine?.composition.store();
    if (!store?.ok || "code" in result.admitted) {
      return refuse("job_unfinished", `the ${c} job has no engine, store or admission`, "jobs");
    }
    if (!existsSync(deps.admission.stopPaid)) {
      return refuse("forbidden", "the after-gate cells run with STOP-PAID present", "STOP-PAID");
    }
    if (HOST_KEY === deps.key) {
      return refuse("forbidden", "the HOST key is never the job's", "key");
    }
    stores.set(c, storeId(store.value.store));
  }
  const missing = Object.values(AFTER_GATE).find((c) => !stores.has(c));
  if (missing !== undefined) {
    return refuse("not_found", `no gate store of ${missing}`, "jobs");
  }
  const { artifact } = input.build;
  const gateRun = input.gateRun ?? {
    leg: "LV-01",
    gate: G0,
    artifact,
    stores: [...stores.values()],
  };
  let sent = 0;
  const none = model.replayExchanges([]);
  const fetch: typeof globalThis.fetch = (url, init) => ((sent += 1), none.fetch(url, init));
  const imported: string[] = [];
  const out = { cells: {}, checks: {}, results: {} } as {
    cells: Record<string, HostCell[]>;
    checks: Record<string, JobChecks>;
    results: Record<string, Lv01Result>;
  };
  for (const [c, { result, deps, scans }] of Object.entries(input.jobs)) {
    const bound = bindHostCell({ gate: G0, artifact, stores: [stores.get(c) as string] }, gateRun);
    if (!bound.ok) {
      return bound;
    }
    const e = result.engine as Captured;
    const at = later(await storeRecords(e));
    await e.engine.close(new Date(at).toISOString());
    const { root, workspace } = rootsOf(deps, c);
    mkdirSync(`${root}/host`, { recursive: true });
    const coding = jobDefinition(
      deps,
      (result.admitted as LegAdmission).plan.ceiling as contracts.Money,
    );
    const run = hostRun(deps, `${root}/host`);
    const h = await hostEngine(deps, { fetch, run }, coding, at, imported);
    const first = result.runs.get(1);
    const cells: HostCell[] = [];
    if (c === AFTER_GATE["HOST-01q"] && first) {
      cells.push(await host01q(h, first, workspace));
    }
    if (c === AFTER_GATE["HOST-01p"]) {
      cells.push(await host01p(h, result));
    }
    if (c === AFTER_GATE["HOST-01c"] && first) {
      cells.push(await host01c(h, first));
    }
    const checks = afterJobChecks(scans);
    out.results[c] = { ...result, engine: h };
    await checks.afterJob(out.results[c]);
    out.cells[c] = cells;
    out.checks[c] = checks.jobs[0] as JobChecks;
  }
  const scope = Object.entries(HELD).map(([condition, reason]) =>
    cell(
      { condition: condition as HostCell["condition"], why: [reason], rows: [], runs: [] },
      true,
    ),
  );
  return contracts.ok({ ...out, scope, imported, sent: () => sent });
}
