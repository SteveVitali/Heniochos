// T104g's LV-05 evidence (ADR-450), in T103g's form (ADR-440) over T104's to T104f's parts:
// - **`collectLv05`** runs one job in ADR-430 decision 1's order. j1 to j3: T104a's guard first, then
//   the job with its probes and conditions, HOST-05h's watch on its own start and the spawn recorder
//   set before it; each run's cells read while its engine is open; the census and memory scans; the
//   engine closed and the store kept; STOP-PAID restored; then the per-job entries one at a time, each
//   on the store reopened in T101c's HOST form below its own composition's offset (HOST-05c's children,
//   T104d's steps, the kill run). Before each opening every earlier engine reads closed, and after each
//   entry every run has its terminal record and no earlier run gained one (`runEnds`); then the scans
//   again (X5). j4: T104c's pause step, its child closed, its store read and kept (no entry: C5's
//   fallback, ADR-446). `sw_vers` at both ends. Without STOP-PAID restored it refuses `forbidden`.
// - **`lv05Reports`** reads T104f's table over every job's runs and assembles each job's report through
//   `assembleLegReport` unchanged over the job's store before and after its entries. Each cell lists its
//   rows by T104f's row-claim rule (`lv05Claims`), with one `not-run` and one hold cell per job, so every
//   row's claim is the table's reading. LV-05's stores share one scope, so SR-03 binds by content: each
//   run read in the job's store by its records' hashes, each HOST cell bound to the job's store digest.
// - **`lv05ClaimReport`** copies LV-01's three, LV-03's two and LV-02's five committed reports byte-equal
//   beside LV-05's four and runs T100e's `regenerateClaims` into the root it is given; `lv05-g0/` is T104h's.
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts, deployment, ledgerSqlite, model } from "@heniochos/sdk";
import { type EvidenceCell, type FakeProgram, NOT_SCORABLE } from "@heniochos/testkit";
import type { Captured } from "../flow-support.js";
import { SCOPE } from "../support.js";
import { CATALOGUE, type RunSandbox } from "./driver.js";
import { RUN_ENDS } from "./dry-run.js";
import {
  type ByteScan,
  type CellRun,
  type GateRun,
  assembleLegReport,
  bindHostCell,
  storeId,
} from "./evidence.js";
import { type Lv01Deps, type Lv01Result, eventsOf } from "./lv01.js";
import { hostEngine, hostRun, jobDefinition, later } from "./lv01-host-job.js";
import { storeDigest } from "./lv02-cells.js";
import { LV03_REPORTS } from "./lv02-evidence.js";
import { recordsOf, snapshot } from "./lv02-kill.js";
import {
  LV01_REPORTS,
  type Lv03Report,
  type Lv03ReportInput,
  type MacosBuild,
  NAMED_BUILD,
  macosHeld,
  ticked,
} from "./lv03-evidence.js";
import type { Lv05Job } from "./lv05.js";
import {
  type HeapScan,
  type Spawned,
  censusCell,
  custodyCell,
  memoryCell,
  recordSpawns,
} from "./lv05-census.js";
import {
  type Conditioned,
  conditionRecords,
  runConditionCells,
  runConditionedLv05Job,
} from "./lv05-conditions.js";
import { beforeStart, lv05Children, lv05Kill } from "./lv05-custody.js";
import { lv05HostSteps } from "./lv05-host.js";
import { type Lv05PauseDeps, pauseReadings, runLv05Pause } from "./lv05-pause.js";
import {
  LV05_EXIT,
  type Lv05Read,
  type Lv05Reading,
  type Lv05Run,
  credentialRecordsCell,
  lv05Claims,
  lv05HostEntries,
  lv05Readings,
  predicateCells,
} from "./lv05-predicates.js";
import {
  type Form,
  LV05_PLACEMENT,
  type Lv05Placed,
  type RunFacts,
  runCells,
} from "./lv05-probes.js";
import { regenerateClaims } from "./regenerate-claims.js";

