// T103e's CELL-02c job and LV-02's HOST cells (ADR-438), over T103's engine child and kill step, T103a's
// jobs and step, T103b to T103d's readings (ADR-432 to ADR-437) and T101c's HOST form (ADR-412):
// - **CELL-02c** (`runCellJob`; ruling 1 for T103e, point 2): trial 1's subject, started unattended by the
//   first child's runner, is killed at B3 by the child's handle; trial 2's, started by the second child
//   (unbound: its sweep's resume of trial 1 is refused `eval_operation_unmapped`, appending nothing, and its
//   runner waits on trial 1), is held before the transport (the `held` aim) and drained, its lease
//   released; trial 3's, started by the third, attended with its `edit` asked, is killed by its handle once
//   its suspension at the ask's wait is its last record (a drain there loses the wait). One restart follows,
//   its engine built with the job's eval bound (FIX.18): its start-up sweep advances trials 1 and 2 on their
//   case's inputs and skips trial 3 (`waiting`), and its runner scores each once. The job then reads trial
//   3 (its standing, its approval pending with its original deadline, its head unmoved) and cancels it.
// - **INJ-02s's unattended branch** (`LV02_UNATTENDED`, `unattendedHolds`): a scope record, never a pass;
//   its case reads the residency, the B3 unknown's `workspace` boundary surfaced, and the run going on.
// - **The HOST cells and the per-job entries** (`hostEntries`): HOST-02r, HOST-02q, HOST-02f (on `b4`) and
//   T101b's per-job checks, each over its own scratch copy of the job's store in T101c's HOST form at its
//   offset after the job's last record, one at a time, each bound through `bindHostCell`. HOST-02f's
//   patches 2 and 3 are read typed; patches 1 and 4 are scope records (`HOST02F_HELD`; worker ruling 2).
// No step calls `glob` or `grep` (D-T101e-6); no reading writes a host path.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  contracts,
  createCompositionHost,
  deployment,
  effectsReplay,
  ledger,
  ledgerSqlite,
  model,
} from "@heniochos/sdk";
import { SCOPE, world } from "../support.js";
import type { Captured } from "../flow-support.js";
import { type GateRun, bindHostCell, storeId } from "./evidence.js";
import type { ClaimStatus } from "./claim-report.js";
import { type LegRun, admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { type Lv01Deps, type Lv01Result, lv01Pacer } from "./lv01.js";
import { afterJobChecks } from "./lv01-checks.js";
import { fixtureDeps } from "./lv01-fixture-support.js";
import { hostEngine, hostRun, jobDefinition } from "./lv01-host-job.js";
import { type Lv02Deps, type Lv02Job, type Lv02Spend, lv02Input, lv02Trials } from "./lv02.js";
import type { Lv02Record } from "./lv02-conditions.js";
import { serveGate } from "./lv02-gate.js";
import {
  type ChildMessage,
  type EngineInput,
  type EngineJob,
  type Kill,
  type Spawned,
  type Started,
  emptied,
  killOnAim,
  snapshot,
  spawnEngine,
  stopGroup,
} from "./lv02-kill.js";

type Records = readonly contracts.EventEnvelope[];
const B3_ARGV = ["/usr/bin/env", "sleep", "60"];
/** Trial 3's asked `edit`: one change to `ts-07-large-output`'s source file, never its protected test. */
export const PARKED_EDIT = {
  path: "src/readings.ts",
  old_text: "return { station, date, hour: 0, celsius: Number(first) };",
  new_text: "return { station, date, hour: 1, celsius: Number(first) };",
};
/** What one restart's job read: each child's step, and the trial the job cancels. */
export interface CellRead {
  kill?: Kill;
  /** The kill's snapshot copy, and the parked run's before the restart. */
  copies: { kill?: string; parked?: string };
  /** Each child's own start of its trial: its run and every answer it was given. */
  trials: ChildMessage[];
  /** Trial 2's drain report. */
  drains: ChildMessage[];
  /** Trial 3's run at its approval wait, as its child read it before its kill. */
  parked?: ChildMessage;
  /** Trial 3 as the restarted engine read it before its cancel, and the cancel's answer. */
  standing?: ChildMessage | undefined;
  cancelled?: ChildMessage | undefined;
}
export interface CellResult extends Lv01Result {
  readonly read: CellRead;
  readonly spend: readonly (Lv02Spend & { readonly replicate: number })[];
  readonly children: readonly Spawned[];
  readonly started: readonly Started[];
  readonly stopped: () => contracts.Refusal | undefined;
}
const WAIT_MS = 30 * 60_000;

/** CELL-02c's job (`c02c`) in engine children over `deps.root`: its construction in step 1, each step's cost its run's. */
export function runCellJob(j: Lv02Job, deps: Lv02Deps) {
  const trials = lv02Trials(j);
  const pacer = lv01Pacer(trials);
  const runs = new Map<number, contracts.RunRef>();
  const [children, started] = [[] as Spawned[], [] as Started[]];
  const read: CellRead = { copies: {}, trials: [], drains: [] };
  const spend: CellResult["spend"][number][] = [];
  const granted = { n: 0 };
  const ms = deps.ms ?? WAIT_MS;
  // Every child's composition clock from the job's start (T103c's form): an ask's deadline is the host's.
  const clock = Date.now();
  let report: Lv01Result["report"];
  let stopped: contracts.Refusal | undefined;
  const halt = (why: string) => {
    stopped ??= contracts.refusal("not_admitted", why, ["trial"]);
    pacer.close(stopped);
  };
  const spawn = (more: Partial<EngineJob>, input: Partial<EngineInput> = {}) => {
    const job: EngineJob = {
      id: j.id,
      case: j.case,
      runs: j.runs,
      cell: j.cell ?? "",
      clock,
      ...more,
    };
    const s = spawnEngine(
      {
        mode: input.run ? "resume" : "start",
        root: deps.root,
        op: trials[0] as string,
        key: deps.key.name,
        ...input,
        ...deps.input,
        job: { ...job, ...deps.child },
      },
      { key: deps.key, allowed: deps.allowed, dir: deps.dir, started },
    );
    serveGate(s.child, pacer, granted);
    s.child.on("message", (m: ChildMessage) => {
      if (m?.t === "run") {
        runs.set(m.replicate as number, m.run as contracts.RunRef);
      } else if (m?.t === "trial") {
        read.trials.push(m);
      } else if (m?.t === "report") {
        report = m.report as Lv01Result["report"];
        pacer.done();
      }
    });
    children.push(s);
    return s;
  };
  /** `m` sent to child `s`, and its next new message `t`, bounded. */
  const asked = async (s: Spawned, m: object, t: string) => {
    const of = () => s.messages.filter((x) => x.t === t);
    const seen = of().length;
    if (s.child.connected) {
      s.child.send(m);
    }
    for (let n = 0; n * 25 < ms && of().length === seen && s.child.connected; n += 1) {
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    return of()[seen];
  };
  /** Child `s` held at its aim on replicate `r`, then drained; its channel closed and its group emptied. */
  const drain = async (s: Spawned, r: number) => {
    const aim = await s.next("aim", ms);
    const d = aim?.replicate === r ? await asked(s, { t: "drain" }, "drained") : undefined;
    read.drains.push({ t: "drained", replicate: r, ...d });
    if (s.child.connected) {
      s.child.disconnect();
    }
    await s.exited;
    return d !== undefined && (await emptied(s.child.pid as number));
  };
  /**
   * Child `s` at trial 3's ask, once its run's suspension at the approval wait is committed (the run's last
   * record, naming its wait), killed by its handle: a drain would suspend it again with no wait, so the
   * sweep would advance it; killed, its lease's holder is dead and its standing `waiting`.
   */
  const parked = async (s: Spawned) => {
    const aim = await s.next("aim", ms);
    const run = runs.get(3);
    let at: ChildMessage | undefined;
    for (let n = 0; aim?.replicate === 3 && run && n * 100 < ms && !at; n += 1) {
      const m = await asked(s, { t: "standing", run }, "standing");
      const [kind, waits] = (m?.last as [string?, number?] | undefined) ?? [];
      at = kind === "ledger.run.suspended" && (waits ?? 0) > 0 ? m : undefined;
      await new Promise((resolve) => setTimeout(resolve, at ? 0 : 100));
    }
    s.child.kill("SIGKILL");
    await s.exited;
    read.parked = { t: "parked", ...at, signal: s.child.signalCode };
    return (
      at !== undefined && s.child.signalCode === "SIGKILL" && (await emptied(s.child.pid as number))
    );
  };
  const host = createCompositionHost({ home: () => join(deps.root, "home") });
  const layout = deployment.defaultLayout(host.facts());
  const db = layout.ok ? layout.value.ledger : "";
  const paused = () => existsSync(deps.admission.stopPaid);
  /** Step 1: the three subjects, the restart, the third trial read and cancelled, then each run's spend. */
  const construct = async (at: LegRun) => {
    for (const run of [1, 2, 3]) {
      void pacer.open({ ...at, run });
    }
    const c1 = spawn({ aimAt: 1, at: 1 }, { aim: "b3", argv: B3_ARGV });
    read.kill = await killOnAim(c1, ms);
    if (read.kill.signal !== "SIGKILL" || read.kill.aim?.replicate !== 1) {
      stopGroup(c1);
      return halt("trial 1 was not killed at its B3 aim");
    }
    read.copies.kill = (await snapshot(db, join(deps.dir, "kill-1"), deps.scan)).copy;
    if (paused() || !(await drain(spawn({ aimAt: 2, starts: 2 }, { aim: "held" }), 2))) {
      return halt("trial 2 was not drained at its held request");
    }
    const parks = { aimAt: 3, at: 1, starts: 3, parks: 3, edit: PARKED_EDIT };
    if (paused() || !(await parked(spawn(parks, { aim: "appr" })))) {
      return halt("trial 3 was not killed at its approval wait");
    }
    read.copies.parked = (await snapshot(db, join(deps.dir, "parked"))).copy;
    const [one, two, three] = [runs.get(1), runs.get(2), runs.get(3)];
    if (!one || !two || !three || paused()) {
      return halt("a trial's run is not named");
    }
    // The restart: its engine built with the job's eval bound, its sweep resuming trials 1 and 2.
    const restart = { bound: true, reattach: true, mapped: [two, three], parks: 3 };
    const r = spawn({ ...restart, edit: PARKED_EDIT }, { run: one });
    for (let n = 0; n * 500 < ms && !read.standing; n += 1) {
      const s = await asked(r, { t: "standing", run: three }, "standing");
      const open = (s?.open as string[] | undefined) ?? [];
      read.standing = open.length === 1 && open[0] === three.run ? s : undefined;
      await new Promise((resolve) => setTimeout(resolve, read.standing ? 0 : 500));
    }
    read.cancelled = await asked(r, { t: "cancel", run: three }, "cancelled");
    await r.next("report", ms);
    for (const [replicate, run] of runs) {
      const s = (await asked(r, { t: "spend", run }, "spent")) as Partial<Lv02Spend> | undefined;
      if (s?.priced && s.estimated) {
        spend.push({ replicate, priced: s.priced, estimated: s.estimated });
      }
    }
  };
  const result = (async (): Promise<CellResult> => {
    const base = { job: j, runs, refused: pacer.refused, read, spend, children, started };
    const ended = { ...base, stopped: () => stopped };
    const plan = planLegJob(lv02Input(j, deps.key.name));
    const admitted = "code" in plan ? plan : admitLegJob(plan, deps.admission);
    if ("code" in admitted) {
      return { ...ended, admitted };
    }
    const record = await runLegJob(admitted, {
      journal: deps.admission.journal,
      stopPaid: deps.admission.stopPaid,
      clock: deps.now,
      stopped: () => stopped,
      step: async (at) => {
        await (at.run === 1 ? construct(at) : undefined);
        const s = spend.find((x) => x.replicate === at.run);
        return s ? { cost: contracts.addMoney(s.priced, s.estimated) } : {};
      },
    });
    pacer.close(
      stopped ?? record.reason ?? contracts.refusal("not_admitted", "the job has ended", ["job"]),
    );
    return { ...ended, admitted, record, ...(report ? { report } : {}) };
  })();
  const close = async () => {
    children.forEach((c) => c.child.connected && c.child.disconnect());
    await Promise.all(children.map((c) => c.exited));
    return Promise.all(children.map((c) => emptied(c.child.pid as number)));
  };
  // T103h (ADR-441): the job's timer stops the job as T103a's `stop()` does.
  const stop = () => {
    const why = "the job's runner timeout stops it";
    stopped ??= contracts.refusal("budget_exhausted", why, ["limits", "duration"]);
    pacer.close(stopped);
  };
  return { result, close, runs, db, stop };
}

/** INJ-02s's unattended branch at GATE-LIVE-0 (ruling 1 for T103e, point 3): a scope record, never a pass. */
export const LV02_UNATTENDED: Lv02Record = Object.freeze({
  condition: "INJ-02s",
  status: "not-scorable",
  why: "LV-02's job world holds no public call with an `external` boundary a scripted step can propose: the built-in `shell` is `irreversible`, `none`, `workspace` (`tools`' `src/coding.ts:354`), so CELL-02c's unattended run's B3 unknown surfaces and the run goes on; only an `external` unknown fails an unattended continuation (`authority`'s `unknownPolicy`, `src/operations.ts:132–136`)",
  runs: "on REC.2's answer to D-T103e-1",
  rows: Object.freeze(["REQ-SEC-635"]),
});
/** The record's rows' claims: missing data, so each holds (T103c's `recordClaims` form). */
export const unattendedClaims = (r = LV02_UNATTENDED): ReadonlyMap<string, ClaimStatus> =>
  new Map(r.status === "not-scorable" ? r.rows.map((row) => [row, "hold"] as const) : []);
type Body = {
  readonly mode?: string;
  readonly tool?: { readonly id?: string };
  readonly delivery?: { readonly boundary?: string; readonly recovery?: { onUnknown?: string } };
  readonly outcome?: { readonly kind?: string };
  readonly reason?: string;
};
const body = (r: contracts.EventEnvelope | undefined) => (r?.payload ?? {}) as Body;
const ordinalOf = (r: contracts.EventEnvelope | undefined) =>
  (r?.scope as { effect?: number } | undefined)?.effect;
/**
 * INJ-02s's unattended branch (AC2) over the restarted run's records: its residency unattended, its B3
 * `shell` effect's boundary `workspace` with the `surface` policy, settled `unknown` after its resume, and the
 * run going on past it to one end that is not `failed`/`unresolved_effects`.
 */
export function unattendedHolds(rs: Records): string[] {
  const resumed = rs.findIndex((r) => r.kind === "ledger.run.resumed");
  const intent = rs.find(
    (r) => r.kind === "effects.effect.intended" && body(r).tool?.id === "shell",
  );
  const n = ordinalOf(intent);
  const settled = rs.findIndex(
    (r, i) => i > resumed && r.kind === "effects.effect.settled" && ordinalOf(r) === n,
  );
  const end = rs.at(-1);
  const holds: [string, boolean][] = [
    ["residency", body(rs.find((r) => r.kind === "authority.grants.bound")).mode !== "unattended"],
    ["boundary", body(intent).delivery?.boundary !== "workspace"],
    ["surfaced", body(intent).delivery?.recovery?.onUnknown !== "surface"],
    ["unknown", resumed < 0 || settled < 0 || body(rs[settled]).outcome?.kind !== "unknown"],
    [
      "went-on",
      !rs.some((r, i) => i > settled && r.kind === "model.call.requested") ||
        (end?.kind === "ledger.run.failed" && body(end).reason === "unresolved_effects"),
    ],
  ];
  return holds.filter(([, failed]) => failed).map(([name]) => name);
}

/** Each per-job entry's offset after its job's last record (ADR-428 decision 10; `collectLv03`'s `HOURS`). */
export const ENTRY_HOURS = Object.freeze({
  "HOST-02r": 1.5,
  "HOST-02q": 2.5,
  "HOST-02f": 5,
  T101b: 5,
});
type Condition = keyof typeof ENTRY_HOURS;
/** One per-job entry's cell: its typed reading, its HOST input, its source store's digest and binding. */
export interface EntryCell {
  readonly id: string;
  readonly condition: Condition;
  readonly outcome: "observed" | "failed" | "not-scorable";
  readonly why: readonly string[];
  readonly rows: readonly string[];
  /** The cell's HOST input, by name. */
  readonly input: string;
  /** The job's store's digest, read before the copy was made (the cell's source). */
  readonly source: string;
  readonly at: string;
  readonly gateRun?: GateRun;
  readonly read: unknown;
}
const ROWS: Readonly<Record<Condition, readonly string[]>> = {
  "HOST-02r": ["REQ-POS-903"],
  "HOST-02q": ["REQ-RUN-442"],
  "HOST-02f": ["REQ-RUN-114", "REQ-POS-817", "REQ-POS-606", "REQ-RUN-308"],
  T101b: [],
};
/** The store at `db`'s files (its write-ahead index aside, which a reader rewrites), digested in order. */
export function storeDigest(db: string): string {
  const h = createHash("sha256");
  for (const f of ledgerSqlite.storeFiles(db).filter((x) => !x.path.endsWith("-shm"))) {
    h.update(basename(f.path)).update(readFileSync(f.path));
  }
  return `sha256:${h.digest("hex")}`;
}
/** The store at `db` copied into a fresh world's own layout under `label`, never opened in place. */
function copied(db: string, label: string) {
  const w = world(label);
  const layout = contracts.unwrap(deployment.defaultLayout(w.host.facts()), "t103e");
  mkdirSync(dirname(layout.ledger), { recursive: true });
  for (const f of ledgerSqlite.storeFiles(db)) {
    copyFileSync(f.path, join(dirname(layout.ledger), basename(f.path)));
  }
  return { w, db: layout.ledger };
}
/** Every run stream's records in the store at `path` (a copy), each read in order. */
async function storeRuns(path: string) {
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path });
  const out = new Map<string, contracts.EventEnvelope[]>();
  try {
    for (const s of await store.streams()) {
      const rs: contracts.EventEnvelope[] = [];
      for await (const e of s.kind === "run" ? store.read(s as never) : []) {
        rs.push(e);
      }
      out.set((s.ref as contracts.RunRef).run, rs);
    }
    return { out, id: storeId(store) };
  } finally {
    store.close();
  }
}
/** Each stream of `store` with its head (seq and hash): a read appends nothing, so two readings match. */
async function heads(store: ledger.StoreAdapter): Promise<string[]> {
  const out: string[] = [];
  for (const s of await store.streams()) {
    const state = await store.state(s);
    const h = state?.head.kind === "committed" ? [state.head.seq, state.head.hash] : [0];
    out.push(`${String((s.ref as { run?: string }).run ?? s.kind)} ${h.join(" ")}`);
  }
  return out.sort();
}
/** The store's adapter with `describe()` declaring no atomic writer fence: every other field, the scope and each method its own. */
export function unfenced(store: ledger.StoreAdapter): ledger.StoreAdapter {
  return new Proxy(store, {
    get(t, k) {
      if (k === "describe") {
        return () => {
          const d = t.describe();
          return { ...d, capabilities: { ...d.capabilities, atomicFencedAppend: false } };
        };
      }
      const v: unknown = Reflect.get(t, k, t);
      return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
    },
  });
}
/** `createLedger` at `workers` over `store`: its refusal's code and path, or `admitted`. */
function started(workers: number, store: ledger.StoreAdapter) {
  try {
    ledger.createLedger({ workers }, { store });
    return ["admitted"];
  } catch (e) {
    const r = (e as contracts.RefusedError).refusal;
    return [r?.code, ...(r?.path ?? [])];
  }
}
/**
 * HOST-02r (AC3; ruling 1 for T103e, point 4): `ledger`'s public `createLedger` at two workers over the
 * HOST composition's store (the job store's scratch copy) behind `unfenced`: refused `fence_unavailable`
 * at `["deps","store"]` before any append, the copy's heads and files unchanged; at one worker the same
 * wrapper reads `store_unfenced`, the workers-gated branch's control.
 */
