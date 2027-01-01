// T105f's LV-10 collector (ADR-463), in `collectLv05`'s form (ADR-430 decision 1; ADR-450). `collectLv10`
// runs one job and its per-job entries in one order, kept in `order` as each part ends:
// 1. the job: `runLv10Job` in process, with T105e's steps for `cancel`, or `runC10b` for `c10b`;
// 2. each run read while its engine is open: its records, its charge, its exit and its reservations;
// 3. for `token` alone, in its last step: that read, its engine closed, then INJ-10e's two calls, whose
//    charges join the step's cost, before the journal's own `ended` (`lv10-errors.ts`);
// 4. the job's engine closed, its store copied, and STOP-PAID restored, or it refuses `forbidden`;
// 5. the entries, one at a time, each on a composition of its own over the job's store (`lv10-host.ts`,
//    `lv10-seeds.ts`). After each, every run in that store has its terminal record and no earlier run
//    gained one (`runEnds`).
// Each store an entry, a call or a `bin` step kept of its own is returned by name beside the job's.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { contracts } from "@heniochos/sdk";
import type { Captured } from "../flow-support.js";
import type { World } from "../support.js";
import type { RunSandbox } from "./driver.js";
import { LEG_LIMITS } from "./jobs.js";
import { type Lv01Deps, type Lv01Hooks, type Lv01Result, eventsOf } from "./lv01.js";
import { later } from "./lv01-host-job.js";
import type { Lv02Deps } from "./lv02.js";
import { storeDigest } from "./lv02-cells.js";
import { recordsOf, snapshot, stopGroup } from "./lv02-kill.js";
import type { MacosBuild } from "./lv03-evidence.js";
import { runEnds } from "./lv05-evidence.js";
import { type Lv10Closing, type Lv10Job, type Lv10Key, runLv10Job } from "./lv10.js";
import { type BinStep, ledgerOf, outsideSteps, runIn } from "./lv10-bin.js";
import { accountIn, runC10b } from "./lv10-c10b.js";
import type { BinCondition } from "./lv10-cancel.js";
import { accountOf, conserved } from "./lv10-conserved.js";
import { type Inj10eForm, inj10e } from "./lv10-errors.js";
import { type TypedExit, exitFindings, exitOf } from "./lv10-exits.js";
import type { Handle } from "./lv10-fixture.js";
import { type EntryAt, type Lv10Cell, host10h, host10r, host10v } from "./lv10-host.js";
import { LV10_SEEDS } from "./lv10-seeds.js";
import { lv10Spend, totalOf } from "./lv10-spend.js";

type Records = readonly contracts.EventEnvelope[];
/** One run of the job, read: by its replicate, and by its eval's trial where it has one. */
export interface Lv10Subject {
  readonly replicate: number;
  /** None for a `bin` step's run, which no eval scores (ADR-462 decision 8). */
  readonly trial?: number;
  readonly run: contracts.RunRef;
  readonly records: Records;
  /** What it was charged; none where its records do not say, never zero. */
  readonly spent: contracts.Money | undefined;
  readonly exit: TypedExit;
  readonly findings: readonly string[];
  /** The `bin` step its run was (T105g): its exits, its resume and what it printed. */
  readonly step?: BinStep;
}
/** A store the evidence reads: where it is, and its copy as the job or its entry left it. */
export interface Lv10Store {
  readonly role: string;
  readonly db: string;
  readonly copy: string;
  readonly digest: string;
}
export interface Lv10Evidence {
  readonly job: Lv10Job;
  readonly result: Lv01Result;
  readonly runs: readonly Lv10Subject[];
  readonly cells: readonly Lv10Cell[];
  /** The job's store first, before its entries; then each store of its own, by name. */
  readonly stores: readonly Lv10Store[];
  readonly order: readonly string[];
  /** Each run of the job's store with no terminal record, and each that gained a record after its job. */
  readonly ends: readonly string[];
  readonly macos: { readonly start: MacosBuild; readonly end: MacosBuild };
}
export interface Lv10Collect {
  readonly artifact: string;
  readonly sw: () => MacosBuild;
  /** Run once the job's engine has closed, before its entries: STOP-PAID restored. */
  readonly restored: () => void | Promise<void>;
  /** The job's conditions, given the job as it starts. */
  readonly hooks?: (held: Handle) => Lv01Hooks;
  /** `cancel`'s first steps: `seamStep` at fixture, `binStep` live. */
  readonly step?: (condition: BinCondition) => Promise<BinStep>;
  /** Run on each eval run while its engine is open, for what its store's copy does not give (T105g). */
  readonly whileOpen?: (
    e: Captured,
    at: Pick<Lv10Subject, "replicate" | "records">,
  ) => Promise<void>;
  /** The live job's handle as it starts, in either form, for the job's timer (`collectLv05`'s; T105i, ADR-468). */
  readonly timer?: (h: { readonly stop: () => void }) => void;
  /** INJ-10e's form; its fixture's by default. */
  readonly inj10e?: Inj10eForm;
  /** The entries' sandbox, the job's by default, and the world of an entry with a store of its own. */
  readonly sandbox?: RunSandbox;
  readonly world?: (label: string) => World;
}
type Entry = (at: EntryAt) => Promise<Lv10Cell>;
/** Each job's entries, by name, in order. */
export const LV10_ENTRIES: Readonly<Partial<Record<Lv10Key, Readonly<Record<string, Entry>>>>> =
  Object.freeze({
    step: { "HOST-10v": (at) => host10v(at), ...LV10_SEEDS.step },
    token: { "HOST-10h": (at) => host10h(at) },
    cost: { ...LV10_SEEDS.cost, "HOST-10r": (at) => host10r(at) },
  });