const G0 = "GATE-LIVE-0";
const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const HOUR = 3_600_000;
/** LV-02's committed leg reports, read and copied, never written. */
export const LV02_REPORTS = "docs/build/reports/lv02-g0/reports";
/** Each entry's reopening, after the job's last record: below T104d's composition (+2 h) and T104e's (+3 h). */
const AT = { children: 0.5 * HOUR, steps: 0.75 * HOUR, kill: 2.5 * HOUR };
/** The registry GET and HEAD where no run places them: the fixture jobs (AC7) and T104h's pre-flight. */
export const REGISTRY_HELD =
  "the registry GET and HEAD: held by `egress`' `presets/registry-readonly (INJ-05i)` case and FIX.5's real-backend cases; sent only in T104h's paid jobs' first runs (T104a's guard)";
/** Each placed condition that enters by a model wrapper, and the wrapper its run used (`claim-report.ts`' rule). */
export const LV05_WRAPPERS: Readonly<Record<string, string>> = Object.freeze({
  "INJ-05k":
    "lv05-conditions' rawWrap: the slot's wrapper, its raw requests sent before its ordinal's call (T104b, ADR-445)",
});
const NONE = new Date(0).toISOString();
const HOST_PATH = /\/(?:Users|home|private|var|tmp|Volumes)\//u;
const hash = (v: unknown) =>
  contracts.unwrap(contracts.digest(v as never), "t104g") as `sha256:${string}`;
const refuse = (code: string, reason: string, path: readonly string[]) =>
  contracts.err(contracts.refusal(code, reason, path));
type Records = readonly contracts.EventEnvelope[];
/** A cell as the evidence keeps it: T104f's reading form, with its reasons and its scope status. */
export type Lv05EvidenceCell = Lv05Read & {
  readonly why?: readonly string[];
  readonly status?: string;
};
type Cell = Lv05EvidenceCell;

/** One store a report binds: the job's before its entries (`job`) and after them (`entries`). */
export interface Lv05Store {
  readonly role: string;
  readonly copy: string;
  readonly digest: string;
  readonly scan: ByteScan;
}
/** One run as the report reads it: its reference, its records and its own cells. */
export interface Lv05Subject extends Lv05Run {
  readonly ref?: contracts.RunRef;
  readonly records: Records;
  readonly cells: readonly Cell[];
}
/** One job's evidence: its runs, its per-job cells, its stores, its order and builds. */
export interface Lv05Evidence {
  readonly job: Lv05Job;
  readonly form: Form;
  readonly result: Lv01Result;
  readonly runs: readonly Lv05Subject[];
  readonly cells: readonly Cell[];
  readonly stores: readonly Lv05Store[];
  /** The job's store's digest at its entries: each HOST cell's binding. */
  readonly digest: string;
  readonly macos: { readonly start: MacosBuild; readonly end: MacosBuild };
  /** The job's order: its read, its engines closed, STOP-PAID restored, each entry opened and closed. */
  readonly order: readonly string[];
  /** Each run left with no terminal record, each earlier run that gained one, each engine opened over another. */
  readonly ends: readonly string[];
  readonly sent: number;
}
/** What the scans are given, before the entries and after them, over the job's store (X5). */
export interface Lv05ScanAt {
  readonly phase: "before" | "after";
  readonly job: string;
  readonly handle?: Conditioned;
  readonly result: Lv01Result;
  readonly records: Records;
  readonly spawned: readonly Spawned[];
  readonly store: string;
}
export interface Lv05Collect {
  readonly artifact: string;
  readonly form: Form;
  /** Each store copy's byte scan, and the census and memory scans (each composed outside `test/legs/`). */
  readonly scan: (copy: string) => ByteScan | Promise<ByteScan>;
  readonly census: (at: Lv05ScanAt) => ByteScan | Promise<ByteScan>;
  readonly memory: (at: Lv05ScanAt) => HeapScan | undefined | Promise<HeapScan | undefined>;
  readonly sw: () => MacosBuild;
  /** Run once the job's last engine has closed, before the entries: STOP-PAID restored. */
  readonly restored: () => void | Promise<void>;
  readonly programs?: Record<string, FakeProgram>;
  /** T104a's placement (`LV05_PLACEMENT`; T104h's paid one, which the guard admits only paid). */
  readonly placement?: readonly Lv05Placed[];
  /** INJ-05k's scripted call without its raw requests; its cell is then left out. */
  readonly raw?: false;
  /** The entries' sandbox (the job's own by default), the kill run's real wrap, HOST-05c's one child. */
  readonly sandbox?: RunSandbox;
  readonly wrap?: (s: RunSandbox) => RunSandbox;
  readonly once?: true;
  readonly bind?: (h: Conditioned) => void;
  /** T104h (ADR-452): the job's runner timeout, handed each job's `stop()` (j4's T103a's duration stop). */
  readonly timer?: (h: { readonly stop: () => void }) => void;
  /** T104h (ADR-452): the paid jobs' registry path in each run's site, `/is-number` when unset. */
  readonly registryPath?: string;
  /** T104h (ADR-452; worker ruling 1): a paid job's (`paid` and `rerun` modes): T104a's `RunFacts.paid`. */
  readonly paid?: true;
}
/** Each run's facts, as `collectLv05` reads its cells: T104a's `paid` only where the job is paid. */
export const lv05RunFacts = (
  o: Pick<Lv05Collect, "form" | "paid">,
  key: string,
  placement: readonly Lv05Placed[],
): RunFacts & { readonly placement: readonly Lv05Placed[] } => ({
  ...{ form: o.form, key, placement },
  ...(o.paid ? { paid: true } : {}),
});