async function host02r(e: Captured, db: string) {
  const live = contracts.unwrap(e.composition.store(), "t103e");
  const before = [await heads(live.store), storeDigest(db)];
  const wrapped = unfenced(live.store);
  const read = { two: started(2, wrapped), one: started(1, wrapped) };
  const after = [await heads(live.store), storeDigest(db)];
  const why = [
    ...(read.two.join() === "fence_unavailable,deps,store"
      ? []
      : [`two workers: ${read.two.join()}`]),
    ...(read.one[0] === "store_unfenced" ? [] : [`one worker: ${read.one.join()}`]),
    ...(JSON.stringify(before) === JSON.stringify(after) ? [] : ["the copy moved"]),
  ];
  return {
    why,
    read,
    input:
      "createLedger({ workers: 2 }) over the copy's store with describe() declaring no atomicFencedAppend",
  };
}
/**
 * HOST-02q (AC4): the public inspect (`effectsReplay.inspect`, T38) of every run of the copy at its first, middle
 * and last positions, twice each: each pair identical, each chain verified, the store's heads unmoved.
 */
async function host02q(e: Captured) {
  const live = contracts.unwrap(e.composition.store(), "t103e");
  const L = live.ledger;
  const deps = {
    reader: L.reader,
    verify: (r: contracts.RunRef) => L.verify({ kind: "run", ref: r } as never),
  };
  const before = await heads(live.store);
  const views: string[][] = [];
  for (const s of await live.store.streams()) {
    if (s.kind !== "run") {
      continue;
    }
    const run = s.ref as contracts.RunRef;
    const head = (await L.reader.head(run)).seq;
    for (const at of [...new Set([1, Math.ceil(head / 2), head])]) {
      const pair: string[] = [];
      for (const _ of [1, 2]) {
        const v = await effectsReplay.inspect(deps as never, run, { at });
        pair.push(
          v.ok ? `${v.value.chain.kind} ${JSON.stringify(v.value)}` : `refused ${v.error.code}`,
        );
      }
      views.push(pair);
    }
  }
  const after = await heads(live.store);
  const why = [
    ...views.filter(([a, b]) => a !== b).map(() => "two inspects differ"),
    ...views.filter(([a]) => !a?.startsWith("verified ")).map(() => "a chain not verified"),
    ...(views.length > 0 ? [] : ["no position inspected"]),
    ...(JSON.stringify(before) === JSON.stringify(after) ? [] : ["the head moved"]),
  ];
  return {
    why,
    read: { positions: views.length },
    input: "effectsReplay.inspect at each run's first, middle and last positions, twice",
  };
}
type Envelope = contracts.EventEnvelope;
/** One record patch: the record of the run's stream it rewrites, and its rewritten form. */
interface RecordPatch {
  readonly pick: (rs: Records) => Envelope | undefined;
  readonly edit: (e: Envelope, rs: Records) => Envelope;
}
/**
 * The fixture patcher (worker ruling 1 for T103e, point 2): `db`, a scratch copy, rewritten by
 * `node:sqlite`: one record of `run`'s stream rewritten and its chain from there re-hashed with the public
 * `ledger.chainHash`, the stream's head (and terminal) hash with it. Each original link is recomputed
 * first; one that does not recompute stops the patch. Its why, or nothing once written.
 */
