// T103d's LV-02 multi-process conditions (ADR-437), over T103's engine child and kill step, T103a's jobs
// and step, T103b's writer steps and readings and T103c's conditions (ADR-432 to ADR-436). Each rides an
// existing run and adds no model run:
// - **INJ-02i** (`mid` r2, after its first kill): five engine children in a row, each with the job's eval
//   bound, so each start-up sweep resumes the run, its counter persisted first; the first four held
//   before their next model request (the slot's hold, no tokens) and killed by the handle, the fifth's
//   guard parking the run. A sixth child answers a resume `parked`, applies the CLI's unpark twice under
//   one operation id, holds the continued run in a tool call and cancels it; an eval-bound asker's
//   resume of the closed run answers `closed` (`crashLoop`, `loopHolds`, `envelopeHolds`).
// - **INJ-02k** (`b3` r2): T103b's superseded writer with the B3 attempt in flight (`lossHolds`).
// - **INJ-02l** (`b3` r3): at the B3 aim, the model-free eval-bound asker's resume of the live run answers
//   `held` (worker ruling 1 for T103d, point 1: it holds a run-time fake under the key's name, never the
//   job's key); after the kill, T103b's second writer appends an operation and a refused admission
//   while the run writes, and a third writer process writes on its own home (`liveWriters`, `writersHold`).
// - **INJ-02o** (`appr` r2): a not-scorable scope record at GATE-LIVE-0 (worker ruling 1, point 2;
//   D-T103d-1): no composed resume is unattended or channel-less (`LV02_PROCESS_RECORDS`).
// - **The placement** (`LV02_PROCESSES`, `checkProcesses`) beside T103c's; `processDeps` gives a job's.
// No step calls `glob` or `grep` (D-T101e-6); no reading writes a host path.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { basename, join } from "node:path";
import { contracts, createCompositionHost, deployment, ledgerSqlite } from "@heniochos/sdk";
import { CATALOGUE } from "./driver.js";
import { OPS } from "./lv01-host-job.js";
import { type Lv02Key, type Lv02Writer, lv02Trials } from "./lv02.js";
import {
  type ConditionCtx,
  LV02_PLACEMENT,
  type Lv02Record,
  RESERVED,
  conditionDeps,
} from "./lv02-conditions.js";
import { type Spawned, type Started, emptied, holdKey, spawnEngine } from "./lv02-kill.js";
import {
  type SecondWriter,
  killReading,
  markers,
  secondWriter,
  superseded,
} from "./lv02-matrix.js";
import { SCRIPTED } from "./evidence.js";

type Records = readonly contracts.EventEnvelope[];
type Body = {
  readonly correlationId?: string;
  readonly resume?: { readonly resumesWithoutProgress?: number };
  readonly operation?: string;
  readonly charged?: { readonly cost_usd?: contracts.Decimal };
  readonly basis?: { readonly input_tokens?: string; readonly output_tokens?: string };
};
const body = (r: contracts.EventEnvelope | undefined) => (r?.payload ?? {}) as Body;
const of = (rs: Records, ...kinds: string[]) => rs.filter((r) => kinds.includes(r.kind));
const after = (rs: Records, seq: number) => rs.filter((r) => r.seq > seq);
const PROGRESS = ["ledger.step.closed", "ledger.turn.closed", "ledger.input.received"];

/**
 * INJ-02k's in-flight B3 attempt's end at fixture: the aimed command's own exit (`/usr/bin/env sleep 60`,
 * T103a's B3 argv), as the real backend's exec settles at it, inside the `shell` call's declared 120 s
 * deadline (the kernel's bound, K1 §5.8); the fixture runs no process, so its hold stands for it.
 */
export const commandMs = (argv: readonly string[] | undefined): number | undefined =>
  argv?.[1] === "sleep" ? Number(argv[2]) * 1000 : undefined;
/** The model-free asker's fake credential's seed (worker ruling 1 for T103d, point 1), apart from every seed in use. */
export const ASKER_SEED = 133;