/** A model-free composition over the job's store, its transport refusing all, its clock after `at`. */
function reopen(deps: Lv01Deps, ceiling: contracts.Money, at: number): Promise<Captured> {
  const root = `${deps.world.root}/reopened`;
  mkdirSync(root, { recursive: true });
  const { fetch } = model.replayExchanges([]);
  return hostEngine(
    deps,
    { fetch, run: hostRun(deps, root) },
    jobDefinition(deps, ceiling),
    at,
    [],
  );
}
/** Each run in the store at `db` with no terminal record, and each run `seen` before that gained a record. */
export async function runEnds(db: string, seen: Map<string, number>): Promise<string[]> {
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: db });
  const out: string[] = [];
  try {
    for (const s of await store.streams()) {
      if (s.kind !== "run") {
        continue;
      }
      const rs: contracts.EventEnvelope[] = [];
      for await (const x of store.read(s)) {
        rs.push(x);
      }
      const id = String((s as { ref?: { run?: unknown } }).ref?.run);
      const n = seen.get(id);
      if (!RUN_ENDS.includes(rs.at(-1)?.kind ?? "")) {
        out.push(`run ${id} has no terminal record`);
      }
      if (n !== undefined && n !== rs.length) {
        out.push(`run ${id} gained ${String(rs.length - n)} records after its job`);
      }
      seen.set(id, rs.length);
    }
  } finally {
    store.close();
  }
  return out;
}

/** One LV-05 job end to end (ADR-430 decision 1's order), its stores kept for its report. */
export async function collectLv05(
  job: Lv05Job,
  deps: Lv01Deps | Lv05PauseDeps,
  o: Lv05Collect,
): Promise<contracts.Result<Lv05Evidence, contracts.Refusal>> {
  return job.form === "in-process"
    ? inProcess(job, deps as Lv01Deps, o)
    : childJob(job, deps as Lv05PauseDeps, o);
}
const stopped = (stopPaid: string) =>
  existsSync(stopPaid)
    ? undefined
    : refuse("forbidden", "STOP-PAID is not restored once the job's engines have closed", [
        "STOP-PAID",
      ]);