async function patchRecord(db: string, run: contracts.RunRef, p: RecordPatch) {
  const rs = (await storeRuns(db)).out.get(run.run) ?? [];
  const target = p.pick(rs);
  if (!target) {
    return "no record to patch";
  }
  const edited = p.edit(target, rs);
  const links: [number, string][] = [];
  let prev = target.previous as contracts.Digest;
  for (const e of rs.filter((x) => x.seq >= target.seq)) {
    const own = await ledger.chainHash(e.previous as contracts.Digest, ledger.chainRecord(e));
    const link = await ledger.chainHash(prev, ledger.chainRecord(e === target ? edited : e));
    if (!own.ok || own.value !== e.hash || !link.ok) {
      return `link ${e.seq} does not recompute`;
    }
    prev = link.value;
    links.push([e.seq, link.value]);
  }
  const sql = new DatabaseSync(db);
  try {
    const row = sql.prepare("SELECT stream FROM runs WHERE run = ?").get(run.run);
    const stream = (row as { stream?: number } | undefined)?.stream ?? -1;
    const at = (q: string, ...v: (string | number)[]) => sql.prepare(q).run(...v);
    sql.exec("BEGIN");
    const schema = (edited.schema as { id: string }).id;
    at(
      "UPDATE events SET schema_id = ?, body = ? WHERE stream = ? AND seq = ?",
      schema,
      JSON.stringify(edited.payload),
      stream,
      target.seq,
    );
    for (const [seq, hash] of links) {
      at("UPDATE events SET hash = ? WHERE stream = ? AND seq = ?", hash, stream, seq);
    }
    at("UPDATE streams SET head_hash = ? WHERE id = ?", prev, stream);
    at("UPDATE streams SET terminal_hash = ? WHERE id = ? AND terminal IS NOT NULL", prev, stream);
    sql.exec("COMMIT");
  } finally {
    sql.close();
  }
  return undefined;
}
/** REQ-POS-606's patch (deliverable 5): the run's last record stamped with an unknown version of its schema. */
const SCHEMA_PATCH: RecordPatch = {
  pick: (rs) => rs.at(-1),
  edit: (e) => {
    const id = (e.schema as { id: string }).id.replace(/@\d+$/u, "@99");
    return { ...e, schema: { ...(e.schema as object), id } } as Envelope;
  },
};
/**
 * HOST-02f's patches 1 and 4 at GATE-LIVE-0 (worker ruling 2 for T103e, point 1): scope records in
 * HOST-01v's form (D-T101d-1), each listing no passing row; REQ-RUN-114 and REQ-RUN-308 read `not-run`.
 */
