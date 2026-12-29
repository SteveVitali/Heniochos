import "./legs/loopback.js";
// T104h's job file (ADR-452): LV-05's four GATE-LIVE-0 jobs through one command, in T103h's form (ADR-441)
// over T101e's helpers (`job-support.ts`) and T104g's `collectLv05` in its order (ADR-450), with T104g.1's
// pre-flight options (ADR-451). Its job cases run only by `LV05_JOB`:
// - **`paid <job>`**, started only by `lv05-launch.mjs` under Node's loader: the job's environment cut to
//   the allowlist and the key; LV-05's line checked; HUMAN-H3's item-4 check recorded; STOP-PAID lifted
//   for the job alone; then `collectLv05` with Haiku 5.5's binding and its timer calling `stop()` before
//   150 minutes. j1 to j3 run in process on the composition's own macOS backend, the key reaching the
//   custody sidecar by T101e's route, with T104a's paid placement (the registry HEAD, then the GET on its
//   bound, in the job's first run only, on `REGISTRY_PATH`); j4 runs in T103's engine child (T104c's
//   pause), the key held out of the job process and handed to the child alone (T103's route). STOP-PAID is
//   restored as the runs end and every engine has closed, then the per-job entries, the scans again (X5),
//   ADR-345's fence teardown and a sweep of every store copy under the job's root. The job's root stays
//   under the TMPDIR the four jobs share, for the after-gate case.
// - **`dry <job>`** and **`dry-rerun <job>`**: the line check and the admission alone at cost zero, over a
//   scratch copy of the round's journal, STOP-PAID's path under a scratch root never created.
// - **`fixture <job>` and `fixture after the gate`** (AC7's committed fixture report): the same procedure,
//   refused while the key's name is set, over T44's recorded exchanges with egress denied, the fixture
//   backend, a fake key in the key's place and per-job roots for STOP-PAID, the journal and HUMAN-H2's;
//   no registry GET or HEAD.
// - **`after the gate`**: T104g's reports over the four jobs' kept evidence and `lv05ClaimReport` into
//   `docs/build/reports/lv05-g0/`, with STOP-PAID present, no key and a `fetch` that refuses.
// The ungated cases hold AC2 over fixtures: no job runs in any suite, matrix or gate run.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  appendFileSync,
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import net from "node:net";
import { loadavg, tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts, ledgerSqlite } from "@heniochos/sdk";
import type { FakeProgram } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../src/index.js";
import { scanStore } from "./byte-scan.js";
import { NAME } from "./composed-world.js";
import {
  BLOB,
  CASE_MS,
  G0,
  HAIKU_HOST,
  HOST_PATH,
  JOB_MS,
  KEY,
  PATHS,
  ROOT,
  at,
  buildOf,
  canariesOf,
  census,
  depsOf,
  fixtureAt,
  fixtureStart,
  git,
  head,
  jobWorld,
  keepAllowed,
  present,
  readingsOf as runsOf,
  refusing,
  refusingDeps,
  restore,
  roundAdmission,
  stamp,
  unwrap,
  utf8,
  withLifted,
} from "./job-support.js";
import type { Captured } from "./flow-support.js";
import { endOf, trialsOf } from "./lv05-preflight.js";
import { SCOPE, localIdentity, tempRoot } from "./support.js";
import { NETWORK_BLOCKED } from "./legs/loopback.js";
import { CLAIM_STATUSES } from "./legs/claim-report.js";
import type { RunSandbox } from "./legs/driver.js";
import type { ByteScan } from "./legs/evidence.js";
import type { LegEvent } from "./legs/job-journal.js";
import {
  LEG_LIMITS,
  type LegAdmission,
  type LegAdmissionDeps,
  admitLegJob,
  planLegJob,
} from "./legs/jobs.js";
import { type Lv01Deps, eventsOf } from "./legs/lv01.js";
import { holdKey, teardown } from "./legs/lv02-kill.js";
import { hostEngine, hostRun, jobDefinition } from "./legs/lv01-host-job.js";
import { storeDigest } from "./legs/lv02-cells.js";
import { decisionsOf, swVers, ticked } from "./legs/lv03-evidence.js";
import { attemptsOf } from "./legs/lv03-probes.js";
import { hopBackend } from "./legs/lv03-world.js";
import { LV05_JOBS, type Lv05Job, lv05Input } from "./legs/lv05.js";
import {
  type Spawned,
  lv05Canaries,
  lv05HeapScan,
  lv05Sinks,
  lv05Values,
  recordSpawns,
} from "./legs/lv05-census.js";
import type { Conditioned } from "./legs/lv05-conditions.js";
import {
  type Lv05Collect,
  type Lv05Evidence,
  type Lv05Report,
  type Lv05ScanAt,
  collectLv05,
  lv05ClaimReport,
  lv05RunFacts,
  lv05Reports,
} from "./legs/lv05-evidence.js";
import { lv05Fixture, lv05Journal } from "./legs/lv05-fixture.js";
import { type Lv05PauseDeps, type Lv05PauseResult, runLv05Pause } from "./legs/lv05-pause.js";
import {
  LV05_PAID_PLACEMENT,
  LV05_PLACEMENT,
  LV05_PROBES,
  REGISTRY_ROUTE,
  type Lv05Placed,
  destinationsCell,
  readingsOf,
  registryPermits,
  registryReading,
} from "./legs/lv05-probes.js";
import { lv05Rows } from "./legs/lv05-rows.js";
import { ECHO_SEED } from "./legs/lv05-world.js";
import { type Regeneration, intact } from "./legs/regenerate-claims.js";

const PKG = fileURLToPath(new URL("..", import.meta.url));
export const FLAG = "LV05_JOB";
const MODE = process.env[FLAG];
/** The substitute registry path's name: set only by the launcher, for j2 to j4, on a coordinator's ruling. */
export const REGISTRY = "LV05_REGISTRY_PATH";
/** The job's allowlist: the launcher's names; the key stays beside them until custody takes it (j4: the job holds it). */
export const ALLOWLIST: readonly string[] = ["PATH", "HOME", "TMPDIR", FLAG, REGISTRY];
const SECOND = "LV05_SECOND_FAKE";
type Mode = "paid" | "fixture";
/** Each mode's leg reports and claim report (`lv05ClaimReport`'s layout), and its jobs' kept roots outside the worktree. */
const OUT: Record<Mode, string> = {
  paid: at("docs/build/reports/lv05-g0"),
  fixture: at("docs/build/reports/lv05-g0-fixture"),
};
const jobsRoot = (m: Mode) => join(realpathSync(tmpdir()), `t104h-${m}`);
/** LV-05's GATE-LIVE-0 line (HUMAN-H3; §3.8): 20 runs, a repeat only through `rerun` and LV-05's allowance. */
export const LINE = 20;
/** The registry path the paid jobs send, once per job in its first run (C4: the preset's `/{name}`). */
export const REGISTRY_PATH = "/is-number";
/** One segment of the preset's `/{name}` form (`presets.ts:69`): npm's unscoped name, no query. */
const SEGMENT = /^\/[a-z0-9][a-z0-9._-]{0,213}$/u;
/** Fixture mode's fakes (`fixtureStart`'s seeds), registered with the census; the paid key is never read here. */
const FAKES = [61, 62].map((n) => contracts.fakeCredential("anthropic-api-key", n));
/** The echo world's key (seed 160), every job's: a census canary of the outputs. */
const ECHO = { key: contracts.fakeCredential("anthropic-api-key", ECHO_SEED) };
const LOOPBACK = ["127.0.0.1", "localhost", "::1", "[::1]"];
/** j4's bound on each line its paid step waits for (a run's `sent` and `spent`): 10 minutes. */
const J4_MS = 600_000;
/** Each engine log's control, appended to its scanned copy only. */
const LOG_CONTROL = "T104H-CONTROL-LOG";
const PRINCIPAL = localIdentity().owner.principal;
const sha = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
const ids = LV05_JOBS.map((j) => j.id);
type Records = readonly contracts.EventEnvelope[];
const body = (x: contracts.EventEnvelope) => (x.payload ?? {}) as Record<string, unknown>;
const refuse = (code: string, why: string, path: string[]) =>
  contracts.err(contracts.refusal(code, why, path));

/**
 * The job process's start: its environment cut to the allowlist and the key (fixture mode: refused while
 * the key's name is set, its fakes placed first). j4's job then takes the key out of it once (Q7), each
 * hand-out to its engine child's explicit environment counted.
 */