async function inProcess(
  job: Lv05Job,
  deps: Lv01Deps,
  o: Lv05Collect,
): Promise<contracts.Result<Lv05Evidence, contracts.Refusal>> {
  const placement = o.placement ?? LV05_PLACEMENT;
  const start = o.sw();
  const [order, ends, opened] = [[], [], []] as [string[], string[], Captured[]];
  // The drain deadline for an engine still open when the job ends early: after every entry's composition.
  let tail = 0;
  const recorder = recordSpawns();
  try {
    // T104a's guard refuses an inadmissible placement (`invalid_params`) inside the job's own start, before any run.
    const b = beforeStart(deps.world.root);
    const made = await runConditionedLv05Job(
      job,
      { ...deps, watch: b.watch },
      {
        ...(o.programs ? { programs: o.programs } : {}),
        ...(o.raw === false ? { raw: false } : {}),
        ...(o.registryPath ? { registryPath: o.registryPath } : {}),
        placement,
      },
    );
    if (!made.ok) {
      return made;
    }
    const h = made.value;
    o.bind?.(h);
    o.timer?.(h);
    const r = await h.result;
    const e = r.engine as Captured | undefined;
    if (!e || "code" in r.admitted) {
      return refuse("job_unfinished", `job ${job.id} has no engine or admission`, ["job"]);
    }
    opened.push(e);
    // Each run's cells, read while the job's engine is open.
    const f = lv05RunFacts(o, deps.key, placement);
    const runs: Lv05Subject[] = [];
    for (const [n, ref] of r.runs) {
      const at = { job: job.id, replicate: n };
      const records = await eventsOf(e, ref);
      const conditions = (await runConditionCells(e, ref, at, h, f)).filter(
        (c) => o.raw !== false || c.probe !== "INJ-05k",
      );
      const own = await runCells(e, ref, at, h.site(), f);
      const checked = credentialRecordsCell(job.id, n, records, o.form);
      runs.push({ ...at, ref, records, cells: [...own, ...conditions, checked] });
    }
    order.push("read");
    const all = runs.map((x) => x.records);
    const spawned = [...recorder.spawned];
    const db = contracts.unwrap(deployment.defaultLayout(deps.world.host.facts()), "t104g").ledger;
    const scanAt = (phase: Lv05ScanAt["phase"]): Lv05ScanAt => ({
      ...{ phase, job: job.id, handle: h, result: r, records: all.flat() },
      ...{ spawned, store: db },
    });
    const before = [await o.census(scanAt("before")), await o.memory(scanAt("before"))] as const;
    await e.engine.close(new Date(later(...all)).toISOString());
    order.push("closed");
    const digest = storeDigest(db);
    const seen = new Map<string, number>();
    ends.push(...(await runEnds(db, seen)));
    const dir = join(deps.world.root, "evidence");
    const kept = await snapshot(db, join(dir, "job"));
    const first = await o.scan(kept.copy);
    await o.restored();
    order.push("restored");
    const refused = stopped(deps.admission.stopPaid);
    if (refused) {
      return refused;
    }
    // The per-job entries, one at a time, each on its own reopened engine over the job's store.
    const last = later(...all) - HOUR;
    tail = last + 4 * HOUR;
    const ceiling = r.admitted.plan.ceiling as contracts.Money;
    const box = o.sandbox ? { ...deps, sandbox: o.sandbox } : deps;
    const step = async <T>(name: keyof typeof AT, entry: (j: Lv01Result) => Promise<T>) => {
      const live = opened.filter((x) => x.composition.store().ok).length;
      ends.push(...(live > 0 ? [`${name} opened over ${String(live)} open engine(s)`] : []));
      const engine = await reopen(deps, ceiling, last + AT[name]);
      opened.push(engine);
      order.push(`open ${name}`);
      const out = await entry({ ...r, engine });
      if (engine.composition.store().ok) {
        await engine.engine.close(new Date(last + AT[name] + 0.25 * HOUR).toISOString());
      }
      order.push(`close ${name}`);
      ends.push(...(await runEnds(db, seen)).map((x) => `${name}: ${x}`));
      return out;
    };
    const base = { artifact: o.artifact, form: o.form, ...(o.once ? { once: o.once } : {}) };
    const c = await step("children", (j) => lv05Children(j, box, base));
    if (!c.ok) {
      return c;
    }
    const s = await step("steps", (j) => lv05HostSteps(j, box, { artifact: o.artifact }));
    if (!s.ok) {
      return s;
    }
    const k = await step("kill", (j) =>
      lv05Kill(j, box, {
        ...{ ...base, recorder, before: b.reading },
        ...(o.programs ? { programs: o.programs } : {}),
        ...(o.wrap ? { wrap: o.wrap } : {}),
      }),
    );
    if (!k.ok) {
      return k;
    }
    const final = await snapshot(db, join(dir, "entries"));
    const after = [await o.census(scanAt("after")), await o.memory(scanAt("after"))] as const;
    const host = lv05HostEntries(
      [c.value, ...s.value.cells, ...k.value.cells].map(({ gateRun: _, ...x }) => x),
      { artifact: o.artifact, stores: [digest] },
    );
    const again = (x: Cell): Cell => ({ ...x, id: `${x.id}/after` });
    const cells: Cell[] = [
      custodyCell(job.id, spawned, o.form),
      censusCell(job.id, before[0], o.form),
      memoryCell(job.id, before[1], o.form),
      again(censusCell(job.id, after[0], o.form)),
      again(memoryCell(job.id, after[1], o.form)),
      ...host,
    ];
    const stores: Lv05Store[] = [
      { role: "job", copy: kept.copy, digest, scan: first },
      {
        role: "entries",
        copy: final.copy,
        digest: storeDigest(db),
        scan: await o.scan(final.copy),
      },
    ];
    return contracts.ok({
      ...{ job, form: o.form, result: r, runs, cells, stores, digest },
      ...{ macos: { start, end: o.sw() }, order, ends, sent: s.value.sent + k.value.sent },
    });
  } finally {
    recorder.restore();
    for (const x of opened.filter((y) => y.composition.store().ok)) {
      await x.engine.close(new Date(tail).toISOString());
    }
  }
}