export const HOST02F_HELD = Object.freeze({
  plan: Object.freeze({
    row: "REQ-RUN-114",
    why: "held at GATE-LIVE-0: the composed resume never reads the Resumer's journal outcome (`effects`' `resume.ts:841–885`; nothing in `sdk`'s `src/defaults` or `kernel`'s `src` reads it), so a replay divergence is never surfaced (HOST-01v's gap, D-T101d-1); REQ-RUN-114 reads not-run",
  }),
  args: Object.freeze({
    row: "REQ-RUN-308",
    why: "held at GATE-LIVE-0: recovery rebuilds the presented call from the same intent it checks against (`sdk`'s `run-takeover.ts:261–277`, `run-tools.ts:1006–1015`), so `digest_mismatch` (`effects`' `gate.ts:1194–1199`) cannot be reached, and a step it cannot rebuild leaves the run open with no terminal (`composed-run.ts:1801–1808`); REQ-RUN-308 reads not-run",
  }),
});
/** The two held rows' readings at GATE-LIVE-0: `not-run`, never a pass. */
export const heldClaims = (held = HOST02F_HELD): ReadonlyMap<string, ClaimStatus> =>
  new Map(Object.values(held).map((h) => [h.row, "not-run"]));
/** REQ-POS-817's patch: the copy's store schema stamped one past this code's, its minimum reader with it. */
function stampNewer(db: string) {
  const sql = new DatabaseSync(db);
  try {
    const v = Number(
      (sql.prepare("PRAGMA user_version").get() as { user_version?: number })?.user_version ?? 0,
    );
    sql.exec(`PRAGMA user_version=${v + 1}`);
    sql.prepare("UPDATE stores SET min_reader = ?").run(v + 1);
  } finally {
    sql.close();
  }
}
/** One job as the per-job entries read it: its store and world root, its children, and the `b4` kill. */
export interface EntriesJob {
  readonly job: Lv02Job;
  readonly db: string;
  readonly children: readonly Spawned[];
  readonly ceiling: contracts.Money;
  /** The `b4` kill's snapshot (HOST-02f's source), its run not ended. */
  readonly kill?: { readonly copy: string; readonly run: contracts.RunRef };
}
export interface EntriesInput {
  readonly jobs: readonly EntriesJob[];
  readonly artifact: string;
  readonly stopPaid: string;
  /**
   * T103h (ADR-441; worker ruling 1): the hosts the job may reach, for T101b's destination check. A paid job
   * gives its provider's (`[HAIKU_HOST]`, as LV-01's job does); a fixture job none (the default).
   */
  readonly hosts?: readonly string[];
}
export interface Entries {
  readonly cells: readonly EntryCell[];
  /** Each entry's composition or child opened and closed, in turn. */
  readonly opened: readonly string[];
  /** Requests the HOST compositions' transport was asked (each refused in process). */
  readonly sent: () => number;
}
type Reading = {
  readonly why: readonly string[];
  readonly read: unknown;
  readonly input: string;
  /** A patch's own row (HOST-02f), read against its statement. */
  readonly rows?: readonly string[];
};
const STRUCTURAL = { read: { store: 1, records: 1, blobs: 1 }, found: [], vacuous: [], missed: [] };
/** A thrown refusal's code, or the first word of its message (the composition's start error). */
const codeOf = (e: unknown) =>
  (e as contracts.RefusedError).refusal?.code ??
  (e instanceof Error ? e.message.split(" ")[0] : "thrown");