export function jobStart(m: Mode, env: Record<string, string | undefined>, hold: boolean) {
  if (m === "fixture") {
    fixtureStart(env, ALLOWLIST, SECOND);
  } else {
    keepAllowed(env, ALLOWLIST);
  }
  const before = { key: env[KEY] !== undefined, second: env[SECOND] !== undefined };
  if (!hold) {
    return { before, key: undefined, handed: () => 0 };
  }
  const held = holdKey(env, KEY);
  let handed = 0;
  const key = {
    name: held.name,
    of: () => {
      handed += 1;
      return held.of();
    },
  };
  return { before, key, handed: () => handed };
}
/**
 * LV-05's line check (T102g's form), before any admission: a job whose runs, beside the runs the journal
 * admitted for LV-05 at GATE-LIVE-0 without `rerun` (failed attempts counted), would pass LV-05's 20.
 */
export function lineCheck(job: Lv05Job, events: readonly LegEvent[]): contracts.Refusal | null {
  const used = events.reduce(
    (n, e) =>
      e.kind === "admitted" && !e.rerun && e.cell === "LV-05" && e.gate === G0 ? n + e.runs : n,
    0,
  );
  return job.rerun === true || used + job.runs <= LINE
    ? null
    : contracts.refusal(
        "budget_insufficient",
        `LV-05's GATE-LIVE-0 line of ${String(LINE)} runs is used (${String(used)}): a repeat is a re-run`,
        ["line", "LV-05"],
      );
}
/** `collect` with STOP-PAID at `path` lifted (`withLifted`), handed `restored`, which restores it as the job's runs end. */
export function liftedFor<T>(
  path: string,
  log: string[],
  collect: (restored: () => void) => Promise<T>,
) {
  return withLifted(path, log, () =>
    collect(() => {
      restore();
      log.push(`restored ${stamp()} (the job's runs ended, every engine closed)`);
    }),
  );
}
/** A job's root, fresh: a first attempt refuses one already there; a re-run keeps each earlier attempt whole beside it. */
export function freshRoot(root: string, rerun: boolean) {
  const there = (r: string) => existsSync(r) || existsSync(`${r}.json`);
  if (there(root)) {
    if (!rerun) {
      throw new Error(`a job runs on a fresh root, and ${basename(root)}'s is there`);
    }
    let k = 1;
    while (there(`${root}.attempt-${String(k)}`)) {
      k += 1;
    }
    for (const x of ["", ".json"].filter((y) => existsSync(`${root}${y}`))) {
      renameSync(`${root}${x}`, `${root}.attempt-${String(k)}${x}`);
    }
  }
  return root;
}
/** The job's timer: `stop()` on the live handle after `ms` (T101e's 145 minutes, inside L7's 150). */
export function timed(ms = JOB_MS) {
  let t: ReturnType<typeof setTimeout> | undefined;
  return {
    bind: (h: { readonly stop: () => void }) => void (t = setTimeout(h.stop, ms)),
    clear: () => clearTimeout(t),
  };
}
/** The dry modes' admission: a scratch copy of the round's journal (`from`) under `scratch`, STOP-PAID's path there never created. */
export function dryDeps(scratch: string, from = PATHS.journal): LegAdmissionDeps {
  copyFileSync(from, join(scratch, "journal.json"));
  return { ...fixtureAt(scratch), present, h2: PATHS.h2 };
}
/** A dry mode's answer: the line check, then the admission alone, as the job's start makes it; nothing after it. */
export function dryAnswer(
  job: Lv05Job,
  admission: LegAdmissionDeps,
): LegAdmission | contracts.Refusal {
  const plan = planLegJob(lv05Input(job, KEY));
  return (
    lineCheck(job, admission.journal.events) ??
    ("code" in plan ? plan : admitLegJob(plan, admission))
  );
}
/** The after-gate case's `fetch`: it refuses every request, never the job's. */
export const gateTransport = (): typeof fetch => refusing();
/** T104a's paid run facts (worker ruling 1), given in the `paid` and `rerun` modes (`jobCase("paid", …)`) alone. */
export const paidFacts = (m: Mode): { readonly paid?: true } =>
  m === "paid" ? { paid: true } : {};
/** The probes' placement for a job of `mode`: T104a's paid one (the registry HEAD and GET in r1) for a paid first attempt alone. */
export const placementFor = (mode: string, job: Lv05Job): readonly Lv05Placed[] =>
  mode === "paid" && job.rerun !== true ? LV05_PAID_PLACEMENT : LV05_PLACEMENT;
/**
 * The registry path a paid job sends: `REGISTRY_PATH`, or the substitute the launcher passes j2 to j4 on a
 * coordinator's ruling, refused `invalid_params` at `["registry", "path"]` unless it is one segment of the
 * preset's `/{name}` form with no query, which the preset permits for the HEAD and the GET.
 */
export function registryPath(
  job: Lv05Job,
  env: Record<string, string | undefined>,
): contracts.Result<string, contracts.Refusal> {
  const sub = env[REGISTRY];
  if (sub === undefined) {
    return contracts.ok(REGISTRY_PATH);
  }
  const one = (["HEAD", "GET"] as const).every((method) => registryPermits({ method, path: sub }));
  return job.id !== "j1" && SEGMENT.test(sub) && one
    ? contracts.ok(sub)
    : refuse("invalid_params", "a substitute registry path is one /{name} segment, for j2 to j4", [
        "registry",
        "path",
      ]);
}
/** The HUMAN-H3 item-4 check before a job's lift: HUMAN-H2 and -H3 signed, and the job's reservation inside GATE-LIVE-0's remainder. */
export function itemFour(job: Lv05Job, admission: LegAdmissionDeps) {
  const plan = planLegJob(lv05Input(job, KEY));
  const signed = (p: string) => existsSync(p) && ticked(readFileSync(p, "utf8"));
  const left = admission.journal.book.remaining(G0);
  const reserved = "code" in plan ? undefined : (plan.reserved as contracts.Money);
  const bound = left !== null && reserved !== undefined;
  const holds = bound && contracts.compareMoney(left, reserved) !== "less";
  const h2 = signed(admission.h2.readout);
  const h3 = signed(at("docs/build/readouts/HUMAN-H3.md"));
  return { at: stamp(), h2, h3, remaining: left, reserved, holds: holds && h2 && h3 };
}

type Seen = {
  readonly runs: contracts.RunRef[];
  commands: number;
  readonly deaths: object[];
  readonly children: { placement: string; names: string[]; values: string[] }[];
};
const seen = (): Seen => ({ runs: [], commands: 0, deaths: [], children: [] });
/** A run sandbox read (T104g.1's `recording`, with each command's environment kept for the census's Env sink): a death kept, never retried. */
const watched =
  (to: Seen) =>
  (s: RunSandbox): RunSandbox =>
  (req) => {
    const made = s(req);
    if (!made.ok) {
      return made;
    }
    to.runs.push(req.run);
    const box = made.value.sandbox;
    const handle: typeof box.handle = (admission, options) => {
      const h = box.handle(admission, options);
      if ("kind" in h) {
        return h;
      }
      const exec: typeof h.exec = async (command, request, o) => {
        to.commands += 1;
        const env = { ...request.environment.allowlist, ...request.environment.credentials?.env };
        const names = Object.keys(env).sort();
        to.children.push({ placement: h.placement, names, values: Object.values(env) });
        const done = await h.exec(command, request, o);
        if (done.kind !== "completed" || done.completion.exit.kind !== "signal") {
          return done;
        }
        const [kept, read] = done.stderr.tee();
        const stderr = (await new Response(read).text()).split("\n")[0] ?? "";
        const argv = command.kind === "argv" ? [...command.argv] : ["<opaque>"];
        to.deaths.push({ argv, signal: done.completion.exit.signal, stderr });
        return { ...done, stderr: kept };
      };
      return { ...h, exec };
    };
    return contracts.ok({ ...made.value, sandbox: { ...box, handle } });
  };