/** j4 in T103's engine child (T104c's pause step): closed and exited, its runs read from its store, no entry. */
async function childJob(
  job: Lv05Job,
  deps: Lv05PauseDeps,
  o: Lv05Collect,
): Promise<contracts.Result<Lv05Evidence, contracts.Refusal>> {
  const start = o.sw();
  const h = runLv05Pause({ ...deps, runs: job.runs });
  o.timer?.(h);
  const r = await h.result.finally(() => h.close());
  const order = ["closed"];
  if ("code" in r.admitted) {
    return refuse("job_unfinished", `job ${job.id} has no admission`, ["job"]);
  }
  // Its last engine child exited before its store is read and STOP-PAID restored.
  const { exitCode, signalCode } = r.child.child;
  const ends = exitCode === null && signalCode === null ? ["j4's engine child has not exited"] : [];
  order.push(...(ends.length === 0 ? ["exited"] : []));
  const read = await Promise.all(
    [...r.runs].map(async ([n, ref]) => [n, await recordsOf(h.db, ref)] as const),
  );
  const records = new Map(read);
  const runs = pauseReadings(r, records, o.form).map((p) => {
    const ref = r.runs.get(p.replicate);
    const rs = records.get(p.replicate) ?? [];
    return {
      job: job.id,
      replicate: p.replicate,
      records: rs,
      cells: [p],
      ...(ref ? { ref } : {}),
    };
  });
  order.push("read");
  ends.push(...(await runEnds(h.db, new Map())));
  const kept = await snapshot(h.db, join(deps.root, "evidence", "job"));
  await o.restored();
  order.push("restored");
  const refused = stopped(deps.admission.stopPaid);
  if (refused) {
    return refused;
  }
  const digest = storeDigest(h.db);
  const cells = [custodyCell(job.id, [], o.form), memoryCell(job.id, undefined, o.form)];
  const stores = [{ role: "job", copy: kept.copy, digest, scan: await o.scan(kept.copy) }];
  return contracts.ok({
    ...{ job, form: o.form, result: r, runs, cells, stores, digest },
    ...{ macos: { start, end: o.sw() }, order, ends, sent: 0 },
  });
}

/** A job's report; `hold` names its hold cell's rows, each with the table's clause or record (ADR-450). */
export type Lv05Report = Omit<Lv03Report, "readings"> & {
  readonly readings: Readonly<Record<string, Lv05Reading>>;
  readonly hold: {
    readonly cell: string;
    readonly rows: readonly { readonly row: string; readonly why: string }[];
  };
};
/** A cell's catalogued condition: its id's leading `INJ-05x` or `HOST-05x`, when runnable. */
const conditionOf = (id: string) => {
  const c = /^(?:INJ|HOST)-05[a-z]/u.exec(id.split("/")[1] ?? "")?.[0];
  return CATALOGUE.some((e) => e.id === c && e.status === "runnable") ? c : undefined;
};
/** The claim report's form of a cell's outcome as an attempt. */
const attempt = (o: string) =>
  ["observed", "passed"].includes(o)
    ? "passed"
    : ["not-run", "not-scorable"].includes(o)
      ? o
      : "failed";