const refuse = (code: string, reason: string, path: string) =>
  contracts.err(contracts.refusal(code, reason, [path]));
/** `journal`, each job's end pushed to `order` as it is recorded. */
const watched = <T extends Pick<Lv01Deps, "admission">>(deps: T, order: string[]): T => {
  const { journal } = deps.admission;
  const record: typeof journal.record = (e) => {
    journal.record(e);
    if (e.kind === "ended") {
      order.push("ended");
    }
  };
  return { ...deps, admission: { ...deps.admission, journal: { ...journal, record } } };
};
const subject = (
  at: Pick<Lv10Subject, "replicate" | "trial" | "run" | "records" | "spent">,
  account: Records,
): Lv10Subject => ({
  ...at,
  exit: exitOf(at.records),
  findings: [...conserved(at.records, account).findings, ...exitFindings(at.records)],
});
const keep = async (role: string, db: string, dir: string): Promise<Lv10Store> => {
  const { copy } = await snapshot(db, join(dir, role));
  return { role, db, copy, digest: storeDigest(copy) };
};
const restored = async (o: Lv10Collect, stopPaid: string, order: string[]) => {
  await o.restored();
  order.push("restored");
  return existsSync(stopPaid)
    ? undefined
    : refuse(
        "forbidden",
        "STOP-PAID is not restored once the job's engine has closed",
        "STOP-PAID",
      );
};

/** One LV-10 job end to end, its entries after it and its stores kept: `c10b` takes `Lv02Deps`. */
export async function collectLv10(
  job: Lv10Job,
  deps: Lv01Deps | Lv02Deps,
  o: Lv10Collect,
): Promise<contracts.Result<Lv10Evidence, contracts.Refusal>> {
  return job.form === "engine-child"
    ? childJob(job, deps as Lv02Deps, o)
    : inProcess(job, deps as Lv01Deps, o);
}