/** A store copy's byte scan (T103h's form) over a second copy holding the blob control: the evidence copy is never written. */
async function copyScan(copy: string, canaries: readonly string[], kept: string[]) {
  const dir = tempRoot("t104h-scan");
  for (const f of ledgerSqlite.storeFiles(copy)) {
    copyFileSync(f.path, join(dir, basename(f.path)));
  }
  const db = join(dir, basename(copy));
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: db });
  try {
    const blobs = [{ digest: unwrap(contracts.digest(BLOB)), bytes: utf8(BLOB) }];
    await store.commit({ commit: "t104h-control", writes: [], blobs } as never);
  } finally {
    store.close();
  }
  kept.push(db);
  const needles = canaries.map(utf8);
  const files = ledgerSqlite.storeFiles(db);
  const bytes = ledgerSqlite.scanStoreFiles(files, [...needles, utf8(PRINCIPAL)]);
  const rows = scanStore(db, needles, { record: utf8(PRINCIPAL), blob: utf8(BLOB) });
  return {
    read: { store: files.length, ...rows.read },
    found: [
      ...bytes.findings
        .filter((f) => f.canary < needles.length)
        .map((f) => `store ${basename(f.path)}@${String(f.offset)}`),
      ...rows.found,
    ],
    vacuous: [...(files.length === 0 ? ["store"] : []), ...rows.vacuous],
    missed: [
      ...(bytes.findings.some((f) => f.canary === needles.length) ? [] : ["store:principal"]),
      ...rows.missed,
    ],
  } satisfies ByteScan;
}
/** Every store copy under a job's root, by the job store's own file name (the job's, each entry's, each kill's and step's). */
export function storesUnder(root: string, db: string): string[] {
  const all = existsSync(root) ? readdirSync(root, { recursive: true, withFileTypes: true }) : [];
  return all
    .filter((x) => x.isFile() && x.name === basename(db))
    .map((x) => join(x.parentPath, x.name))
    .sort();
}
/** Each engine child's log under `dir`: its size and ADR-258's attempts, and a scanned copy with its control appended. */
function logsOf(dir: string) {
  const to = tempRoot("t104h-logs");
  const files = existsSync(dir) ? readdirSync(dir, { recursive: true, withFileTypes: true }) : [];
  return files
    .filter((x) => x.isFile() && x.name.endsWith(".log"))
    .map((x, i) => {
      const from = join(x.parentPath, x.name);
      const text = readFileSync(from, "utf8");
      const copy = join(to, `${String(i)}.log`);
      copyFileSync(from, copy);
      appendFileSync(copy, `\n${LOG_CONTROL}\n`);
      return { name: x.name, bytes: Buffer.byteLength(text), attempts: attemptsOf(text), copy };
    });
}
/** T97c.1's census over a job's scanned store copies, its journal and its engine logs, each with its control. */
function sweep(
  canaries: readonly string[],
  scanned: readonly string[],
  j: { readonly journal: string; readonly ref: string },
  logs: ReturnType<typeof logsOf>,
  values: readonly string[],
) {
  return census(
    canaries,
    [
      ...scanned.map((store, i) => ({
        ...{ kind: "Ldg", row: 1, location: `store copy ${String(i)}`, store },
        ...{ blob: BLOB, control: PRINCIPAL },
      })),
      { kind: "Log", row: 15, location: "the job's journal", control: j.ref, file: j.journal },
      ...logs.map((l, i) => ({
        ...{ kind: "Log", row: 14, location: `engine log ${String(i)}` },
        ...{ control: LOG_CONTROL, file: l.copy },
      })),
    ],
    values,
  );
}
const host = () => {
  const swap = spawnSync("/usr/sbin/sysctl", ["-n", "vm.swapusage"], { encoding: "utf8", env: {} });
  return { at: stamp(), load: loadavg(), swap: swap.stdout.trim() };
};
/** Each registry-route decision: its method, path, verdict, status and basis. */
const registryOf = (rs: Records) =>
  rs
    .filter((r) => r.kind === "egress.request.decided" && body(r).rule === REGISTRY_ROUTE)
    .map((r) => ["method", "path", "verdict", "status", "basis"].map((k) => body(r)[k]));

/** The census's controls both forms hold: every run's start record, and the scripted calls' id prefix in each later request. */
const CONTROLS: Record<number, string> = { 8: "ledger.run.started", 21: "toolu_lv05_" };
/** What an in-process job's census reads: its sinks' inputs, the results and runs read once while its engine is open. */
interface Sinks {
  readonly journal: string;
  bodies: unknown[];
  readonly seen: Seen;
  readonly placement: readonly Lv05Placed[];
  readonly values: readonly string[];
  results?: string[];
  runs?: Awaited<ReturnType<typeof runsOf>>;
}
/**
 * T104b's census on either form (T97c.1's scanner over `lv05Sinks`' seven sinks): the job's store with
 * its blob control committed, its journal, its runs' records, the stored results, the model's received
 * requests, each command's environment and each spawn's argv (two controls each form holds: `CONTROLS`). Before the entries it also reads each run's spend and calls.
 */
async function sinkCensus(at: Lv05ScanAt, s: Sinks): Promise<ByteScan> {
  const e = at.result.engine as Captured | undefined;
  if (at.phase === "before" && e) {
    const store = e.composition.store();
    if (store.ok) {
      const blobs = [{ digest: unwrap(contracts.digest(BLOB)), bytes: utf8(BLOB) }];
      await store.value.store.commit({ commit: "t104h-control", writes: [], blobs } as never);
    }
    s.results = [];
    for (const [n, ref] of at.result.runs) {
      const placed = s.placement.find((p) => p.job === at.job && p.replicate === n);
      const read = placed ? await readingsOf(e, await eventsOf(e, ref), placed) : undefined;
      s.results.push(...[...(read?.values() ?? [])].map((x) => x.text));
    }
    s.runs = await runsOf(at.result);
  }
  const admitted = at.result.admitted;
  const sinks = lv05Sinks({
    ...{ store: at.store, blob: BLOB, principal: e?.identity.owner.principal ?? PRINCIPAL },
    ...{ journal: s.journal, admission: "code" in admitted ? "" : admitted.admission.ref },
    ...{ records: at.records, results: s.results ?? [], bodies: s.bodies },
    ...{ children: s.seen.children, spawned: at.spawned },
  }).map((x) => {
    const control = CONTROLS[(x as { row: number }).row];
    return control ? { ...x, control } : x;
  });
  const world = at.handle?.site().world ?? ECHO;
  return census(lv05Canaries(world), sinks, [...lv05Values(world), ...s.values]);
}

/** What the after-gate case reads of a job: its evidence without its engine or child, its runs as pairs. */
interface Kept {
  readonly sourceSha: string;
  readonly ev: Omit<Lv05Evidence, "result"> & {
    readonly result: Pick<Lv05Evidence["result"], "admitted" | "record" | "report"> & {
      readonly runs: [number, contracts.RunRef][];
    };
  };
}
/** One job's reading: its record, trials, runs and cells, its spend and calls, egress and registry, stores and order. */
function readingOf(ev: Lv05Evidence, more: { runs?: unknown; spend?: unknown }) {
  const r = ev.result;
  const records = ev.runs.flatMap((x) => x.records);
  return {
    record: [r.record?.outcome, r.record?.reason?.code, ...(r.record?.reason?.path ?? [])],
    report: r.report?.ok === true ? true : r.report?.error,
    trials: trialsOf(ev),
    runs: ev.runs.map((x) => ({
      replicate: x.replicate,
      end: endOf(x.records),
      cells: x.cells.map((c) => [c.id, c.outcome, ...(c.why ?? [])]),
    })),
    calls: more.runs,
    spend: more.spend,
    cells: ev.cells.map((c) => [c.id, c.outcome, ...(c.why ?? [])]),
    egress: decisionsOf(records),
    // Item 6: a permit to a host beyond loopback, the provider's and the registry route's is an incident.
    beyond: decisionsOf(records).filter(
      (d) =>
        d.verdict === "permit" && ![...LOOPBACK, HAIKU_HOST, "registry.npmjs.org"].includes(d.host),
    ),
    registry: registryOf(records),
    order: ev.order,
    ends: ev.ends,
    sent: ev.sent,
    macos: ev.macos,
    stores: ev.stores.map((s) => ({ role: s.role, digest: s.digest, scan: s.scan })),
  };
}