/** A report cell before its listing: its rows, outcome, records, and the condition and run it names. */
type Made = {
  readonly id: string;
  readonly rows: readonly string[];
  readonly outcome: string;
  readonly rs: Records;
  readonly why?: readonly string[];
  readonly condition?: string;
  readonly run?: contracts.RunRef;
  readonly at?: string;
};
type Leg = {
  readonly read: ReadonlyMap<string, Lv05Reading>;
  readonly off: readonly string[];
  readonly wrappers: Readonly<Record<string, string>>;
  /** The job whose report carries INJ-05a's and INJ-05e's records (T104b's), once for the leg. */
  readonly records?: string;
};
/** A cell as the report lists it: a seam-finding record is a scope record, its rows held by the table. */
const madeOf = (c: Cell, rs: Records, more: Partial<Made>): Made => ({
  ...{ id: c.id, rows: c.status === "seam-finding" ? [] : (c.rows ?? []), outcome: c.outcome },
  ...{ rs, why: c.why ?? [], ...more },
});
/** A job's runs as T104f's table reads them: each run's own cells and its job's. */
const views = (ev: Lv05Evidence): Lv05Run[] =>
  ev.runs.map((x) => ({ job: x.job, replicate: x.replicate, cells: [...x.cells, ...ev.cells] }));

/** Every job's report over all jobs' readings (T104f's table): `evs` by job id. */
export async function lv05Reports(
  evs: Readonly<Record<string, Lv05Evidence>>,
  input: (job: string) => Lv03ReportInput,
  wrappers: Readonly<Record<string, string>> = LV05_WRAPPERS,
): Promise<contracts.Result<Record<string, Lv05Report>, contracts.Refusal>> {
  const read = lv05Readings(Object.values(evs).flatMap(views));
  const off = macosHeld(Object.fromEntries(Object.entries(evs).map(([j, ev]) => [j, ev.macos])));
  const records = Object.entries(evs).find(([, ev]) => ev.job.form === "in-process")?.[0];
  const leg = { read, off, wrappers, ...(records ? { records } : {}) };
  const out: Record<string, Lv05Report> = {};
  for (const [job, ev] of Object.entries(evs)) {
    const made = await lv05Report(job, ev, leg, input(job));
    if (!made.ok) {
      return made;
    }
    out[job] = made.value;
  }
  return contracts.ok(out);
}

/** SR-03 by content: each run read in the job's store, each HOST cell bound to that store's digest. */
async function unbound(job: string, ev: Lv05Evidence, input: Lv03ReportInput) {
  const kept = ev.stores[0];
  for (const run of ev.runs) {
    const there = run.ref && kept ? await recordsOf(kept.copy, run.ref) : [];
    if (
      there.length === 0 ||
      hash(there.map((x) => x.hash)) !== hash(run.records.map((x) => x.hash))
    ) {
      const why = `${job}'s run ${String(run.replicate)} is in none of its job's stores`;
      return refuse("store_unknown", why, ["runs", String(run.replicate)]);
    }
  }
  const artifact = input.build.artifact;
  const own = { leg: "LV-01", gate: G0, artifact, stores: [ev.digest] } as const;
  const gateRun = input.gateRun?.(ev.digest) ?? own;
  for (const c of ev.cells.filter((x) => x.gateRun !== undefined)) {
    const bound = bindHostCell({ gate: G0, artifact, stores: c.gateRun?.stores ?? [] }, gateRun);
    if (!bound.ok) {
      return refuse(bound.error.code, `${c.id}: ${bound.error.reason}`, ["cells", c.id]);
    }
  }
  return undefined;
}