async function inProcess(
  job: Lv10Job,
  given: Lv01Deps,
  o: Lv10Collect,
): Promise<contracts.Result<Lv10Evidence, contracts.Refusal>> {
  const start = o.sw();
  const [order, steps, cells, runs] = [[], [], [], []] as [
    string[],
    BinStep[],
    Lv10Cell[],
    Lv10Subject[],
  ];
  const step = o.step;
  const outside = step
    ? outsideSteps(async (condition) => {
        const done = await step(condition);
        order.push(condition);
        return done;
      }, steps)
    : undefined;
  const deps = watched(outside ? { ...given, outside } : given, order);
  const held: Handle = {};
  /** Reads each run while `e` is open, then closes it. */
  const readAndClose = async (e: Captured) => {
    for (const [trial, run] of held.h?.runs ?? []) {
      const records = await eventsOf(e, run);
      const spend = await lv10Spend(e, run, { tariff: deps.tariff, events: records });
      const at = { replicate: trial + (outside?.steps ?? 0), trial, run, records };
      await o.whileOpen?.(e, at);
      runs.push(subject({ ...at, spent: spend && totalOf(spend) }, await accountOf(e, run)));
    }
    order.push("read");
    await e.engine.close(new Date(later(...runs.map((x) => x.records))).toISOString());
    order.push("closed");
  };
  let refused: contracts.Refusal | undefined;
  const closing: Lv10Closing = async (e) => {
    await readAndClose(e);
    const made = await inj10e(job, deps, LEG_LIMITS.ceiling.full, o.inj10e);
    if (!made.ok) {
      refused = made.error;
      return undefined;
    }
    cells.push(...made.value);
    order.push(...made.value.map((c) => c.id));
    return made.value.reduce<contracts.Money | undefined>(
      (sum, { spent }) => sum && spent && contracts.addMoney(sum, spent),
      { currency: "USD", amount: { coefficient: "0", scale: 0 } },
    );
  };
  const h = runLv10Job(job, deps, o.hooks?.(held), job.id === "token" ? closing : undefined);
  if (!h.ok) {
    return h;
  }
  held.h = h.value;
  o.timer?.(h.value);
  const result = await h.value.result;
  if (!result.engine || "code" in result.admitted) {
    return refuse("job_unfinished", `job ${job.id} has no engine or admission`, "job");
  }
  if (!order.includes("closed")) {
    await readAndClose(result.engine);
  }
  if (refused) {
    return contracts.err(refused);
  }
  const db = ledgerOf(deps.world);
  const dir = join(deps.world.root, "evidence");
  const stores = [await keep("job", db, dir)];
  const seen = new Map<string, number>();
  const ends = await runEnds(db, seen);
  // Each `bin` step's run, read again from its own home once the job has ended.
  for (const [i, step] of steps.entries()) {
    const { condition, db: at, rs, spend } = step;
    if (at === undefined) {
      return refuse("job_unfinished", `${condition}'s step names no store`, "step");
    }
    const run = await runIn(at);
    const records = await recordsOf(at, run);
    const spent = spend && totalOf(spend);
    const read = subject(
      { replicate: i + 1, run, records, spent },
      await accountIn(at, run, records),
    );
    const moved = records.length === rs.length ? [] : ["its records changed after its step"];
    runs.push({ ...read, step, findings: [...read.findings, ...moved] });
    stores.push(await keep(`bin-${condition}`, at, dir));
  }
  const stopped = await restored(o, deps.admission.stopPaid, order);
  if (stopped) {
    return stopped;
  }
  // An entry steps from the store's last record (`entered`), never on a live job's wall clock (T105i, ADR-468).
  const { clock: _clock, ...entering } = deps;
  const at: EntryAt = {
    job: job.id,
    deps: o.sandbox ? { ...entering, sandbox: o.sandbox } : entering,
    ceiling: LEG_LIMITS.ceiling.full,
    artifact: o.artifact,
    store: storeDigest(db),
    after: later(...runs.map((x) => x.records)),
    ...(o.world ? { world: o.world } : {}),
  };
  for (const [name, entry] of Object.entries(LV10_ENTRIES[job.id] ?? {})) {
    cells.push(await entry(at));
    order.push(name);
    ends.push(...(await runEnds(db, seen)));
  }
  for (const { store } of cells) {
    if (store) {
      stores.push(await keep(store.role, store.db, dir));
    }
  }
  const macos = { start, end: o.sw() };
  runs.sort((a, b) => a.replicate - b.replicate);
  return contracts.ok({ job, result, runs, cells, stores, order, ends, macos });
}

/** `c10b`: its runs read in the store of T103's engine children, which end before STOP-PAID's return. */
async function childJob(
  job: Lv10Job,
  given: Lv02Deps,
  o: Lv10Collect,
): Promise<contracts.Result<Lv10Evidence, contracts.Refusal>> {
  const start = o.sw();
  const order: string[] = [];
  const deps = watched(given, order);
  const h = runC10b(deps);
  o.timer?.(h);
  let isClosed = false;
  try {
    const result = await h.result;
    if ("code" in result.admitted) {
      return contracts.err(result.admitted);
    }
    const runs: Lv10Subject[] = [];
    for (const [replicate, run] of result.runs) {
      const records = await recordsOf(h.db, run);
      const s = result.spend.find((x) => x.replicate === replicate);
      const spent = s && contracts.addMoney(s.priced, s.estimated);
      const at = { replicate, trial: replicate, run, records, spent };
      runs.push(subject(at, await accountIn(h.db, run, records)));
    }
    order.push("read");
    await h.close();
    isClosed = true;
    order.push("closed");
    const ends = await runEnds(h.db, new Map());
    const stores = [await keep("job", h.db, join(deps.dir, "evidence"))];
    for (const k of result.kills) {
      stores.push({
        role: `kill-${String(k.replicate)}`,
        db: h.db,
        copy: k.copy,
        digest: storeDigest(k.copy),
      });
    }
    const stopped = await restored(o, deps.admission.stopPaid, order);
    const macos = { start, end: o.sw() };
    return stopped ?? contracts.ok({ job, result, runs, cells: [], stores, order, ends, macos });
  } finally {
    if (!isClosed) {
      void h.result.then(
        (r) => r.children.forEach((c) => stopGroup(c)),
        () => undefined,
      );
    }
  }
}