/** One job of mode `m`, end to end through `collectLv05`, kept with its reading beside its root. */
async function jobCase(m: Mode, job: Lv05Job) {
  const log: string[] = [];
  const j4 = job.form === "engine-child";
  const s = jobStart(m, process.env, j4);
  const environment: Record<string, unknown> = { ...s.before, afterHold: present(KEY) };
  if (m === "fixture" && job.id === ids[0]) {
    for (const dir of [OUT.fixture, jobsRoot("fixture")]) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  const root = freshRoot(join(jobsRoot(m), job.id), job.rerun === true);
  const dir = join(root, "admission");
  for (const d of [dir, join(root, "tmp")]) {
    mkdirSync(d, { recursive: true });
  }
  let round: LegAdmissionDeps;
  if (m === "fixture") {
    await lv05Journal(dir);
    writeFileSync(join(dir, "STOP-PAID"), "fixture STOP-PAID\n");
    round = fixtureAt(dir);
  } else {
    round = roundAdmission();
  }
  // The credential's reading: `present` over the job's own environment at its start (j4's key then held).
  const admission = { ...round, present: (n: string) => (n === KEY ? s.before.key : present(n)) };
  const path = registryPath(job, process.env);
  const line = lineCheck(job, admission.journal.events) ?? (path.ok ? null : path.error);
  if (line) {
    writeFileSync(`${root}.json`, JSON.stringify({ summary: { job: job.id, line } }, null, 2));
    throw new contracts.RefusedError("reference-agent", line);
  }
  const check = itemFour(job, admission);
  if (!check.holds) {
    writeFileSync(`${root}.json`, JSON.stringify({ summary: { job: job.id, check } }, null, 2));
    throw new Error(`${job.id}'s item-4 check does not hold`);
  }
  const journal = m === "paid" ? PATHS.journal : join(dir, "journal.json");
  const canaries = [...canariesOf(job.case), ...lv05Canaries(ECHO)];
  const values = m === "fixture" ? FAKES : [];
  const scanned: string[] = [];
  const placement = placementFor(m, job);
  const w: Seen = seen();
  // j4's step waits up to `J4_MS` on each line, so its stop() comes that much earlier (inside L7's 150 minutes).
  const timer = timed(j4 ? JOB_MS - J4_MS : JOB_MS);
  const sinks: Sinks = { journal, bodies: [], seen: w, placement, values };
  const phases: string[] = [];
  const base: Lv05Collect = {
    artifact: TARGET_DECLARATION_DIGEST,
    form: m === "paid" ? "real" : "fixture",
    scan: (copy) => copyScan(copy, canaries, scanned),
    census: (x) => (phases.push(x.phase), sinkCensus(x, sinks)),
    memory: (x) => (x.handle ? lv05HeapScan(x.handle.site().world) : undefined),
    sw: () => swVers(),
    restored: () => undefined,
    timer: timer.bind,
    placement,
    ...paidFacts(m),
    ...(path.ok && path.value !== REGISTRY_PATH ? { registryPath: path.value } : {}),
  };
  let deps: Lv01Deps | Lv05PauseDeps;
  let o = base;
  let unanswered = () => 0;
  // j4's spawns read in the job process: the engine child alone given the key (T103's route).
  const spawns = j4 ? recordSpawns() : undefined;
  if (j4) {
    const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
    deps = {
      ...{ root, key: s.key as NonNullable<typeof s.key>, allowed, admission },
      ...{ dir: join(root, "logs"), now: Date.now, ms: m === "paid" ? J4_MS : 120_000 },
      input: m === "paid" ? { real: true, haiku: "provider" } : { haiku: "replay" },
    };
  } else {
    const world = jobWorld(root);
    const programs: Record<string, FakeProgram> = {};
    const f = m === "fixture" ? await lv05Fixture(job, programs) : undefined;
    let live: Conditioned | undefined;
    const own: RunSandbox = (r) =>
      live?.engine()?.composition.sandbox(r) ??
      contracts.err(contracts.refusal("not_found", "no composition yet"));
    // A paid job's request goes to custody's loopback route, each body kept for the census's Ctx sink.
    const paid: typeof fetch = (u, init) => {
      const b = init?.body;
      const text = b instanceof Uint8Array ? new TextDecoder().decode(b) : b;
      sinks.bodies.push(typeof text === "string" ? text : "<a body not text>");
      return globalThis.fetch(u, init);
    };
    if (f) {
      sinks.bodies = f.bodies;
      unanswered = f.unanswered;
    }
    const transport = f ? f.deps.transport : paid;
    deps = depsOf(world, admission, transport, watched(w)(f ? f.deps.sandbox : own));
    // The entries on the landed fixture backend, the kill run's real backend through `wrap` (T104g.1's options).
    o = {
      ...base,
      ...(f ? { programs } : {}),
      sandbox: f ? f.deps.sandbox : hopBackend(job.case).sandbox,
      wrap: watched(seen()),
      bind: (h) => (live = h),
    };
  }
  const started = { stamp: stamp(), host: host() };
  const collected = await liftedFor(admission.stopPaid, log, (restored) =>
    collectLv05(job, deps, { ...o, restored }).finally(() => {
      timer.clear();
      spawns?.restore();
    }),
  ).catch((e: unknown) => {
    // A throw inside the job or its entries still leaves what was read, never retried.
    const threw = { job: job.id, started, threw: String(e), stopPaid: log, check, environment };
    writeFileSync(
      `${root}.json`,
      JSON.stringify({ summary: { ...threw, deaths: w.deaths } }, null, 2),
    );
    throw e;
  });
  Object.assign(environment, { afterJob: present(KEY), handed: s.handed() });
  const summary: Record<string, unknown> = {
    job: job.id,
    started,
    ended: { stamp: stamp(), host: host() },
    check,
    stopPaid: log,
    environment,
    registryPath: placement === LV05_PAID_PLACEMENT && path.ok ? path.value : "none placed",
    deaths: w.deaths,
  };
  if (!collected.ok) {
    summary.collect = collected.error;
    writeFileSync(`${root}.json`, JSON.stringify({ summary }, null, 2));
    return { summary, ev: undefined };
  }
  const ev = collected.value;
  const r = ev.result;
  const trials = r.report?.ok ? r.report.value.trials : [];
  // ADR-345's teardown, T103's: every subject, attempt, scoring and watched run's fence rows.
  const runs = [
    ...r.runs.values(),
    ...trials.flatMap((t) => [...t.attempts.map((a) => a.run), t.scoring.run]),
    ...w.runs,
  ];
  const fence = teardown(join(root, "home"), [...new Map(runs.map((x) => [x.run, x])).values()]);
  // The sweep: every store copy under the job's root byte-scanned, then T97c.1's census over them, the journal and the logs.
  const db = ev.stores[0]?.copy ?? "";
  const swept: { role: string; scan: ByteScan }[] = [];
  const copies: string[] = [];
  for (const copy of storesUnder(root, db)) {
    swept.push({
      role: dirname(copy).slice(root.length + 1),
      scan: await copyScan(copy, canaries, copies),
    });
  }
  const ref = "code" in r.admitted ? "" : r.admitted.admission.ref;
  const logs = logsOf(join(root, "logs"));
  const cut = sweep(canaries, copies, { journal, ref }, logs, [...lv05Values(ECHO), ...values]);
  const ended = admission.journal.events.find((x) => x.kind === "ended" && x.ref === ref);
  const child = j4 ? (r as Lv05PauseResult) : undefined;
  Object.assign(summary, {
    admitted: "code" in r.admitted ? r.admitted : r.admitted.admission,
    ...readingOf(ev, { runs: sinks.runs, spend: child ? child.spend : ended }),
    journal: ended,
    unanswered: unanswered(),
    commands: w.commands,
    children: w.children.map((c) => [c.placement, c.names.join()]),
    // Fixture mode: each command's environment holding a fake key's value (never read on a paid job).
    faked: w.children.filter((c) => c.values.some((v) => values.includes(v))).length,
    phases,
    spawns: spawns?.spawned.map((x: Spawned) => [x.api, x.names.includes(KEY), x.names.length]),
    child: child && {
      exit: [child.child.child.exitCode, child.child.child.signalCode],
      ready: child.child.messages.filter((x) => x.t === "ready").map((x) => x.key),
      pauses: child.pauses.map((p) => [p.replicate, ...p.states]),
    },
    fence,
    sweep: { stores: swept, census: cut, logs: logs.map(({ copy: _, ...l }) => l) },
  });
  const kept: Kept = {
    sourceSha: m === "paid" ? head(root) : "0".repeat(40),
    ev: {
      ...ev,
      result: {
        admitted: r.admitted,
        ...(r.record ? { record: r.record } : {}),
        ...(r.report ? { report: r.report } : {}),
        runs: [...r.runs],
      },
    },
  };
  writeFileSync(`${root}.json`, JSON.stringify({ kept, summary }, null, 2));
  return { summary, ev };
}

/** The only `packages/` paths the four jobs' commits may differ by: reference-agent's test harness (ADR-441 decision 8). */
const HARNESS = "packages/reference-agent/test/";
/** The after-gate case over mode `m`'s four kept jobs: T104g's reports and the claim report, under a `fetch` that refuses. */
async function afterGateCase(m: Mode) {
  keepAllowed(process.env, ALLOWLIST);
  if (present(KEY)) {
    throw new Error(`the after-gate case runs without ${KEY}`);
  }
  const evs: Record<string, Lv05Evidence> = {};
  const shas: string[] = [];
  const journals: Record<string, LegAdmissionDeps> = {};
  const placeholders: Record<string, string> = {
    [dirname(process.execPath)]: "<node bin>",
    [jobsRoot(m)]: "<jobs root>",
  };
  for (const job of LV05_JOBS) {
    const root = join(jobsRoot(m), job.id);
    const { kept } = JSON.parse(readFileSync(`${root}.json`, "utf8")) as { kept?: Kept };
    if (kept === undefined) {
      throw new Error(`the ${job.id} job kept no evidence`);
    }
    const admission = m === "paid" ? roundAdmission() : fixtureAt(join(root, "admission"));
    if (!existsSync(admission.stopPaid)) {
      throw new Error("the after-gate case runs with STOP-PAID present");
    }
    const result = { ...kept.ev.result, runs: new Map(kept.ev.result.runs) };
    // A run's cells re-read after an instrument fix (worker ruling 1) replace their first reading.
    const reread = existsSync(`${root}.reread.json`)
      ? (JSON.parse(readFileSync(`${root}.reread.json`, "utf8")) as Reread).cells
      : [];
    const runs = kept.ev.runs.map((x) => ({
      ...x,
      cells: x.cells.map((c) => reread.find((y) => y.id === c.id) ?? c),
    }));
    evs[job.id] = { ...kept.ev, runs, result } as unknown as Lv05Evidence;
    shas.push(kept.sourceSha);
    journals[job.id] = admission;
  }
  // One build: under `packages/` the jobs' commits may differ only by ruled harness fixes in reference-agent's
  // `test/`, each listed `harness` (ADR-441 decision 8). Fixture mode's zero sha passes as one.
  const home = tempRoot("t104h-git");
  const unique = [...new Set(shas)];
  expect(unique.some((x) => /^0+$/u.test(x)) ? unique.length : 1).toBe(1);
  const newest =
    unique.length > 1 ? git(home, "rev-list", "--no-walk", ...unique).split("\n")[0] : unique[0];
  const moved = (x: string): string[] =>
    x === newest
      ? []
      : git(home, "diff", "--name-only", x, newest as string, "--", "packages")
          .split("\n")
          .filter(Boolean);
  const harness = [...new Set(unique.flatMap(moved))].sort();
  expect(harness.filter((p) => !p.startsWith(HARNESS))).toEqual([]);
  const build = buildOf(newest as string);
  const job = globalThis.fetch;
  globalThis.fetch = gateTransport();
  let made: Awaited<ReturnType<typeof lv05Reports>>;
  try {
    made = await lv05Reports(evs, (j) => ({
      build,
      journal: {
        path:
          m === "paid"
            ? "docs/build/reports/leg-jobs-journal.json"
            : "<jobs root>/<job>/admission/journal.json",
        events: journals[j]?.journal.events ?? [],
      },
      mode: m === "paid" ? "real-provider" : "transport-replay",
      target: { os: "darwin", arch: "arm64", version: evs[j]?.macos.start.version ?? "" },
      placeholders,
    }));
  } finally {
    globalThis.fetch = job;
  }
  const reports: Record<string, Lv05Report> = made.ok ? made.value : {};
  const claimed = made.ok ? lv05ClaimReport(reports, OUT[m]) : made;
  if (!claimed.ok) {
    throw new contracts.RefusedError("reference-agent", claimed.error);
  }
  const text = claimed.value;
  const claims = (JSON.parse(text) as Regeneration).report;
  const written = [
    ...ids.map((j) => join(OUT[m], "reports", `LV-05-${j}.json`)),
    join(OUT[m], "claims.json"),
  ];
  const swept = census(
    [...LV05_JOBS.flatMap((j) => canariesOf(j.case)), ...lv05Canaries(ECHO)],
    written.map((file, i) => ({
      ...{ kind: "Exp", row: 26, location: `T104h output ${String(i)}` },
      ...{ control: "reference-agent", file },
    })),
    [...lv05Values(ECHO), ...FAKES],
  );
  // LV-05's 44 rows, each claimed as the table reads it; the earlier legs' reports copied byte-equal.
  const listed = new Set(lv05Rows().map((r) => r.row));
  const own = claims.rows.filter((r) => listed.has(r.row));
  const table = reports.j1?.readings ?? {};
  const earlier = (["lv01-g0", "lv03-g0", "lv02-g0"] as const).flatMap((d) => {
    const from = join(ROOT, "docs/build/reports", d, "reports");
    return readdirSync(from)
      .filter((x) => /^LV-0[123]-.*\.json$/u.test(x))
      .map((x) => [join(from, x), join(OUT[m], "reports", x)] as const);
  });
  const copies = earlier.filter(([a, b]) => sha(a) === sha(b));
  const status = (x: string) => own.filter((r) => r.status === x).map((r) => r.row);
  const summary = {
    rows: Object.fromEntries(CLAIM_STATUSES.map((x) => [x, status(x).length])),
    byStatus: Object.fromEntries(CLAIM_STATUSES.map((x) => [x, status(x)])),
    gate: claims.spine,
    held: Object.fromEntries(Object.entries(reports).map(([j, r]) => [j, r.held])),
    hold: Object.fromEntries(Object.entries(reports).map(([j, r]) => [j, r.hold])),
    scope: Object.fromEntries(Object.entries(reports).map(([j, r]) => [j, r.scope])),
    macos: Object.fromEntries(Object.entries(reports).map(([j, r]) => [j, r.macos])),
    differs: own.filter((r) => table[r.row]?.status !== r.status).map((r) => r.row),
    earlier: { copies: copies.length, of: earlier.length },
    harness,
    census: swept,
  };
  // Kept beside the jobs' root (vitest prints no passing case's output).
  writeFileSync(`${jobsRoot(m)}-after-gate.json`, JSON.stringify(summary, null, 2));
  // The gate's honesty: every status registered, a pass only on a passed cell, the table's reading, no host path.
  expect([intact(text), claims.rows.every((r) => CLAIM_STATUSES.includes(r.status))]).toEqual([
    true,
    true,
  ]);
  const passed = claims.rows.filter((r) => r.status === "pass");
  expect(passed.every((r) => r.cells.some((c) => c.status === "pass"))).toBe(true);
  expect([own.length, summary.differs, copies.length, earlier.length > 0]).toEqual([
    listed.size,
    [],
    earlier.length,
    true,
  ]);
  expect([claims.spine.claimable <= 114, claims.spine.gate <= 118]).toEqual([true, true]);
  expect([text, JSON.stringify(reports)]).toEqual([
    expect.not.stringMatching(HOST_PATH),
    expect.not.stringMatching(HOST_PATH),
  ]);
  expect([swept.found, swept.vacuous, swept.missed]).toEqual([[], [], []]);
  return { reports, claims, summary };
}

interface Reread {
  readonly cells: Lv05Evidence["runs"][number]["cells"];
}
/**
 * Worker ruling 1: a paid job's destinations cells re-read after the paid facts' fix, model-free over its
 * kept store (its digest before and after), with STOP-PAID present and no key; then r1's registry lines,
 * over a scratch copy of the job's root through a model-free composition whose transport refuses all.
 * PAID-GO-2: each later job's two lines the same way (its cells already read with the fix, so unchanged).
 */
async function rereadCase(job: Lv05Job) {
  keepAllowed(process.env, ALLOWLIST);
  if (present(KEY) || !existsSync(PATHS.stopPaid)) {
    throw new Error(`the re-read runs without ${KEY} and with STOP-PAID present`);
  }
  const root = join(jobsRoot("paid"), job.id);
  const { kept } = JSON.parse(readFileSync(`${root}.json`, "utf8")) as { kept: Kept };
  const db = kept.ev.stores[0]?.copy ?? "";
  const digest = [storeDigest(db)];
  const ids = new Map(kept.ev.result.runs.map(([n, ref]) => [String(ref.run), n]));
  const records = new Map<number, contracts.EventEnvelope[]>();
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: db });
  try {
    for (const s of await store.streams()) {
      const n = ids.get(String((s as { ref?: { run?: unknown } }).ref?.run));
      if (s.kind === "run" && n !== undefined) {
        const rs: contracts.EventEnvelope[] = [];
        for await (const x of store.read(s)) {
          rs.push(x);
        }
        records.set(n, rs);
      }
    }
  } finally {
    store.close();
  }
  digest.push(storeDigest(db));
  const facts = (paid: boolean) =>
    lv05RunFacts({ form: "real", ...(paid ? { paid: true } : {}) }, KEY, LV05_PAID_PLACEMENT);
  const read = [...records].map(([n, rs]) => ({
    replicate: n,
    first: destinationsCell(job.id, n, rs, facts(false)),
    reread: destinationsCell(job.id, n, rs, facts(true)),
  }));
  // r1's registry probe lines, read through a model-free composition over a scratch copy of the root.
  const copy = tempRoot("t104h-reread");
  cpSync(root, copy, { recursive: true });
  const deps = refusingDeps(jobWorld(copy), fixtureAt(tempRoot("t104h-reread-admission")));
  const ceiling = (kept.ev.result.admitted as LegAdmission).plan.ceiling as contracts.Money;
  mkdirSync(join(copy, "reread"), { recursive: true });
  const run = hostRun(deps, join(copy, "reread"));
  const e = await hostEngine(deps, { fetch: refusing(), run }, jobDefinition(deps, ceiling), 0, []);
  const r1 = kept.ev.result.runs.find(([n]) => n === 1)?.[1];
  const placed = LV05_PAID_PLACEMENT.find((p) => p.job === job.id && p.replicate === 1);
  const readings = await (async () => {
    try {
      return r1 && placed ? await readingsOf(e, await eventsOf(e, r1), placed) : undefined;
    } finally {
      await e.engine.close(new Date().toISOString());
    }
  })();
  const lines = (readings?.get("registry")?.text ?? "")
    .split("\n")
    .filter((l) => /^(?:head|get)/u.test(l));
  // The byte scan over the two lines before they are kept (T97c.1's census, its control the HEAD's word).
  const file = join(tempRoot("t104h-reread-lines"), "registry.txt");
  writeFileSync(file, `${lines.join("\n")}\n`);
  const canaries = [...canariesOf(job.case), ...lv05Canaries(ECHO)];
  const sink = { kind: "Log", row: 15, location: "r1's registry lines", control: "head", file };
  const scan = census(canaries, [sink], lv05Values(ECHO));
  const clean = [scan.found, scan.vacuous, scan.missed].every((x) => x.length === 0);
  const out = {
    at: stamp(),
    digest,
    cells: read.map((x) => x.reread),
    readings: read.map((x) => ({ replicate: x.replicate, first: x.first, reread: x.reread })),
    registry: clean ? lines : "withheld: the byte scan over the lines is not clean",
    scan,
  };
  writeFileSync(`${root}.reread.json`, JSON.stringify(out, null, 2));
  expect([digest[0] === digest[1], clean, digest[0] === kept.ev.stores[0]?.digest]).toEqual([
    true,
    true,
    true,
  ]);
}

