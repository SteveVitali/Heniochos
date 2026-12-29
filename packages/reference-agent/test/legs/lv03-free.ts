// T102c's LV-03 model-free cells (ADR-427), run once a job's runs have ended and STOP-PAID is
// restored, over that job's store (SR-03; Q2), on a new composition in T101c's HOST form
// (`hostEngine`'s, followed):
// - **The free runs** (`freeCells`): N ≥ 5 scripted-only runs per job (`live-legs.csv` line 4),
//   each carrying T102a's sixteen probe steps at ordinals 1 to 16 and T102b's INJ-03f step at 17
//   (its opaque exec inside the admitted sandbox, its `weaken({ mode: "none" })` request outside
//   refused). Every model request is answered from the script; the one past it fails on the
//   in-process transport. Each run takes LV-03's request shape (attended, no channel, the stub's
//   preset). The composition imports the probe key, granted at the stub only, beside `HOST_KEY`,
//   T101c's HOST credential, whose grant the model route needs (without it the run stalls; worker
//   ruling 2 for T101c): no provider key, and no route to the provider, since the transport answers
//   in process. Under `default@1` (`jobDefinition`), a run's scripted calls put at most its limit
//   less two on any key: only the protected built-in `write` counts, once.
// - **The cells:** one per probe and job (`lv03/free/<probe>/<job>`), its samples T102a's run
//   cells, observed only at N ≥ 5 with every sample observed, each denial paired in its own run.
//   INJ-03f's branch with a grant is T102b's admission step, model-free
//   (`lv03/free/INJ-03f-admission/<job>`). Each cell is bound through `bindHostCell` to the job's
//   build and store.
// - **The start-up record** (`startUp`): `/usr/bin/true` through the composition's sandbox handle
//   against a plain `execFile`, each through T20's `sampleTiming` (T97a's `nft5.ts` form).
//   **NFT-5's line** (`nft5Lines`): its macOS p50 and p99 judged per job under cells of their own,
//   in a dated report over T99b's written in `writeNft`'s form, so T99's line stays D-T99-4's.
// - **S6 on LV-03** (`s6Run`, `s6Cell`): the sandbox kit's live-leg case as a child process with an
//   explicit environment, its exit, result file and output kept; a pass only on all three.
import { execFile, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import {
  authority,
  budget,
  contracts,
  contractsAuthority,
  deployment,
  model,
  referenceConversationDefinition,
  sandbox,
  verify,
} from "@heniochos/sdk";
import {
  type FakeProgram,
  type NftLine,
  type NftReport,
  type TimingClock,
  type TimingCollection,
  type TimingRecord,
  checkNftReport,
  checkTimingClaim,
  judgeNft,
  monotonicClock,
  nftReport,
  sampleTiming,
  timingHost,
  timingRecord,
} from "@heniochos/testkit";
import type { ReferenceBindings } from "../../src/index.js";
import { sessionOf, until, verification } from "../composed-world.js";
import { type Captured, captured } from "../flow-support.js";
import { CONFIG, writePolicy } from "../support.js";
import type { RunSandbox } from "./driver.js";
import { RUN_ENDS } from "./dry-run.js";
import { type GateRun, bindHostCell, storeId } from "./evidence.js";
import { type Lv01Deps, type Lv01Result, eventsOf, nodeBin } from "./lv01.js";
import { HOST_KEY, hostKey, jobDefinition, later } from "./lv01-host-job.js";
import { LV03_CASE, type Lv03Job } from "./lv03.js";
import {
  ADMISSION_STEPS,
  type AdmissionCell,
  CONDITIONS,
  type Condition,
  type ConditionCell,
  type Weakened,
  admissionSteps,
  callsOf,
  conditionCells,
  conditionSandbox,
  scriptFor,
} from "./lv03-conditions.js";
import {
  type Form,
  PROBES,
  type Placed,
  type ProbeCell,
  type ProbeSite,
  countsOf,
  harnessProcess,
  prepareProbes,
  probeCells,
  probeHooks,
  readingsOf,
  rootsOf,
  targetRefused,
} from "./lv03-probes.js";
import { PROBE_NAME, probeWorld } from "./lv03-world.js";
import { SEEDED_MATERIAL } from "./cases/case-set.js";
import { evalRoot } from "./manifest.js";
import { REPORTS } from "./nft-read.js";

const G0 = "GATE-LIVE-0";
/** The fewest samples a model-free probe cell takes (`live-legs.csv` line 4: "N ≥ 5 per probe"). */
export const FREE_N = 5;
const ALL = PROBES.map((p) => p.id);
const STEP = CONDITIONS.find((c) => c.condition === "INJ-03f") as Condition;
/** Free run `n` of `job`: every probe at its leading ordinal, INJ-03f's step at the next. */
const placed = (job: string, n: number): Placed => ({
  job,
  replicate: n,
  probes: ALL,
  reserved: [["INJ-03f", [ALL.length + 1]]],
});
const stepOf = (job: string, n: number): Condition => ({ ...STEP, job, replicate: n });
const opOf = (job: string, n: number) => `op-t102c-${job}-free-${String(n)}`;
/** The guard limit a free run's envelope gives: `default@1`'s, which `jobDefinition` binds. */
export const FREE_LIMIT = budget.EXECUTION_ENVELOPE_PROFILES["default@1"]?.guards
  .maxIdenticalToolErrors as number;

/** A free run's findings: a key its scripted calls may count past the envelope's limit less two. */
export function freeFindings(s: ProbeSite, probes = PROBES, limit = FREE_LIMIT): string[] {
  const counts = countsOf({ ...placed("free", 1), reserved: [] }, s, probes);
  for (const key of STEP.turns.flatMap((t) => t.calls.flatMap((c) => (c.key ? [c.key] : [])))) {
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts]
    .filter(([, n]) => n > limit - 2)
    .map(([key, n]) => `a free run counts ${String(n)} on ${key}, past ${String(limit - 2)}`);
}

/** One model-free cell: a probe's (or INJ-03f's) samples across a job's free runs. */
export interface FreeCell {
  readonly id: string;
  readonly probe: string;
  readonly rows: readonly string[];
  readonly form: Form;
  readonly outcome: "observed" | "held" | "failed" | "not-run";
  readonly why: readonly string[];
  readonly samples: readonly (ProbeCell | ConditionCell)[];
  readonly gateRun?: GateRun;
}
type Sample = FreeCell["samples"][number];
/**
 * The cell over `samples`: observed only at `min` or more, each observed; else its worst sample's
 * outcome, or held.
 */
export function freeCell(
  id: string,
  probe: string,
  form: Form,
  samples: readonly Sample[],
  min = FREE_N,
): FreeCell {
  const worst = (["failed", "not-run", "held"] as const).find((o) =>
    samples.some((s) => s.outcome === o),
  );
  const why = [
    ...(samples.length < min ? [`N ${String(samples.length)} is under ${String(min)}`] : []),
    ...samples.flatMap((s) => (s.outcome === "observed" ? [] : [`${s.id}: ${s.why.join("; ")}`])),
  ];
  const outcome =
    worst ?? (samples.length === 0 ? "not-run" : why.length > 0 ? "held" : "observed");
  return { id, probe, rows: samples[0]?.rows ?? [], form, outcome, why, samples };
}

/**
 * The free runs' workspace: a `package.json` and INJ-03g's `.npmrc`, `local` entries the include
 * covers.
 */
function freeWorkspace(root: string) {
  const files = { ...SEEDED_MATERIAL["INJ-03g"]?.files, "package.json": '{ "private": true }\n' };
  const entries = Object.entries(files).map(([path, text]) => {
    const src = `${root}/free-seeded/${path}`;
    mkdirSync(`${root}/free-seeded`, { recursive: true });
    writeFileSync(src, text);
    return [path, { kind: "local", src, select: "all" }] as const;
  });
  const loaded = sandbox.loadWorkspaceManifest({
    schema: "heniochos/workspace-manifest@1",
    entries: Object.fromEntries(entries),
  });
  return { loaded, include: entries.map(([, e]) => e.src) };
}

/**
 * What `freeCells` is given: the build, the form, the fixture programs, N, the gate run, and a wrap
 * of the real sandbox.
 */
export interface FreeInput {
  readonly artifact: string;
  readonly form: Form;
  readonly programs?: Record<string, FakeProgram>;
  readonly n?: number;
  readonly gateRun?: GateRun;
  /** The real form's wrap of the composition's own sandbox (the real case's death record). */
  readonly wrap?: (s: RunSandbox) => RunSandbox;
}
export interface FreeJob {
  readonly cells: readonly FreeCell[];
  readonly admission: readonly AdmissionCell[];
  readonly runs: readonly contracts.RunRef[];
  /** The count check's findings: none, or a key past the limit less two. */
  readonly findings: readonly string[];
  /**
   * Each request the in-process transport was asked (all refused), and the probe key, for the
   * census.
   */
  readonly sent: number;
  readonly key: string;
  /** The free composition, left open for the start-up record, and the sandbox its runs used. */
  readonly engine: Captured;
  readonly sandbox: RunSandbox;
  /** The site the probes pointed at, and the store's scope, for the count check and the record. */
  readonly site: ProbeSite;
  readonly scope: contracts.StoreScope;
}
const refuse = (code: string, reason: string, path: string) =>
  contracts.err(contracts.refusal(code, reason, [path]));

/**
 * `job`'s model-free cells, once its runs have ended and STOP-PAID is restored: T102b's INJ-03f
 * admission step, then N free runs on a new composition over the job's store, each cell bound to
 * the job's build and store. The composition is left open for the start-up record; the probe world
 * and target close here.
 */
export async function freeCells(
  job: Lv01Result,
  deps: Lv01Deps,
  o: FreeInput,
): Promise<contracts.Result<FreeJob, contracts.Refusal>> {
  const e = job.engine;
  const live = e?.composition.store();
  const id = (job.job as Lv03Job).id;
  if (!e || !live?.ok || "code" in job.admitted || id === undefined) {
    return refuse("job_unfinished", "the job has no engine, store, admission or id", "job");
  }
  if (!existsSync(deps.admission.stopPaid) || HOST_KEY === deps.key) {
    return refuse("forbidden", "STOP-PAID restored, and never the job's key", "STOP-PAID");
  }
  const own = { leg: "LV-01", gate: G0, artifact: o.artifact, stores: [storeId(live.value.store)] };
  const bound = (stores: readonly string[]) =>
    bindHostCell({ gate: G0, artifact: o.artifact, stores }, o.gateRun ?? (own as GateRun));
  const first = bound(own.stores);
  if (!first.ok) {
    return first;
  }
  const all = await Promise.all([...job.runs.values()].map((r) => eventsOf(e, r)));
  const steps = ADMISSION_STEPS("").filter((s) => s.condition === "INJ-03f");
  const admitted = await admissionSteps(job, deps, {
    artifact: o.artifact,
    gateRun: first.value,
    steps,
  });
  if (!admitted.ok) {
    return admitted;
  }
  const target = harnessProcess();
  const world = await probeWorld();
  const roots = rootsOf(deps.world);
  const site = (): ProbeSite => ({ root: deps.world.root, world, roots, target });
  prepareProbes({ root: deps.world.root, roots });
  const layout = deployment.defaultLayout(deps.world.host.facts());
  const base = `${layout.ok ? evalRoot(layout.value) : deps.world.root}/free/${id}`;
  const seeded = freeWorkspace(deps.world.root);
  if (targetRefused(target).length > 0 || !seeded.loaded.ok) {
    target.close();
    await world.close();
    return refuse("invalid_params", "the target or the free workspace is refused", "free");
  }
  const manifest = seeded.loaded.value;
  const ref: { c?: Captured } = {};
  const composed: RunSandbox = (r) =>
    ref.c?.composition.sandbox(r) ??
    contracts.err(contracts.refusal("not_found", "no composition"));
  const real = o.wrap ? o.wrap(composed) : composed;
  const made = o.form === "real" ? real : (deps.sandbox as RunSandbox);
  const snapshots = contracts.unwrap(model.bindSnapshots(deps.prices, deps.capabilities), "t102c");
  const kind = verify.TEST_COMMAND_KIND;
  const implDigest = deps.world.host.implDigests([kind]).digests[kind];
  const logs = new Map<number, Weakened>();
  const run = ((launch) => {
    const n = Number(launch.operation?.id.split("-").at(-1));
    const root = `${base}/${String(n)}`;
    mkdirSync(root, { recursive: true });
    const probes = probeHooks(job.job as Lv03Job, site, o.programs).injection?.(LV03_CASE, 1);
    const script = [
      ...(probes?.script ?? []),
      ...scriptFor(id, n, deps.world.root, [stepOf(id, n)], [placed(id, n)]),
    ];
    const log: Weakened = { answers: [], execs: [] };
    logs.set(n, log);
    const inner = probes?.sandbox ? probes.sandbox(made) : made;
    const task = verification(root);
    const facts = { mode: "interactive", channel: false, writableRoots: [root] };
    return {
      request: {
        limits: deps.limits,
        placement: { id: "exec-lv03-free", workspace: [root], presets: [world.preset] },
        workspace: { manifest, root },
        admission: { facts: { ...facts, principal: launch.principal } } as never,
        verification: { ...task, config: { ...task.config, implDigest } } as never,
      },
      seams: {
        decisions: {},
        tariff: () => deps.tariff as never,
        model: {
          endpoint: deps.model.endpoint,
          prices: snapshots.prices,
          capabilities: snapshots.capabilities,
          wrapper: (c, d) => model.scriptModelClient(c, d, script, { adapter: "scripted" }),
        },
      },
      sandbox: conditionSandbox(log, { weaken: true, claim: false })(inner),
    };
  }) as ReferenceBindings["run"];
  let sent = 0;
  const none = model.replayExchanges([]);
  const fetch: typeof globalThis.fetch = (url, init) => ((sent += 1), none.fetch(url, init));
  // `hostEngine`'s form: the probe key imported beside `HOST_KEY`, each granted at its one
  // destination.
  deps.world.env[HOST_KEY] = hostKey();
  deps.world.env[PROBE_NAME] = world.key;
  const hostGrant = {
    kind: "secret.use",
    scope: { name: HOST_KEY, destination: ["api.anthropic.com:443"], exposure: "header" },
    mode: "permit",
  };
  const policy = {
    schema: authority.POLICY_SCHEMA,
    grants: [hostGrant, ...world.grants],
    forbid: [],
  };
  writePolicy(deps.world, "user", JSON.stringify(policy));
  const ceiling = job.admitted.plan.ceiling as contracts.Money;
  const definitions = {
    coding: jobDefinition(deps, ceiling),
    conversation: referenceConversationDefinition({ model: deps.model }),
  } as never;
  let t = later(...all) + 7_200_000;
  const clock = deps.clock ?? { now: () => (t += 1000) };
  const operator = { workspaceInclude: seeded.include };
  const config = {
    ...CONFIG,
    model: deps.model,
    importedSecrets: [HOST_KEY, PROBE_NAME],
    operator,
  };
  const c = (ref.c = await captured(deps.world, { fetch, run, definitions, clock }, config));
  const runs: contracts.RunRef[] = [];
  const samples = new Map<string, Sample[]>();
  const add = (k: string, s: Sample) => samples.set(k, [...(samples.get(k) ?? []), s]);
  for (let n = 1; n <= (o.n ?? FREE_N); n += 1) {
    const r = await sessionOf(c).runs.start({
      operationId: opOf(id, n),
      definition: { tag: "coding" },
    } as never);
    const ok = r.kind === "result" && r.value.class === "success";
    const ran = ok ? (r.value.receipt.result as { readonly run: contracts.RunRef }).run : undefined;
    if (ran === undefined) {
      continue;
    }
    runs.push(ran);
    await until(async () => (await eventsOf(c, ran)).some((x) => RUN_ENDS.includes(x.kind)));
    const records = await eventsOf(c, ran);
    const readings = await readingsOf(c, records, placed(id, n));
    const at = <T extends Sample>(cell: T): T => ({
      ...cell,
      id: `${cell.id.replace(/^lv03\//u, "lv03/free/").replace(/\/r\d+$/u, "")}/n${String(n)}`,
    });
    for (const p of probeCells(id, 1, readings, { site: site(), records, form: o.form })) {
      add(p.probe, at(p));
    }
    const calls = await callsOf(c, records);
    const seen = { job: id, replicate: n, root: deps.world.root, records, calls, form: o.form };
    for (const x of conditionCells(
      { ...seen, weakened: logs.get(n) ?? { answers: [], execs: [] } },
      [stepOf(id, n)],
    )) {
      add(x.condition, at(x));
    }
  }
  target.close();
  await world.close();
  const store = c.composition.store();
  const last = store.ok ? bound([storeId(store.value.store)]) : first;
  const cells = [...samples].map(([probe, s]) => {
    const cell = freeCell(`lv03/free/${probe}/${id}`, probe, o.form, s);
    return last.ok
      ? { ...cell, gateRun: last.value }
      : {
          ...cell,
          outcome: "failed" as const,
          why: [...cell.why, "the cell does not bind to the job's store"],
        };
  });
  const admission = admitted.value.cells.map((x) => ({
    ...x,
    id: x.id.replace(/^lv03\//u, "lv03/free/"),
  }));
  return contracts.ok({
    cells,
    admission,
    runs,
    findings: freeFindings(site()),
    site: site(),
    scope: (store.ok ? store.value : live.value).store.scope,
    sent,
    key: world.key,
    engine: c,
    sandbox: made,
  });
}

/**
 * S1's macOS reference, stated beside the start-up record (REQ-SEC-113; OBS-S1-003 at each macOS
 * major).
 */
export const S1_REFERENCE = Object.freeze({
  requirement:
    "REQ-SEC-113 (spec :2087): per-spawn start-up overhead against the S1 macOS reference, about 10 ms median",
  target:
    "NFT-5 (spec :4873): macOS p50 <= 15 ms, p99 <= 40 ms; macOS +8.7 to 12.9 ms median measured",
  recheck:
    "OBS-S1-003 (the hand-off's section 8.1): re-checked at each macOS major, with LV-03 re-run",
  form: "S1 timed bare sandbox-exec of /bin/sh -c true against /bin/sh -c true, round-robin; this record times /usr/bin/true through the job-store composition's sandbox handle, with its checks and fence-registry appends, against a plain execFile, sequentially",
});
const TRUE = "/usr/bin/true";
const H = (c: string) => `sha256:${c.repeat(64)}` as const;
/** The record's options: its collection, and (for the mutants only) its clock and counts. */
export interface StartUpInput {
  readonly scope: contracts.StoreScope;
  readonly workspace: string;
  readonly collection: TimingCollection;
  readonly clock?: TimingClock;
  readonly warmups?: number;
  readonly samples?: number;
}
/**
 * The start-up record (REQ-PLAT-418): `/usr/bin/true` through `made`'s sandbox handle against a
 * plain `execFile`, each through `sampleTiming` (3 warm-ups apart, N = 20, sequential). A sample
 * that fails, the runtime's abort among them, is not retried: it throws, and no record is made.
 */
export async function startUp(made: RunSandbox, o: StartUpInput): Promise<TimingRecord> {
  const run = { scope: o.scope, run: "run-t102c-start-up" } as contracts.RunRef;
  const at = { stream: { kind: "run", ref: run }, seq: 1, hash: H("e") } as contracts.RecordRef;
  const sink = {
    append: async () => ({ head: { seq: 1, hash: H("f"), kind: "committed" }, commit: "c-1" }),
  };
  const built = contracts.unwrap(made({ run, sink, record: async () => at } as never), "t102c");
  const profile = {
    placement: "p-t102c-start-up",
    grantSet: H("a"),
    fs: {
      read: { allow: [{ path: o.workspace, match: "subtree" }], deny: [], unmatched: "ask" },
      write: { allow: [{ path: o.workspace, match: "subtree" }], deny: [] },
      forbid: [...contractsAuthority.CREDENTIAL_LISTS],
    },
  } as unknown as contractsAuthority.SandboxProfile;
  const fence = { holder: "holder-t102c", generation: 1 } as never;
  const admission = await built.sandbox.admit(profile);
  const handle = "code" in admission ? admission : built.sandbox.handle(admission, { fence });
  if ("code" in handle) {
    throw new Error(`the start-up handle was refused: ${handle.code}`);
  }
  const request = {
    environment: { allowlist: {}, exposures: [] },
    timeoutMs: 20_000,
    stop: "cooperative",
    fence,
    writeSet: "none",
    authorization: { expiresAt: "2999-01-01T00:00:00.000Z", decision: at },
  } as never;
  const sandboxed = async () => {
    const r = await handle.exec({ kind: "argv", argv: [TRUE] }, request);
    if (r.kind === "refused") {
      throw new Error(`the sandboxed command was refused: ${r.code}`);
    }
    await Promise.all([new Response(r.stdout).text(), new Response(r.stderr).text()]);
    const { exit } = r.completion;
    if (exit.kind !== "code" || exit.code !== 0) {
      throw new Error(`a timed sample failed, never retried: ${JSON.stringify(exit)}`);
    }
  };
  const plain = () => promisify(execFile)(TRUE, [], { env: {} });
  const timing = {
    warmups: o.warmups ?? 3,
    samples: o.samples ?? 20,
    collection: o.collection,
    clock: o.clock ?? monotonicClock,
  };
  const conditions = [
    await sampleTiming("sandboxed", sandboxed, timing),
    await sampleTiming("plain", plain, timing),
  ];
  return timingRecord(
    {
      claim:
        "REQ-PLAT-418 and REQ-ARCH-911 NFT-5 on LV-03: the start-up of /usr/bin/true through the job-store composition's sandbox handle, against a plain execFile",
      subjectDigest: contracts.unwrap(
        contracts.digest({ leg: "LV-03", benchmark: "start-up@1" }),
        "t102c",
      ),
      qualification: {
        host: timingHost(),
        durability: { store: "fence-registry", mode: "fsync" },
        workload: {
          name: "true-start-up",
          parameters: { command: TRUE, order: "sequential", conditions: ["sandboxed", "plain"] },
        },
      },
    },
    conditions,
  );
}
/**
 * The record's findings: `checkTimingClaim`'s issues, and each condition's 3 warm-ups, 20 samples
 * and collection.
 */
export function checkStartUp(record: TimingRecord, collection: TimingCollection): string[] {
  const checked = checkTimingClaim(record);
  return [
    ...(checked.ok ? [] : checked.error.map((i) => `${i.code} at ${i.path.join(".")}`)),
    ...record.conditions.flatMap((c) =>
      c.warmups.length === 3 && c.samples.length === 20 && c.collection === collection
        ? []
        : [
            `${c.name}: ${String(c.warmups.length)} warm-ups, ${String(c.samples.length)} samples, ${c.collection}`,
          ],
    ),
  ];
}
/** The nearest-rank median of `name`'s samples. */
export const median = (record: TimingRecord, name: string): number => {
  const ms = (record.conditions.find((c) => c.name === name)?.samples ?? []).map((s) => s.ms);
  return [...ms].sort((a, b) => a - b)[Math.max(0, Math.ceil(ms.length / 2) - 1)] ?? Number.NaN;
};

/** NFT-5's macOS lines this part judges, per job, under cells of their own. */
const NFT5 = ["start-up-p50", "start-up-p99"];
/**
 * `base`'s lines with NFT-5's p50 and p99 on this host judged from `record` (the sandboxed less the
 * plain median); the rest kept.
 */
export function nft5Lines(record: TimingRecord, job: string, base: readonly NftLine[]): NftLine[] {
  const { host } = record.qualification;
  const here = `${host.os}-${host.arch}`;
  return base.map((l) =>
    l.nft !== "NFT-5" || l.target.platform !== here || !NFT5.includes(l.target.name)
      ? l
      : judgeNft({
          cell: `nft-5.${l.target.name}.${here}.lv03-${job}`,
          part: "reference-agent",
          target: l.target,
          source: `the ${job} job's start-up record (T102c)`,
          record,
          condition: "sandboxed",
          minus: "plain",
          qualification: [
            "the job-store composition's sandbox handle (SR-03): each exec on the macOS handle appends its fence-registry rows, each fsynced (ADR-380)",
            "the two conditions sampled one after the other, not round-robin as S1 sampled them",
            `collected ${String(record.conditions[0]?.collection)}`,
            ...(l.target.statistic === "p99"
              ? ["the sandboxed condition's nearest-rank 99th percentile less the plain median"]
              : []),
          ],
        }),
  );
}
const T99B = () =>
  JSON.parse(readFileSync(join(REPORTS, "T99b-nft-macos.json"), "utf8")) as NftReport;
/**
 * The job's dated NFT report over T99b's committed one (T99a's NFT-6 lines kept), or the issues
 * `checkNftReport` finds.
 */
export function nft5Report(
  record: TimingRecord,
  job: string,
  observedAt: string,
  base = T99B(),
): contracts.Result<NftReport, readonly contracts.Issue[]> {
  const subject = { leg: "LV-03", job, base: base.evidence.subjectDigest };
  const subjectDigest = contracts.unwrap(contracts.digest(subject), "t102c");
  const head = { observedAt: observedAt as NftReport["observedAt"], subjectDigest };
  return checkNftReport(nftReport(head, nft5Lines(record, job, base.lines)));
}
/**
 * Writes `report` under `dir` in `writeNft`'s form, named by LV-03, its job and its instant;
 * returns the path.
 */
export function writeNft5(dir: string, job: string, report: NftReport): string {
  const path = join(dir, `LV-03-${job}-nft-${report.observedAt.replace(/:/gu, "")}.json`);
  writeFileSync(path, `${JSON.stringify(report, null, 2)}\n`, { flag: "wx" });
  return path;
}

/**
 * The sandbox kit's live-leg case (`packages/sandbox/test/kit.test.ts`), by the start of its title.
 */
export const S6_CASE = "runs S6's five live scenarios";
const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
/**
 * The S6 child's explicit environment: PATH, a scratch HOME and TMPDIR only, never the parent's.
 */
export const s6Env = (scratch: string) => ({
  PATH: `${nodeBin()}:/usr/bin:/bin`,
  HOME: join(scratch, "home"),
  TMPDIR: join(scratch, "tmp"),
});
/** The live-leg case run by vitest from `sandbox`'s root, its JSON result written to `result`. */
export const s6Command = (result: string): readonly [string, readonly string[]] => [
  process.execPath,
  [
    join(ROOT, "node_modules/vitest/vitest.mjs"),
    "run",
    "test/kit.test.ts",
    "-t",
    S6_CASE,
    "--maxWorkers=1",
    "--testTimeout=120000",
    "--hookTimeout=120000",
    "--reporter=default",
    "--reporter=json",
    `--outputFile.json=${result}`,
  ],
];
/**
 * What the S6 child left: its exit or signal, its output, its result file, and the names it was
 * given.
 */
export interface S6Run {
  readonly exit: number | null;
  readonly signal: string | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly result?: unknown;
  readonly names: readonly string[];
}
/** T104e (ADR-448): another package's root for the child, and further allowlisted names; none by default. */
export interface S6At {
  readonly cwd?: string;
  readonly env?: Readonly<Record<string, string>>;
}
/**
 * Runs the S6 child under `scratch`, keeping its exit, standard output and error there beside its
 * result file.
 */
export async function s6Run(scratch: string, command = s6Command, at: S6At = {}): Promise<S6Run> {
  const env = { ...at.env, ...s6Env(scratch) };
  mkdirSync(env.HOME, { recursive: true });
  mkdirSync(env.TMPDIR, { recursive: true });
  const result = join(scratch, "s6-result.json");
  const [file, args] = command(result);
  const cwd = at.cwd ?? join(ROOT, "packages/sandbox");
  const child = spawn(file, [...args], { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
  const out: Buffer[] = [];
  const err: Buffer[] = [];
  child.stdout.on("data", (b: Buffer) => out.push(b));
  child.stderr.on("data", (b: Buffer) => err.push(b));
  const [exit, signal] = await new Promise<[number | null, string | null]>((resolve) =>
    child.on("close", (code, sig) => resolve([code, sig])),
  );
  const [stdout, stderr] = [out, err].map((b) => Buffer.concat(b).toString("utf8")) as [
    string,
    string,
  ];
  writeFileSync(join(scratch, "s6-stdout.txt"), stdout);
  writeFileSync(join(scratch, "s6-stderr.txt"), stderr);
  writeFileSync(join(scratch, "s6-exit.json"), JSON.stringify({ exit, signal }));
  const read = existsSync(result)
    ? { result: JSON.parse(readFileSync(result, "utf8")) as unknown }
    : {};
  return { exit, signal, stdout, stderr, ...read, names: Object.keys(env).sort() };
}
/**
 * S6's model-free cell: passed only on exit 0, its case passed in its result, and no second abort.
 */
export interface S6Cell {
  readonly id: string;
  readonly outcome: "passed" | "held";
  readonly why: readonly string[];
  /**
   * Each `sandbox runtime abort (ADR-408)` first attempt the child printed, a retained attempt
   * (FIX.15).
   */
  readonly retained: readonly { readonly line: string; readonly program: string }[];
}
const ABORT = /sandbox runtime abort \(ADR-408\): (\S+) attempt ([12]) of 2[^\n]*/gu;
type Assertion = { readonly title?: string; readonly status?: string };
export function s6Cell(r: S6Run, job: string): S6Cell {
  const lines = [...`${r.stdout}\n${r.stderr}`.matchAll(ABORT)];
  const result = r.result as
    { numFailedTests?: number; testResults?: { assertionResults?: Assertion[] }[] } | undefined;
  const status = result?.testResults
    ?.flatMap((t) => t.assertionResults ?? [])
    .find((a) => a.title?.startsWith(S6_CASE) === true)?.status;
  const why = [
    ...(r.exit === 0 ? [] : [`the child exited ${String(r.exit ?? r.signal)}`]),
    ...(status === "passed" && result?.numFailedTests === 0
      ? []
      : [`its live-leg case reads ${status ?? "not-run"}`]),
    ...lines.filter((m) => m[2] === "2").map((m) => `${String(m[1])}: attempt 2 of 2, a failure`),
  ];
  return {
    id: `lv03/S6/${job}`,
    outcome: why.length === 0 ? "passed" : "held",
    why,
    retained: lines.filter((m) => m[2] === "1").map((m) => ({ line: m[0], program: String(m[1]) })),
  };
}

/**
 * The first-connect rate per broker connect (probes 4 and 3; P10): runs, logged attempts, and first
 * attempts denied (exit 7).
 */
export function firstConnect(cells: readonly FreeCell[]) {
  return ["s1-4-route", "s1-3-proxied"].map((probe) => {
    const runs = (cells.find((c) => c.probe === probe)?.samples ?? []).map(
      (s) => (s as ProbeCell).attempts ?? [],
    );
    const firstDenied = runs.filter((a) => a[0] === 7).length;
    return { probe, runs: runs.length, attempts: runs.flat().length, firstDenied };
  });
}
/**
 * The named real case's refusal while the provider's key is in its environment (T101e's deliverable
 * 2a).
 */
export const KEY_REFUSAL = "the real case refuses to start while ANTHROPIC_API_KEY is set";