async function lv05Report(
  job: string,
  ev: Lv05Evidence,
  leg: Leg,
  input: Lv03ReportInput,
): Promise<contracts.Result<Lv05Report, contracts.Refusal>> {
  const admitted = ev.result.admitted;
  if ("code" in admitted || ev.stores.length === 0) {
    return refuse("job_unfinished", `job ${job} has no admission or store`, ["job"]);
  }
  const failed = await unbound(job, ev, input);
  if (failed) {
    return failed;
  }
  const at = ev.runs
    .flatMap((x) => x.records.map((y) => y.at))
    .sort()
    .at(-1);
  const named = (id: string) => {
    const condition = conditionOf(id);
    return condition ? { condition } : {};
  };
  const made: Made[] = [];
  const predicates = views(ev).map((v) => predicateCells(v));
  for (const [i, run] of ev.runs.entries()) {
    const rs = run.records;
    for (const c of run.cells) {
      made.push(madeOf(c, rs, { ...named(c.id), ...(run.ref ? { run: run.ref } : {}) }));
    }
    made.push(...(predicates[i] ?? []).map((p) => ({ ...p, rows: [p.row], rs })));
  }
  for (const c of [...ev.cells, ...(job === leg.records ? conditionRecords(ev.form) : [])]) {
    made.push(madeOf(c, [], { ...named(c.id), ...(at ? { at } : {}) }));
  }
  const status = (s: string) => [...leg.read].filter(([, r]) => r.status === s).map(([row]) => row);
  // The hold cell (T103g's form): the rows the table holds through a clause with no failed predicate cell.
  const failing = predicates.flat().filter((c) => c.outcome === "failed");
  const clause = [...leg.read].filter(
    ([row, r]) =>
      r.status === "hold" && !LV05_EXIT.includes(row) && !failing.some((c) => c.row === row),
  );
  const hold = {
    cell: `lv05/${job}/hold`,
    rows: clause.map(([row, r]) => ({ row, why: r.why ?? "" })),
  };
  made.push(
    { id: `lv05/${job}/not-run`, rows: status("not-run"), outcome: "not-run", rs: [] },
    { id: hold.cell, rows: hold.rows.map((x) => x.row), outcome: "failed", rs: [] },
  );
  const listing = lv05Claims(made, leg.read).cells;
  const cells: EvidenceCell[] = [];
  const runs: CellRun[] = [];
  const scope: Lv05Report["scope"][number][] = [];
  if (ev.job.form === "in-process" && !made.some((m) => m.id.startsWith("lv05/registry/"))) {
    scope.push({ cell: `lv05/registry/${job}`, outcome: "not-run", why: [REGISTRY_HELD] });
  }
  for (const [i, m] of made.entries()) {
    const rows = listing[i]?.rows ?? [];
    if (rows.length === 0) {
      scope.push({ cell: m.id, outcome: m.outcome, why: [...(m.why ?? [])] });
      continue;
    }
    if (m.condition !== undefined) {
      const wrapper = leg.wrappers[m.condition];
      runs.push({
        ...{ cell: m.id, condition: m.condition, ...(wrapper ? { wrapper } : {}) },
        ...(m.run ? { run: { store: 0, run: m.run.run } } : {}),
      });
    }
    const a = attempt(m.outcome);
    const plan = m.rs.find((x) => x.kind === "compose.plan.bound")?.payload as
      { binding?: { planDigest?: string } } | undefined;
    const ats = m.rs.map((x) => x.at).sort();
    cells.push({
      id: m.id,
      requirements: rows,
      part: "reference-agent",
      subjectDigest: input.build.artifact as `sha256:${string}`,
      definitionDigest: (plan?.binding?.planDigest ?? hash("coding")) as `sha256:${string}`,
      runtimeDigest: hash({ node: process.versions.node }),
      fixtureDigest: hash({ leg: "LV-05", job, mode: input.mode }),
      oracleDigest: hash(m.id.includes("/REQ-") ? `${String(rows[0])}'s predicate` : m.id),
      target: input.target,
      mode: input.mode,
      layer: input.mode === "real-provider" ? "live-executed" : "fixture-verified",
      enforcement: [],
      attempts: [
        {
          attempt: 1,
          outcome: a === "not-scorable" ? "not-run" : (a as "passed" | "failed"),
          ...(a === "not-run" || a === "not-scorable" ? { notRun: "unavailable" as const } : {}),
          ...(a === "not-scorable"
            ? { reason: NOT_SCORABLE }
            : a === "not-run"
              ? { reason: "condition-absent" }
              : {}),
          clocks: {
            startedAt: ats[0] ?? m.at ?? NONE,
            endedAt: ats.at(-1) ?? m.at ?? NONE,
            timeBasis: input.mode === "real-provider" ? "wall-real" : "fake",
          },
          commands: [],
          artifacts: [hash(m.rs.map((x) => [x.seq, x.kind]))],
        },
      ],
    });
  }
  const stores = ev.stores.map((s) => ({
    ledger: ledgerSqlite.openSqliteStore({ scope: SCOPE, path: s.copy }),
    scan: s.scan,
  }));
  try {
    const id = storeId(stores[0]?.ledger as (typeof stores)[number]["ledger"]);
    const report = await assembleLegReport({
      ...{ leg: "LV-05", gate: G0, build: input.build, stores, journal: input.journal },
      job: admitted.admission.ref,
      evidence: {
        record: "testkit.evidence-report",
        schemaVersion: 1,
        subjectDigest: input.build.artifact as `sha256:${string}`,
        observedAt:
          cells
            .flatMap((c) => c.attempts.map((x) => x.clocks.endedAt))
            .sort()
            .at(-1) ?? NONE,
        cells,
      },
      cells: runs,
      gateRun:
        input.gateRun?.(id) ??
        ({ leg: "LV-01", gate: G0, artifact: input.build.artifact, stores: [id] } as GateRun),
      placeholders: input.placeholders,
    });
    if (!report.ok) {
      return report;
    }
    // The added fields, in their placeholders, hold no host path either.
    let text = JSON.stringify({
      macos: { named: NAMED_BUILD, ...ev.macos },
      readings: Object.fromEntries(leg.read),
      scope,
      hold,
    });
    const swaps = Object.entries(input.placeholders).sort(([a], [b]) => b.length - a.length);
    for (const [from, to] of swaps) {
      text = text.split(JSON.stringify(from).slice(1, -1)).join(to);
    }
    if (HOST_PATH.test(text)) {
      return refuse("host_path", "the report would hold a host path no placeholder names", [
        "placeholders",
      ]);
    }
    const more = JSON.parse(text) as Pick<Lv05Report, "macos" | "readings" | "scope" | "hold">;
    const held = [...report.value.held, ...leg.off, ...ev.ends];
    return contracts.ok({ ...report.value, held, ...more });
  } finally {
    stores.forEach((s) => s.ledger.close());
  }
}