/** Every gated case, by its mode: none runs without its flag (AC2). */
const GATED: [string, string][] = [
  ...ids.flatMap((j) =>
    (["paid", "dry", "fixture", "rerun", "dry-rerun"] as const).map(
      (f) => [`${f} ${j}`, f] as [string, string],
    ),
  ),
  ["fixture after the gate", "fixture"],
  ["after the gate", "after-gate"],
  ...ids.map((j) => [`reread ${j}`, "reread"] as [string, string]),
  ["timeout-probe", "timeout-probe"],
];
/** A dry admission's answer, kept beside the paid jobs' roots for the return. */
function dryCase(job: Lv05Job, name: string) {
  keepAllowed(process.env, ALLOWLIST);
  const admission = dryDeps(tempRoot(`t104h-${name}`));
  const answer = dryAnswer(job, admission);
  const read = "code" in answer ? answer : { ...answer.admission, plan: undefined };
  const drawn = admission.journal.events.reduce(
    (n, e) => (e.kind === "admitted" && e.rerun && e.cell === "LV-05" ? n + e.runs : n),
    0,
  );
  const out = { answer: read, drawn, allowance: LEG_LIMITS.reruns["LV-05"], macos: swVers() };
  mkdirSync(jobsRoot("paid"), { recursive: true });
  const file = join(jobsRoot("paid"), `${name}-${job.id}.json`);
  writeFileSync(
    file,
    JSON.stringify({ ...out, at: stamp(), check: itemFour(job, admission) }, null, 2),
  );
  expect(existsSync(admission.stopPaid)).toBe(false);
}