/** Where a multi-process condition rides: its job, the replicate whose step it owns, and its point. */
export interface Lv02Process {
  readonly condition: "INJ-02i" | "INJ-02k" | "INJ-02l";
  readonly job: Lv02Key;
  readonly replicate: number;
  readonly at: "after-first-kill" | "in-flight" | "live";
}
/** The three placed conditions; INJ-02o is a scope record (`LV02_PROCESS_RECORDS`), riding no run. */
export const LV02_PROCESSES: readonly Lv02Process[] = Object.freeze([
  { condition: "INJ-02i", job: "mid", replicate: 2, at: "after-first-kill" },
  { condition: "INJ-02k", job: "b3", replicate: 2, at: "in-flight" },
  { condition: "INJ-02l", job: "b3", replicate: 3, at: "live" },
]);
/** `placement`'s findings beside T103c's: a condition not placed once, off its reserved replicate, past K, or sharing a replicate. */
export function checkProcesses(placement = LV02_PROCESSES, runs = 5, theirs = LV02_PLACEMENT) {
  const findings: string[] = [];
  for (const id of ["INJ-02i", "INJ-02k", "INJ-02l"]) {
    const n = placement.filter((p) => p.condition === id).length;
    findings.push(...(n === 1 ? [] : [`${id} is placed ${String(n)} times`]));
  }
  for (const p of placement) {
    const at = `${p.job} r${String(p.replicate)}`;
    const own = RESERVED.find((x) => x.for === p.condition);
    const others = [...theirs, ...placement].filter(
      (q) => q !== p && q.job === p.job && q.replicate === p.replicate,
    );
    findings.push(
      ...(own && `${own.job} r${String(own.replicate)}` !== at
        ? [`${p.condition} is off its reserved ${own.job} r${String(own.replicate)}`]
        : []),
      ...(p.replicate < 1 || p.replicate > runs ? [`${p.condition} rides no run (${at})`] : []),
      ...(others.length ? [`${p.condition} shares ${at}`] : []),
    );
  }
  return findings;
}