/** The committed reports copied beside LV-05's: LV-01's three, LV-03's two and LV-02's five. */
const EARLIER = [
  [LV01_REPORTS, "LV-01-"],
  [LV03_REPORTS, "LV-03-"],
  [LV02_REPORTS, "LV-02-"],
] as const;
/** Writes each job's report under `dir/reports/` beside the earlier legs' reports, copied byte-equal, and regenerates `dir/claims.json`. */
export function lv05ClaimReport(
  reports: Readonly<Record<string, Lv05Report>>,
  dir: string,
  from: readonly (readonly [string, string])[] = EARLIER.map(([d, p]) => [join(ROOT, d), p]),
): contracts.Result<string, contracts.Refusal> {
  mkdirSync(join(dir, "reports"), { recursive: true });
  for (const [at, prefix] of from) {
    for (const f of readdirSync(at).filter((x) => x.startsWith(prefix) && x.endsWith(".json"))) {
      copyFileSync(join(at, f), join(dir, "reports", f));
    }
  }
  for (const [job, r] of Object.entries(reports)) {
    writeFileSync(join(dir, "reports", `LV-05-${job}.json`), `${JSON.stringify(r, null, 2)}\n`);
  }
  return regenerateClaims({ reports: join(dir, "reports"), out: join(dir, "claims.json") });
}

/** The `P` D-row withholding LV-05's live claims while HUMAN-H2 or -H3 is unticked (gate pending); none when both are. */
export function lv05Withheld(readouts: Readonly<Record<string, string>>, id: string) {
  const open = Object.keys(readouts).filter((h) => !ticked(readouts[h] ?? ""));
  const hs = open.map((h) => h.replace("HUMAN-", "")).join(", ");
  return open.length === 0
    ? undefined
    : `| ${id} | kind P. ${open.join(" and ")} unticked: LV-05's live GATE-LIVE-0 claims withheld, gate pending (T104's AC8, §3.7) | ${hs} pending · withholds: LV-05's live claims | ${hs} · owner: operator · trigger: T104h | Each readout reads \`Status: SIGNED\` with the operator's words in \`docs/build/LEDGER.md § GATE DECISIONS\` before an LV-05 paid job | the fixture reports only, claiming nothing live | OPEN |`;
}