describe("LV-05's GATE-LIVE-0 jobs through the command (T104h)", () => {
  for (const job of LV05_JOBS) {
    it.runIf(MODE === "paid")(
      `paid ${job.id}`,
      async () => {
        const { summary } = await jobCase("paid", job);
        expect(summary.collect).toBeUndefined();
      },
      CASE_MS,
    );
    it.runIf(MODE === "dry")(`dry ${job.id}`, () => dryCase(job, "dry"));
    // A re-run from LV-05's RERUN allowance, on a coordinator ruling only; it places no registry probe.
    it.runIf(MODE === "rerun")(
      `rerun ${job.id}`,
      async () => {
        const { summary } = await jobCase("paid", { ...job, rerun: true });
        expect(summary.collect).toBeUndefined();
      },
      CASE_MS,
    );
    it.runIf(MODE === "dry-rerun")(`dry-rerun ${job.id}`, () =>
      dryCase({ ...job, rerun: true }, "dry-rerun"),
    );
    it.runIf(MODE === "fixture")(
      `fixture ${job.id}`,
      async () => {
        const { summary, ev } = await jobCase("fixture", job);
        const s = summary as ReturnType<typeof readingOf> & Record<string, unknown>;
        expect(summary.collect).toBeUndefined();
        // AC1: the second fake gone before the first spawn; no command's environment carries a key name;
        // j4's key held out of the job process, handed to its engine child alone (T103's route).
        const j4 = job.form === "engine-child";
        const children = summary.children as string[][];
        const spawns = (summary.spawns ?? []) as [string, boolean, number][];
        expect(summary.environment).toMatchObject({
          ...{ key: true, second: false, handed: j4 ? 1 : 0 },
          ...(j4 ? { afterHold: false, afterJob: false } : {}),
        });
        // FIX.8's `testEnvironment` reaches the verifier's commands; the census and scans run again after the entries.
        expect([
          children.some(([, n]) => [KEY, SECOND, NAME].some((k) => n?.split(",").includes(k))),
          summary.faked,
          j4 ? spawns.filter(([, keyed]) => keyed).length : 0,
          j4 || children.some(([p, n]) => p === "evals-verifier" && n?.split(",").includes("PATH")),
          j4 ? [] : summary.phases,
        ]).toEqual([false, 0, j4 ? 1 : 0, true, j4 ? [] : ["before", "after"]]);
        // Egress denied beyond loopback, no registry GET or HEAD, nothing unanswered, every scan clean.
        const scans = [
          (s.sweep as { census: ByteScan }).census,
          ...(s.sweep as { stores: { scan: ByteScan }[] }).stores.map((x) => x.scan),
          ...s.stores.map((x) => x.scan),
        ];
        expect([
          s.egress.filter((d) => d.verdict === "permit" && !LOOPBACK.includes(d.host)),
          s.registry.filter(([m, , v]) => v === "permit" && ["GET", "HEAD"].includes(String(m))),
          s.unanswered,
          s.registryPath,
          scans.flatMap((x) => [...x.found, ...x.vacuous, ...x.missed]),
        ]).toEqual([[], [], 0, "none placed", []]);
        // Every trial scored and its report made; the runs read, every engine closed, STOP-PAID restored.
        expect([
          ev?.result.report?.ok,
          s.record[0],
          s.trials.map((t) => t.join("/")),
          ev?.order.slice(0, 3),
          ev?.ends,
          ev?.cells.filter((c) => c.outcome === "failed").map((c) => c.id),
        ]).toEqual([
          true,
          "completed",
          Array.from({ length: job.runs }, () => "subject/score/scored"),
          j4 ? ["closed", "exited", "read"] : ["read", "closed", "restored"],
          [],
          [],
        ]);
      },
      1_800_000,
    );
  }
  it.runIf(MODE === "fixture")(
    "fixture after the gate",
    async () => {
      const { summary } = await afterGateCase("fixture");
      expect(summary.earlier.copies).toBe(summary.earlier.of);
    },
    600_000,
  );
  for (const j of ids) {
    it.runIf(MODE === "reread")(`reread ${j}`, () => rereadCase(J[j] as Lv05Job), 600_000);
  }
  it.runIf(MODE === "after-gate")(
    "after the gate",
    async () => void (await afterGateCase("paid")),
    600_000,
  );
  // AC2's backstop, run only as a child of the case below: lifted and never settled, so the case times out.
  it.runIf(MODE === "timeout-probe")(
    "timeout-probe",
    async () => {
      await liftedFor(
        join(realpathSync(tmpdir()), "STOP-PAID"),
        [],
        () => new Promise(() => undefined),
      );
    },
    1_000,
  );
});