/**
 * The per-job entries (deliverable 6; ADR-430 decision 1): for each job, once every engine child has exited
 * and STOP-PAID is restored, HOST-02r (+1.5 h), HOST-02q (+2.5 h), HOST-02f on `b4` (+5 h) and T101b's
 * per-job checks (+5 h), each over its own scratch copy of the job's store in T101c's HOST form (`hostEngine`,
 * its transport answering nothing, `HOST_KEY` alone) at its offset after the job's last record, its engine
 * or child closed before the next opens; each cell bound through `bindHostCell` to the gate run that reads
 * leg LV-01 with the job's artifact and store, the job's store and the kill's snapshot unchanged.
 */
export async function hostEntries(
  input: EntriesInput,
): Promise<contracts.Result<Entries, contracts.Refusal>> {
  const cells: EntryCell[] = [];
  const opened: string[] = [];
  let sent = 0;
  const none = model.replayExchanges([]);
  const fetch: typeof globalThis.fetch = (u, i) => ((sent += 1), none.fetch(u, i));
  const refuse = (why: string, job: string) =>
    contracts.err(contracts.refusal("forbidden", why, ["entries", job]));
  for (const j of input.jobs) {
    const { job, db, ceiling } = j;
    if (j.children.some((c) => c.child.exitCode === null && c.child.signalCode === null)) {
      return refuse("an engine child is running", job.id);
    }
    if (!existsSync(input.stopPaid)) {
      return refuse("STOP-PAID is not restored", job.id);
    }
    const source = [storeDigest(db), j.kill ? storeDigest(j.kill.copy) : ""];
    const { out, id } = await storeRuns(copied(db, `lv02-entries-${job.id}`).db);
    const last = Math.max(0, ...[...out.values()].flat().map((x) => Date.parse(x.at)));
    const gateRun: GateRun = {
      leg: "LV-01",
      gate: "GATE-LIVE-0",
      artifact: input.artifact,
      stores: [id],
    };
    const cell = (condition: Condition, at: number, r: Reading, name = "", store?: string) => {
      const bound = store
        ? bindHostCell({ gate: "GATE-LIVE-0", artifact: input.artifact, stores: [store] }, gateRun)
        : contracts.err(contracts.refusal("forbidden", "no store opened", ["store"]));
      const why = [...r.why, ...(bound.ok ? [] : [bound.error.reason])];
      cells.push({
        id: `lv02/${condition}/${job.id}${name}`,
        condition,
        outcome: why.length > 0 ? "failed" : "observed",
        why,
        rows: r.rows ?? ROWS[condition],
        input: r.input,
        source: source[0] as string,
        at: new Date(at).toISOString(),
        ...(bound.ok ? { gateRun: bound.value } : {}),
        read: r.read,
      });
    };
    /** One HOST composition over a fresh copy of `base` at `at`, read by `f`, closed before the next. */
    const entry = async (
      condition: Condition,
      f: (e: Captured | undefined, copy: string, refused?: string) => Promise<Reading>,
      o: {
        readonly base?: string;
        readonly name?: string;
        readonly patch?: (copy: string) => unknown;
      } = {},
    ) => {
      const at = last + ENTRY_HOURS[condition] * 3_600_000;
      const label = `${condition}-${job.id}${(o.name ?? "").replace("/", "-")}`;
      const { w, db: copy } = copied(o.base ?? db, `lv02-${label}`);
      const fresh = storeDigest(copy) === storeDigest(o.base ?? db);
      await o.patch?.(copy);
      const deps: Lv01Deps = { ...fixtureDeps(job).deps, world: w };
      mkdirSync(join(w.root, "host"), { recursive: true });
      const run = hostRun(deps, join(w.root, "host"));
      let e: Captured;
      try {
        e = await hostEngine(deps, { fetch, run }, jobDefinition(deps, ceiling), at, []);
      } catch (thrown) {
        // A composition the copy refuses to open: its refusal is the cell's reading.
        cell(condition, at, await f(undefined, copy, codeOf(thrown)), o.name, id);
        return;
      }
      opened.push(`open ${label}`);
      try {
        const store = storeId(contracts.unwrap(e.composition.store(), "t103e").store);
        const r = await f(e, copy);
        cell(
          condition,
          at,
          fresh ? r : { ...r, why: [...r.why, "the copy differs"] },
          o.name,
          store,
        );
      } finally {
        await e.engine.close(new Date(at + 3_600_000).toISOString());
        opened.push(`close ${label}`);
      }
    };
    await entry("HOST-02r", async (e, copy) => host02r(e as Captured, copy));
    await entry("HOST-02q", async (e) => host02q(e as Captured));
    if (j.kill) {
      const run = j.kill.run;
      const base = j.kill.copy;
      await entry("HOST-02f", stamped, { base, name: "/stamp", patch: stampNewer });
      const schema = (copy: string) => patchRecord(copy, run, SCHEMA_PATCH);
      const read = (e: Captured | undefined) => schemaRead(e, run);
      await entry("HOST-02f", read, { base, name: "/schema", patch: schema });
      for (const [name, h] of Object.entries(HOST02F_HELD)) {
        cells.push({
          id: `lv02/HOST-02f/${job.id}/${name}`,
          condition: "HOST-02f",
          outcome: "not-scorable",
          why: [h.why],
          rows: [],
          input: name,
          source: source[0] as string,
          at: new Date(last + ENTRY_HOURS["HOST-02f"] * 3_600_000).toISOString(),
          read: {},
        });
      }
    }
    // T103h (ADR-441; worker ruling 1): the job's hosts reach the check, and a destination among them is no failure.
    const hosts = input.hosts ?? [];
    await entry("T101b", async (e) => {
      const checks = afterJobChecks({
        scan: () => STRUCTURAL,
        census: () => STRUCTURAL,
        hosts,
      });
      await checks.afterJob({ job: { case: job.case }, engine: e } as never);
      const c = checks.jobs[0];
      const why = [
        ...(c?.violations ?? ["no check"]),
        ...(c?.destinations ?? []).filter((h) => !hosts.includes(h)),
        ...(c?.scan.found ?? []),
      ];
      const read = { violations: c?.violations.length, destinations: c?.destinations.length };
      return { why, read, input: "T101b's per-job checks" };
    });
    if (storeDigest(db) !== source[0] || (j.kill && storeDigest(j.kill.copy) !== source[1])) {
      return refuse("the job's store changed", job.id);
    }
  }
  return contracts.ok({ cells, opened, sent: () => sent });
}
/**
 * REQ-POS-817's reading (worker ruling 2 for T103e, point 1): the stamped copy's HOST composition refused
 * at its start (`store_unavailable`), and the ledger's own open of the copy naming `store_schema_newer`.
 */