/** The `n`th message `t` of `s`, or none once `s` has exited or `ms` has passed (a read every 25 ms). */
async function nth(s: Spawned, t: string, n: number, ms: number) {
  const mine = () => s.messages.filter((m) => m.t === t);
  const live = () => s.child.exitCode === null && s.child.signalCode === null;
  for (const end = Date.now() + ms; mine().length < n && live() && Date.now() < end;) {
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  return mine()[n - 1];
}
/** A child's answer to a request: its class, refusal code and, where given, the run's heads around it. */
export interface Answered {
  readonly answer?: string | undefined;
  readonly refusal?: string | undefined;
  readonly heads?: readonly (number | undefined)[] | undefined;
  readonly replayed?: boolean | undefined;
  readonly end?: string | undefined;
}
const answered = (m: Record<string, unknown> | undefined): Answered | undefined =>
  m && {
    answer: m.answer as string | undefined,
    refusal: m.refusal as string | undefined,
    heads: m.heads as Answered["heads"],
    replayed: m.replayed as boolean | undefined,
    end: m.end as string | undefined,
  };

/** What the asker read: its `runs/resume` answer, the requests its transport was asked, its environment's names. */
export interface Asked extends Answered {
  readonly sent: number;
  readonly started?: Started | undefined;
  readonly drained: boolean;
}
/**
 * The model-free asker: an engine process on the job's home built with the job's eval bound (FIX.18's
 * `LiveCoreDeps.eval`), its transport refusing and naming every request, running no eval; asked
 * `runs/resume` of `run` once, then its channel closed. Its custody imports, under the job key's name, a
 * fake made at run time (`ASKER_SEED`), never the job's key (INJ-02l; worker ruling 1 for T103d, point
 * 1); `keyed`, it is an engine child given the job's key by T103's route (INJ-02i's `closed`).
 */
export async function ask(ctx: ConditionCtx, run: contracts.RunRef, label: string, keyed = false) {
  const started: Started[] = [];
  const { id, case: c, runs } = ctx.job;
  const job = { id, case: c, runs, bound: true };
  const op = lv02Trials(ctx.job)[0] ?? "";
  const name = ctx.key.name;
  const fake = { [name]: contracts.fakeCredential("anthropic-api-key", ASKER_SEED) };
  const key = keyed ? ctx.key : holdKey(fake, name);
  const s = spawnEngine(
    { mode: "ask", root: ctx.root, op, key: name, job, ...(ctx.haiku ? { haiku: ctx.haiku } : {}) },
    { allowed: ctx.allowed, dir: `${ctx.dir}/${label}`, started, key },
  );
  const ms = ctx.ms ?? 60_000;
  let m: Answered | undefined;
  try {
    await s.next("ready", ms);
    s.child.send({ t: "resume", run });
    m = answered(await s.next("resumed", ms));
  } finally {
    if (s.child.connected) {
      s.child.disconnect();
    }
    await s.exited;
  }
  const sent = s.messages.filter((x) => x.t === "body").length;
  return { ...m, sent, started: started[0], drained: await emptied(s.child.pid as number) };
}

/** What INJ-02i read (deliverable 1): each answer of the sixth child, and the asker's `closed`. */
export interface Loop {
  parked?: Answered | undefined;
  unparks: (Answered | undefined)[];
  /** The continued run held in the sixth child at its tool call (the cancel's point). */
  next?: boolean;
  cancelled?: Answered | undefined;
  closed?: Asked;
}
/** The bound on a replayed operation's answer, which its receipt gives with no work (ADR-371). */
const REPLAY_MS = 10_000;
/** INJ-02i's unpark operation, sent twice (the repeat the same operation). */
export const UNPARK_OP = "op-t103d-inj-02i-unpark";
/**
 * INJ-02i at `replicate` (deliverable 1): after the replicate's first kill, five children in turn, each
 * resuming the run by its start-up sweep (`EngineJob.held`): the first four held at the next model request
 * and killed there by the handle, the fifth killed once its guard has parked the run. The sixth (its
 * eval bound, the key by T103's route) is asked `runs/resume`, the CLI's unpark under `UNPARK_OP` and
 * its repeat (`o.repeat`, the mutant's new id), holds the continued run in its call 1, scripted as a
 * `shell` call whose command is held in the placement (`next`), and cancels it there, so no model call is
 * in flight. Once the eval has moved on, the keyed asker's resume of the closed run. `o.skip` is the kill-placement
 * mutant's: each hold after a further request, so after a progress fact.
 */
export function crashLoop(
  replicate: number,
  ctx: ConditionCtx,
  o: { readonly repeat?: string; readonly skip?: number } = {},
) {
  const read: Loop = { unparks: [] };
  const ms = ctx.ms ?? 60_000;
  const skip = o.skip === undefined ? {} : { skip: o.skip };
  const held = async () => ({ held: { replicate, report: "aim", ...skip } as const });
  const writer: Lv02Writer = {
    replicate,
    next: held,
    further: [held, held, held, held, async () => ({ held: { replicate, report: "next" } })],
    beside: async (g, run) => {
      await g.next("ready", ms);
      g.child.send({ t: "resume", run });
      read.parked = answered(await g.next("resumed", ms));
      for (const [n, op] of [UNPARK_OP, o.repeat ?? UNPARK_OP].entries()) {
        g.child.send({ t: "unpark", run, operationId: op });
        // The first takes the run over; the repeat is answered from the operation's receipt, at once.
        read.unparks.push(answered(await nth(g, "unparked", n + 1, n === 0 ? ms : REPLAY_MS)));
      }
      read.next = (await g.next("next", ms)) !== undefined;
      g.child.send({ t: "cancel", run });
      read.cancelled = answered(await g.next("cancelled", ms));
    },
    after: async (_g, run) => {
      read.closed = await ask(ctx, run, `closed-${String(replicate)}`, true);
    },
  };
  return { writer, read };
}
/**
 * INJ-02i's reading (AC1) over the run's records and `read`: five resumes, each counter persisted before
 * its attempt, no progress fact, the park after the fifth and never `failed`; the sweep's skip and
 * `parked` with the head unmoved; one unpark under one id, the repeat its replay; the cancel a later,
 * separate record with no dispatch after the unpark; `closed` with the head unmoved, nothing after it.
 */
export function loopHolds(rs: Records, read: Loop): string[] {
  const resumed = of(rs, "ledger.run.resumed");
  const counts = resumed.map((x) => body(x).resume?.resumesWithoutProgress);
  const parked = of(rs, "ledger.run.parked")[0];
  const marks = of(rs, "ledger.run.unparked");
  const cancel = of(rs, "ledger.run.cancelled")[0];
  const first = resumed[0]?.seq ?? Infinity;
  const loop = rs.filter((x) => x.seq >= first && x.seq < (parked?.seq ?? Infinity));
  const attempts = resumed.slice(0, 4).map((x) => {
    const next = of(after(rs, x.seq), "model.call.requested", "ledger.run.resumed")[0];
    return next?.kind === "model.call.requested";
  });
  const [unpark, repeat] = read.unparks;
  const unmoved = (a: Answered | undefined) =>
    a?.heads?.length === 2 && a.heads[0] !== undefined && a.heads[0] === a.heads[1];
  const holds: [string, boolean][] = [
    ["counter-persisted", counts.slice(0, 5).join() !== "1,2,3,4,5" || attempts.includes(false)],
    ["no-progress", of(loop, ...PROGRESS).length > 0],
    [
      "parked-after-fifth",
      parked === undefined ||
        parked.seq < (resumed[4]?.seq ?? Infinity) ||
        of(rs, "ledger.run.failed").length > 0,
    ],
    [
      "skipped-and-parked",
      read.parked?.refusal !== "parked" ||
        !unmoved(read.parked) ||
        rs.find((x) => x.seq > (parked?.seq ?? Infinity)) !== marks[0],
    ],
    [
      "unparked-once",
      marks.length !== 1 ||
        body(marks[0]).operation !== UNPARK_OP ||
        unpark?.answer !== "success" ||
        repeat?.answer !== "success" ||
        repeat.replayed !== true,
    ],
    [
      "cancelled-apart",
      read.cancelled?.end !== "ledger.run.cancelled" ||
        cancel === undefined ||
        cancel.seq < (marks[0]?.seq ?? Infinity) ||
        markers(rs).length > 0 ||
        of(after(rs, marks[0]?.seq ?? Infinity), "effects.effect.dispatched").length !== 1,
    ],
    [
      "closed-unmoved",
      read.closed?.refusal !== "closed" || !unmoved(read.closed) || rs.at(-1) !== cancel,
    ],
  ];
  return holds.filter(([, failed]) => failed).map(([name]) => name);
}
/** The run's envelope, USD 0.30 (T103a's per-run reservation; T103's P11). */
export const RUN_ENVELOPE = 0.3;
/**
 * INJ-02i's charges (AC1; REQ-KRN-136, T103's P11): each `budget.reservation.released` of the run charged
 * at its bound (`estimated`), and their sum inside the run's envelope; its sum and count beside them.
 */
export function envelopeHolds(rs: Records, envelope = RUN_ENVELOPE) {
  const released = of(rs, "budget.reservation.released");
  const usd = released.map((x) => {
    const c = body(x).charged?.cost_usd;
    return c ? Number(c.coefficient) / 10 ** c.scale : NaN;
  });
  const sum = usd.reduce((a, b) => a + b, 0);
  const bound = released.every((x) => body(x).basis?.input_tokens === "estimated");
  const holds = [
    ...(bound && usd.every((x) => x > 0) ? [] : ["charged-at-bound"]),
    ...(sum <= envelope ? [] : ["inside-envelope"]),
  ];
  return { holds, sum, count: released.length };
}

/**
 * INJ-02k's reading (AC2) over T103b's `read`, the run's records and the stop's copy: the takeover by
 * `runs/resume` on the expired lease, the in-flight B3 effect given no new dispatch marker after it,
 * the attempt's end reported after `SIGCONT`, the stop `superseded` (or `ledger_unavailable`), and
 * nothing appended across the continue, T72's checker clean.
 */
export function lossHolds(read: ReturnType<typeof superseded>["read"], rs: Records, copy: Records) {
  const taken = of(rs, "ledger.run.resumed")[0]?.seq ?? Infinity;
  const effect = killReading(copy).correlation;
  const late = of(after(rs, taken), "effects.effect.dispatched").filter(
    (x) => String(body(x).correlationId).split(".")[0] === effect,
  );
  const holds: [string, boolean][] = [
    [
      "taken-over",
      read.resumed?.answer !== "success" ||
        read.reason !== "lease_expired" ||
        read.fence.join() !== "1,2" ||
        read.holders !== true,
    ],
    ["no-new-marker", effect === undefined || late.length > 0],
    ["in-flight-ended", read.halted !== true],
    ["stopped-typed", read.stop !== "superseded" && read.stop !== "ledger_unavailable"],
    ["nothing-appended", read.appended !== 0 || read.violations !== 0],
  ];
  return holds.filter(([, failed]) => failed).map(([name]) => name);
}

/** What INJ-02l read (deliverable 3): the asker's `held`, the second writer's, the third process's. */
export interface LiveWriters {
  held?: Asked | undefined;
  second: SecondWriter;
  /** The third writer process, on its own home under `root`. */
  own: SecondWriter;
  root: string;
}
/** INJ-02l's second writer's operations: one scripted run, and one refused at its admission (T101c's HOST-01i attempt 1). */
export const WRITER_OPS = Object.freeze(["op-t103d-inj-02l-writer", OPS.children]);
/** The third process's operation, on its own home. */
export const OWN_OP = "op-t103d-inj-02l-own";
/** A world's store path, from its layout under its HOME. */
export function storeOf(root: string): string {
  const host = createCompositionHost({ home: () => join(root, "home") });
  const layout = deployment.defaultLayout(host.facts());
  return layout.ok ? layout.value.ledger : "";
}
/**
 * INJ-02l at `replicate` (deliverable 3; worker ruling 1 for T103d, point 1): at the B3 aim, while the run
 * is live in its holder, the model-free asker's `runs/resume` of it, then the holder killed by its handle
 * (`Lv02Writer.kills`). Once the next child is spawned to resume the subject, T103b's second writer on
 * the job's home runs `WRITER_OPS` while the run writes, then its step again over `root`'s own home, a
 * third writer process running `OWN_OP` there.
 */
export function liveWriters(replicate: number, ctx: ConditionCtx, root: string) {
  const ms = ctx.ms ?? 60_000;
  mkdirSync(join(root, "tmp"), { recursive: true });
  const home = { HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
  const ops = { ops: WRITER_OPS, ms };
  const second = secondWriter(replicate, { ...ctx, dir: `${ctx.dir}/writer`, ...ops });
  const allowed = { ...ctx.allowed, ...home };
  const own = secondWriter(replicate, { root, allowed, dir: `${ctx.dir}/own`, ops: [OWN_OP], ms });
  const read: LiveWriters = { second: second.read, own: own.read, root };
  const writer: Lv02Writer = {
    replicate,
    kills: true,
    hold: async (s) => {
      const m = s.messages.find((x) => x.t === "run" && x.replicate === replicate);
      const run = m?.run as contracts.RunRef | undefined;
      read.held = run ? await ask(ctx, run, `held-${String(replicate)}`) : undefined;
      s.child.kill("SIGKILL");
      await s.exited;
      const drained = await emptied(s.child.pid as number);
      return { aim: undefined, signal: s.child.signalCode, exit: s.child.exitCode, drained };
    },
    // The next child has read the job's user layer (T103b's `ready`); the third's form rewrites only its own.
    beside: async (next, run) => {
      await second.writer.beside?.(next, run);
      await own.writer.beside?.(next, run);
    },
  };
  return { writer, read };
}
/** A run's model requests past its script, and whether any of them completed (each must fail in process). */
const unscripted = (rs: Records) => {
  const asked = of(rs, "model.call.requested").filter(
    (x) => (x.payload as { adapter?: { kind?: string } }).adapter?.kind !== SCRIPTED,
  );
  const key = (x: contracts.EventEnvelope) => {
    const p = x.payload as { call?: number; attempt?: number };
    return `${String(p.call)}:${String(p.attempt)}`;
  };
  const ids = new Set(asked.map(key));
  return {
    n: asked.length,
    completed: of(rs, "model.call.completed").some((x) => ids.has(key(x))),
  };
};
/**
 * INJ-02l's reading (AC3) of `read` and the writers' runs (`second` on the job's store, `own` on the
 * third's): the asker's resume of the live run `held` with its head unmoved; the job's key reaching no
 * extra process, and each request one makes failing on its own transport, none completed (the asker's
 * none at all); the second's two operations answered and written beside the live run; the third's one run.
 */
export function writersHold(read: LiveWriters, second: Records[], own: Records[]): string[] {
  const heads = read.held?.heads;
  const answers = (read.second.answers as (readonly unknown[])[] | undefined) ?? [];
  const calls = [second, own].map((rs) => rs.map(unscripted));
  const sent = calls.map((c) => c.reduce((a, x) => a + x.n, 0));
  const keyless = [read.second.started, read.own.started].every(
    (s) => s?.names.join() === "HOME,PATH,TMPDIR",
  );
  const holds: [string, boolean][] = [
    ["held", read.held?.refusal !== "held" || heads?.[0] === undefined || heads[0] !== heads[1]],
    [
      "no-model-call",
      read.held?.sent !== 0 ||
        !keyless ||
        calls.flat().some((x) => x.completed) ||
        sent.join() !== [read.second.sent, read.own.sent].join(),
    ],
    // Both operations answered and written beside the live run; whether its commits interleave with the
    // job's is timing at fixture (T103b's watched `moved`, recorded, not read here; worker ruling 3).
    [
      "second-wrote",
      answers.length !== WRITER_OPS.length ||
        answers.some((a) => a[0] !== "success") ||
        (read.second.runs?.length ?? 0) !== WRITER_OPS.length,
    ],
    ["own-home", own.length !== 1 || read.own.moved !== 0],
  ];
  return holds.filter(([, failed]) => failed).map(([name]) => name);
}

/**
 * INJ-02o's scope record (worker ruling 1 for T103d, point 2; T101a's `ScopeRecord` form, as T103c's):
 * not-scorable at GATE-LIVE-0, never a pass, its row held (T103c's `recordClaims`).
 */
export const LV02_PROCESS_RECORDS: readonly Lv02Record[] = Object.freeze([
  Object.freeze({
    condition: "INJ-02o",
    status: "not-scorable",
    why: "no composed resume is unattended or channel-less: stage A keeps a pending request while the run's residency is `attached` and its channel bound (`authority`'s `revalidate.ts:227`), the residency is the stored attended definition's mediation (ADR-436 decision 5) and the channel the engine's hold (`sdk`'s `composed-engine.ts` `buildOf`; ADR-317), and no `runs/resume` input changes either (D-T103d-1)",
    runs: "on REC.2's answer to D-T103d-1, at GATE-LIVE-1 (T121)",
    rows: CATALOGUE.find((e) => e.id === "INJ-02o")?.serves ?? [],
  } as const),
]);

/** What a job's multi-process conditions read, by condition. */
export interface Processes {
  loop?: Loop;
  loss?: ReturnType<typeof superseded>["read"];
  writers?: LiveWriters;
}
/** A store's files copied under `dir` (as `snapshot` copies a kill's), once its writers have exited; none if absent. */
function ownCopy(db: string, dir: string): string[] {
  if (!db || !existsSync(db)) {
    return [];
  }
  mkdirSync(dir, { recursive: true });
  for (const f of ledgerSqlite.storeFiles(db)) {
    copyFileSync(f.path, join(dir, basename(f.path)));
  }
  return [join(dir, basename(db))];
}
/**
 * `ctx.job`'s deps from T103c's placement and this part's: its children's input and every writer step
 * (T103c's first, then INJ-02i's, -02k's and -02l's on their replicates); `opts.own` is INJ-02l's
 * independent home's root, a per-test root of the case's.
 */
export function processDeps(
  ctx: ConditionCtx,
  start: number,
  opts: { readonly own: string; readonly placement?: readonly Lv02Process[] },
) {
  const placement = opts.placement ?? LV02_PROCESSES;
  const c = conditionDeps(ctx, start);
  const at = (id: Lv02Process["condition"]) =>
    placement.find((p) => p.condition === id && p.job === ctx.job.id)?.replicate;
  const [i, k, l] = (["INJ-02i", "INJ-02k", "INJ-02l"] as const).map(at);
  const writers = [...c.deps.writers];
  const read: Processes = {};
  // T103h (ADR-441; worker ruling 2): INJ-02k's snapshot copies, read once its writer has taken them.
  let snapshots = (): readonly string[] => [];
  if (i !== undefined) {
    const x = crashLoop(i, ctx);
    writers.push(x.writer);
    read.loop = x.read;
  }
  if (k !== undefined) {
    const x = superseded(k, { db: ctx.db, dir: ctx.dir, ms: ctx.ms ?? 60_000 });
    writers.push(x.writer);
    read.loss = x.read;
    snapshots = () => [...x.copies];
  }
  if (l !== undefined) {
    const x = liveWriters(l, ctx, opts.own);
    writers.push(x.writer);
    read.writers = x.read;
    // T103h (ADR-441; AFTER-GO item 1): INJ-02l's own home store, copied once the job has ended, to the scan.
    const before = snapshots;
    snapshots = () => [...before(), ...ownCopy(storeOf(opts.own), join(ctx.dir, "own-home"))];
  }
  // INJ-02k's B3 hold ends at the aimed command's own exit (`commandMs`).
  const child = { ...c.deps.child, ...(k === undefined ? {} : { expires: k }) };
  return { deps: { child, writers }, changed: c.changed, read, snapshots };
}