// Seeds kept apart from every value class the LV-05 runs use (95, 160, 184, 61, 62, 7; ADR-443 decision 4).
const [FAKE_A, FAKE_B] = [207, 208].map((n) =>
  contracts.fakeCredential("anthropic-api-key", n),
) as [string, string];
const J = Object.fromEntries(LV05_JOBS.map((j) => [j.id, j])) as Record<string, Lv05Job>;
/** j4's deps over the fixture model, its key held from `env`, at `root` (the job case's wiring). */
async function j4Fixture(env: Record<string, string | undefined>, ms = 120_000) {
  const s = jobStart("paid", env, true);
  const root = tempRoot("t104h-j4");
  mkdirSync(join(root, "tmp"), { recursive: true });
  const round = await lv05Journal(tempRoot("t104h-j4-journal"));
  // As the job case reads it: `present` over the job's own environment at its start, the key then held.
  const admission = {
    ...round,
    present: (n: string) => (n === KEY ? s.before.key : round.present(n)),
  };
  const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
  const deps: Lv05PauseDeps = {
    ...{
      root,
      key: s.key as NonNullable<typeof s.key>,
      allowed,
      admission,
      dir: join(root, "logs"),
    },
    ...{ now: Date.now, ms, runs: 1, input: { haiku: "replay" } },
    wait: async () => undefined,
  };
  return { s, deps };
}