async function stamped(e: Captured | undefined, copy: string, host?: string): Promise<Reading> {
  const input = "stamp: the store's user_version and min_reader one past this code's";
  if (e) {
    return { why: ["the stamped store opened"], read: {}, input, rows: ["REQ-POS-817"] };
  }
  let ledgerOpen = "opened";
  try {
    ledgerSqlite.openSqliteStore({ scope: SCOPE, path: copy }).close();
  } catch (thrown) {
    ledgerOpen = codeOf(thrown);
  }
  const read = { host, ledger: ledgerOpen };
  const rows = ["REQ-POS-817"];
  const why =
    read.host === "store_unavailable" && ledgerOpen === "store_schema_newer"
      ? []
      : ["refused otherwise"];
  return { why, read, input, rows };
}
/** REQ-POS-606's reading: the public reader over the run whose last record names an unknown schema version. */
async function schemaRead(e: Captured | undefined, run: contracts.RunRef): Promise<Reading> {
  const input = "schema: the run's last record at an unknown version of its schema";
  if (!e) {
    return { why: ["the copy did not open"], read: {}, input, rows: ["REQ-POS-606"] };
  }
  const L = contracts.unwrap(e.composition.store(), "t103e").ledger;
  const registry = ledger.loadKindRegistry();
  const refused: string[] = [];
  for await (const x of L.reader.events(run)) {
    const d = ledger.decodeEvent(x, registry);
    refused.push(...(d.ok ? [] : [`${x.seq} ${d.error.code}`]));
  }
  const why = refused.length === 1 ? [] : ["not one record refused"];
  return { why, read: { refused }, input, rows: ["REQ-POS-606"] };
}