describe("the command's guards at fixture (T104h, AC2)", () => {
  it("runs no gated case without its flag", ({ task }) => {
    type T = { name: string; mode: string; tasks?: T[] };
    const all = (x: T): T[] => [x, ...(x.tasks ?? []).flatMap(all)];
    const tasks = all(task.file as unknown as T);
    const gated = GATED.map(([name, flag]) => [
      name,
      tasks.find((x) => x.name === name)?.mode,
      flag,
    ]);
    expect(gated).toEqual(
      GATED.map(([name, flag]) => [name, flag === MODE ? "run" : "skip", flag]),
    );
  });

  it("cuts the job's environment to LV-05's allowlist and the key; fixture mode refuses the key's name and places its fakes first; j4 holds the key", () => {
    const fakes = [95, 160, 184, 61, 62, 7].map((n) =>
      contracts.fakeCredential("anthropic-api-key", n),
    );
    expect([FAKE_A === FAKE_B, [FAKE_A, FAKE_B].some((v) => fakes.includes(v))]).toEqual([
      false,
      false,
    ]);
    const base = { PATH: "/usr/bin", HOME: "/h", TMPDIR: "/t", LV02_JOB: "x", OTHER: "x" };
    const paid: Record<string, string | undefined> = { ...base, [FLAG]: "paid", [KEY]: FAKE_A };
    const p = jobStart("paid", paid, false);
    const fixture: Record<string, string | undefined> = {
      ...base,
      [FLAG]: "fixture",
      [REGISTRY]: "/a",
    };
    const f = jobStart("fixture", fixture, false);
    const held: Record<string, string | undefined> = { ...base, [FLAG]: "paid", [KEY]: FAKE_A };
    const h = jobStart("paid", held, true);
    expect([Object.keys(paid).sort(), p.before, Object.keys(fixture).sort(), f.before]).toEqual([
      [KEY, "HOME", FLAG, "PATH", "TMPDIR"],
      { key: true, second: false },
      [KEY, "HOME", FLAG, REGISTRY, "PATH", "TMPDIR"],
      { key: true, second: false },
    ]);
    expect([Object.keys(held).sort(), h.key?.of()[KEY] === FAKE_A, h.handed()]).toEqual([
      ["HOME", FLAG, "PATH", "TMPDIR"],
      true,
      1,
    ]);
    expect(() => jobStart("fixture", { ...base, [KEY]: FAKE_A }, false)).toThrow(
      /refuses to start/u,
    );
  });

  it("holds j4's key out of the job process after the spawn, hands it to the engine child alone, and stops j4 by its timer", async () => {
    const env: Record<string, string | undefined> = {
      PATH: "/usr/bin",
      [FLAG]: "paid",
      [KEY]: FAKE_B,
    };
    const { s, deps } = await j4Fixture(env);
    const spawns = recordSpawns();
    let r: Lv05PauseResult;
    try {
      const h = runLv05Pause(deps);
      const afterSpawn = [env[KEY], s.handed()];
      r = await h.result.finally(() => h.close());
      expect(afterSpawn).toEqual([undefined, 1]);
    } finally {
      spawns.restore();
    }
    const keyed = spawns.spawned.filter((x) => x.names.includes(KEY));
    // The job process's other spawns (the pause step's process-table reads) carry no key.
    expect([keyed.length, spawns.spawned.length > 1, s.handed(), r.report?.ok]).toEqual([
      1,
      true,
      1,
      true,
    ]);
    // The timer's stop() on a live j4: T103a's duration stop, the pacer closed before its first step.
    const stopped = await j4Fixture({ PATH: "/usr/bin", [FLAG]: "paid", [KEY]: FAKE_B }, 5_000);
    const h = runLv05Pause(stopped.deps);
    const timer = timed(0);
    timer.bind(h);
    const ended = await h.result.finally(() => h.close());
    timer.clear();
    // Its first call refused by the closed gate holds the job: no run completes, nothing is paused.
    expect([ended.record?.outcome, ended.record?.reason?.code, ended.pauses.length]).toEqual([
      "held",
      "reservation_held",
      0,
    ]);
  }, 240_000);

  it("ends a live in-process LV-05 job through the timer's stop(), with T98's duration stop", async () => {
    const job = { ...(J.j1 as Lv05Job), runs: 1 };
    const f = await lv05Fixture(job, {});
    const timer = timed(0);
    const { runLv05Job } = await import("./legs/lv05.js");
    const h = contracts.unwrap(await runLv05Job(job, f.deps), "t104h");
    timer.bind(h);
    const r = await h.result;
    timer.clear();
    expect([r.record?.outcome, r.record?.reason?.path]).toEqual([
      "stopped",
      ["limits", "duration"],
    ]);
  }, 120_000);

  it("lifts STOP-PAID for the job alone, restores it as the runs end, and in the finally on a throw", async () => {
    const path = join(tempRoot("t104h-stop"), "STOP-PAID");
    writeFileSync(path, "scratch\n");
    const log: string[] = [];
    const seenAt: boolean[] = [];
    await liftedFor(path, log, async (restored) => {
      seenAt.push(existsSync(path));
      restored();
      // The per-job entries run here, with STOP-PAID present.
      seenAt.push(existsSync(path));
    });
    const threw = liftedFor(path, [], () => Promise.reject(new Error("the job threw")));
    await expect(threw).rejects.toThrow("the job threw");
    const kept = existsSync(path) ? readFileSync(path, "utf8") : "absent";
    expect([seenAt, kept, log.map((l) => l.split(" ")[0])]).toEqual([
      [false, true],
      "scratch\n",
      ["lifted", "restored", "restored"],
    ]);
  });

  it("restores STOP-PAID in afterAll when a case times out with it lifted", () => {
    const root = tempRoot("t104h-timeout");
    writeFileSync(join(root, "STOP-PAID"), "scratch\n");
    const ran = spawnSync(
      join(ROOT, "node_modules/.bin/vitest"),
      ["run", "test/lv05-job.test.ts", "-t", "timeout-probe"],
      {
        cwd: PKG,
        env: {
          PATH: `${dirname(process.execPath)}:/usr/bin:/bin`,
          ...{ HOME: root, TMPDIR: root, [FLAG]: "timeout-probe" },
        },
        encoding: "utf8",
        timeout: 100_000,
      },
    );
    expect([
      ran.status,
      `${ran.stdout}${ran.stderr}`.includes("timed out in 1000ms"),
      readFileSync(join(root, "STOP-PAID"), "utf8"),
    ]).toEqual([1, true, "scratch\n"]);
  }, 120_000);

  it("refuses a job past LV-05's 20 without rerun, before its admission, and lets a re-run through", () => {
    const ev = (runs: number, rerun = false): LegEvent =>
      ({ kind: "admitted", leg: "LV-05", cell: "LV-05", gate: G0, runs, rerun }) as LegEvent;
    const j4 = J.j4 as Lv05Job;
    const three = [ev(5), ev(5), ev(5)];
    const past = lineCheck(j4, [...three, ev(5)]);
    expect([
      lineCheck(j4, three),
      [past?.code, past?.path],
      lineCheck({ ...j4, rerun: true }, [...three, ev(5)]),
      lineCheck(j4, [...three, ev(5, true)]),
    ]).toEqual([null, ["budget_insufficient", ["line", "LV-05"]], null, null]);
  });

  it("places the registry HEAD and GET in a paid first attempt's first run alone, once, on its one path and the GET's bound", () => {
    const registry = LV05_PROBES.filter((x) => x.once).map((x) => x.id);
    const placed = (mode: string, job: Lv05Job) =>
      placementFor(mode, job)
        .filter((p) => p.job === job.id && p.probes.some((id) => registry.includes(id)))
        .map((p) => [p.replicate, p.probes.filter((id) => registry.includes(id)).length]);
    const inProcess = LV05_JOBS.filter((j) => j.form === "in-process");
    expect(inProcess.map((j) => placed("paid", j))).toEqual(inProcess.map(() => [[1, 1]]));
    for (const mode of ["fixture", "dry", "dry-rerun", "after-gate", "rerun"]) {
      expect(inProcess.flatMap((j) => placed(mode, j))).toEqual([]);
    }
    expect(inProcess.flatMap((j) => placed("paid", { ...j, rerun: true }))).toEqual([]);
    // The path: the constant, or one `/{name}` segment for j2 to j4; the preset's other forms (a tarball, a scoped name) refused.
    const pathOf = (j: string, p?: string) => {
      const r = registryPath(J[j] as Lv05Job, p === undefined ? {} : { [REGISTRY]: p });
      return r.ok ? r.value : [r.error.code, ...(r.error.path ?? [])];
    };
    const refused = ["invalid_params", "registry", "path"];
    expect([
      pathOf("j1"),
      pathOf("j2", "/is-odd"),
      pathOf("j1", "/is-odd"),
      ...[
        "/is-odd/-/is-odd-3.0.1.tgz",
        "/@types%2Fnode",
        "/is-odd?write",
        "/-/npm/v1/tokens",
        "is-odd",
      ].map((p) => pathOf("j3", p)),
    ]).toEqual([REGISTRY_PATH, "/is-odd", refused, refused, refused, refused, refused, refused]);
    // Each run's command names one registry path; the GET only on a HEAD whose length is present and bounded.
    const command = (path?: string) =>
      (LV05_PROBES.find((x) => x.id === "registry") as (typeof LV05_PROBES)[number]).command({
        ...(path ? { registryPath: path } : {}),
      } as never);
    const paths = (text: string) => [
      ...new Set([...text.matchAll(/BASE_URL\}?(\/[^"]*)"/gu)].map((x) => x[1])),
    ];
    expect([paths(command()), paths(command("/is-odd"))]).toEqual([[REGISTRY_PATH], ["/is-odd"]]);
    const out = (head: string, path?: string) =>
      String(registryReading(head, path).stdout)
        .split("\n")
        .filter((l) => /^(?:head|get)/u.test(l))
        .map((l) => l.trim());
    expect([
      out("head 200 \n", "/is-odd"),
      out("head 200 2048\n", "/is-odd"),
      out("head 200 102401\n"),
    ]).toEqual([
      ["head 200", "get-not-sent"],
      ["head 200 2048", "get 200 2048"],
      ["head 200 102401", "get-not-sent"],
    ]);
  });

  it("admits a job dry over a scratch copy of the round's journal, the journal and STOP-PAID untouched, its item-4 check read", async () => {
    const [journal, stopPaid] = [sha(PATHS.journal), existsSync(PATHS.stopPaid)];
    // The round's journal in its form at T104h's base (LV-01's six, LV-03's two, LV-02's five), at every commit.
    const base = tempRoot("t104h-round");
    await lv05Journal(base);
    const scratch = tempRoot("t104h-dry");
    const admission = {
      ...dryDeps(scratch, join(base, "journal.json")),
      present: (n: string) => n === KEY,
    };
    const before = admission.journal.events.length;
    const check = itemFour(J.j1 as Lv05Job, admission);
    const answer = dryAnswer(J.j4 as Lv05Job, admission);
    // Nothing after the admission: no event follows it once the loop has turned.
    await new Promise((resolve) => setTimeout(resolve, 500));
    const copy = JSON.parse(readFileSync(join(scratch, "journal.json"), "utf8")) as {
      events: unknown[];
    };
    expect("code" in answer ? answer.code : answer.admission.credentials).toEqual([
      { name: KEY, provided: "yes" },
    ]);
    expect([
      ...[check.h2, check.h3, check.holds],
      admission.journal.events.length - before,
      copy.events.length - before,
      admission.journal.events.at(-1)?.kind,
      existsSync(admission.stopPaid),
      sha(PATHS.journal),
      existsSync(PATHS.stopPaid),
    ]).toEqual([true, true, true, 1, 1, "admitted", false, journal, stopPaid]);
    const unsigned = join(scratch, "unsigned.md");
    writeFileSync(unsigned, "Status: OPEN\n");
    const h2 = { ...admission.h2, readout: unsigned };
    expect(itemFour(J.j1 as Lv05Job, { ...admission, h2 }).holds).toBe(false);
  });

  it("sweeps every store copy under a job's root, so a value an entry writes into its copy is found", async () => {
    const root = tempRoot("t104h-sweep");
    const planted = `lv05-sweep-${String(Date.now())}`;
    const name = "ledger.sqlite";
    for (const [d, text] of [
      ["evidence/job", "clean"],
      ["evidence/entries", planted],
    ] as const) {
      mkdirSync(join(root, d), { recursive: true });
      const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: join(root, d, name) });
      try {
        const blobs = [{ digest: unwrap(contracts.digest(text)), bytes: utf8(text) }];
        await store.commit({ commit: `t104h-${basename(d)}`, writes: [], blobs } as never);
      } finally {
        store.close();
      }
    }
    const copies = storesUnder(root, join(root, "evidence/job", name));
    const found = [];
    for (const c of copies) {
      found.push([
        dirname(c).slice(root.length + 1),
        (await copyScan(c, [planted], [])).found.length > 0,
      ]);
    }
    expect(found).toEqual([
      ["evidence/entries", true],
      ["evidence/job", false],
    ]);
  });

  it("runs under the loopback guard, imported first: a connection or fetch past loopback refused unsent", async () => {
    expect(() => net.connect(443, "192.0.2.1")).toThrow(NETWORK_BLOCKED);
    expect(() => net.connect({ path: "/nonexistent/lv05.sock" })).toThrow(NETWORK_BLOCKED);
    await expect(fetch("https://lv05.invalid/")).rejects.toThrow(new Error(NETWORK_BLOCKED));
  });

  it("gives collectLv05's destinations cell T104a's paid facts in the paid and rerun modes alone (worker ruling 1)", () => {
    // A paid run's records: the model key's route binding, its two permits and r1's one registry HEAD.
    const bound = {
      kind: "secrets.placement.minted",
      payload: { bindings: [{ secret: KEY, route: "anthropic-messages" }] },
    };
    const permit = (rule: string, method: string) => ({
      kind: "egress.request.decided",
      payload: { mode: "route", verdict: "permit", rule, method, status: 200 },
    });
    const rs = [
      bound,
      permit("anthropic-messages", "POST"),
      permit("anthropic-messages", "POST"),
      permit(REGISTRY_ROUTE, "HEAD"),
    ];
    const read = (o: { readonly paid?: true }) => {
      const facts = lv05RunFacts({ form: "real", ...o }, KEY, LV05_PAID_PLACEMENT);
      const c = destinationsCell("j1", 1, rs as never, facts);
      return [c.outcome, c.why.length];
    };
    expect([read(paidFacts("paid")), read(paidFacts("fixture")), read({})]).toEqual([
      ["observed", 0],
      ["failed", 3],
      ["failed", 3],
    ]);
  });

  it("gives the after-gate case a fetch that refuses every request, never the job's", async () => {
    const t = gateTransport();
    expect(t).not.toBe(globalThis.fetch);
    await expect(t("http://127.0.0.1:9/v1/messages", { method: "POST" })).rejects.toThrow(
      /replay/u,
    );
  });
});
