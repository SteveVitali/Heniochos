// T103b's LV-02 kill-matrix readings (ADR-435), over T103a's jobs, step and four kill points (ADR-434):
// - **The oracle rows** (`LV02_ORACLE`): each kill point's expected crash-matrix outcome, restated from
//   T73's `expected` (`effects`' `test/crash/matrix.ts:116`; B1a :130–137, B3 and B4 :149–170; ADR-248),
//   which is another package's test code and so not importable here. Each is pinned by a case against
//   `effects.recoveryAction` (`src/recovery.ts:57`) over the same state and plan.
// - **The kill's reading** (`killReading`): a kill's snapshot copy folded by `effects`' public fold: the
//   aimed effect's tool, class, recorded plan and state, the action `recoveryAction` gives, and how many
//   effects are in doubt. B1a's row is read here (ruling 1 for T103b, point 3), never from the resume.
// - **The run checks** (`runChecks`): over one resumed run's records and its kill's copy: one typed
//   terminal; T93b's strategy binding on every `ledger.run.resumed`; no duplicate dispatch marker; the
//   aimed effect settled as its row gives it; and, on a mid-step kill, REQ-KRN-136's one release of the
//   cut-off call's reservation at its bound, `estimated`, before the next model call. Each failed check
//   holds the run's rows (`live-legs.csv` line 3), and so does a refused resume of an unexpected kind.
// - **The writer steps** (`superseded`, `secondWriter`), each an `Lv02Writer` at one replicate of T103a's
//   step, parameterised for T103d's INJ-02k and INJ-02l: the holder stopped by SIGSTOP through its own
//   handle and taken over on the composition's clock past its lease (never a wall-clock wait), then
//   continued by SIGCONT; and a second engine process on the job's home appending model-free records.
// - **The failed append group** (`FAILED_APPEND`): ADR-432's P7 found no public composed append the store
//   refuses typed, so its cell is a `seam-finding` scope record in INJ-02p's form (D-FIX.7-1 (4)), and
//   REQ-RUN-100's LV-02 binding holds at GATE-LIVE-0 (ruling 1 for T103b, point 2).
// - **The bindings** (`LV02_BINDINGS`, `lv02Bound`): REQ-RUN-100 (line 112) on that record and REQ-RUN-318
//   (line 118) on the mid-step kill, through T101d's `boundClaims` with LV-02's cell ids as its `bindings`.
// No step calls `glob` or `grep` (D-T101e-6); no reading writes a host path.
import { type contracts, effects, kernel, ledgerSqlite } from "@heniochos/sdk";
import { SCOPE } from "../support.js";
import type { ClaimCell, ClaimReport, ClaimStatus } from "./claim-report.js";
import { RUN_ENDS } from "./dry-run.js";
import { LV01_BINDINGS, boundClaims } from "./lv01-bindings.js";
import { HOST_KEY } from "./lv01-host-job.js";
import type { Lv02Writer } from "./lv02.js";
import { type Spawned, type Started, emptied, snapshot, spawnEngine } from "./lv02-kill.js";

type Records = readonly contracts.EventEnvelope[];
type Args = Parameters<typeof effects.recoveryAction>;
type Action = ReturnType<typeof effects.recoveryAction>;
const T73 = "packages/effects/test/crash/matrix.ts";
/** The record fields the readings take, each optional. */
interface Body {
  readonly correlationId?: string;
  readonly attempt?: number | string;
  readonly call?: number;
  readonly tool?: { readonly id?: string };
  readonly delivery?: { readonly class: Args[1]; readonly recovery?: Pick<Args[2], "onDoubt"> };
  readonly outcome?: { readonly kind?: string };
  readonly strategy?: Strategy;
  readonly resume?: { readonly code?: { readonly identity?: { readonly strategy?: Strategy } } };
  readonly estimate?: {
    readonly inputTokens: { readonly value: string; readonly errorBound: string };
    readonly outputCap: string;
  };
  readonly charged?: {
    readonly input_tokens?: number;
    readonly output_tokens?: number;
    readonly cost_usd?: contracts.Decimal;
  };
  readonly basis?: { readonly input_tokens?: string; readonly output_tokens?: string };
}
type Strategy = { readonly id?: string; readonly version?: string; readonly knobsHash?: string };
const body = (r: contracts.EventEnvelope | undefined) => (r?.payload ?? {}) as Body;
const of = (rs: Records, ...kinds: string[]) => rs.filter((r) => kinds.includes(r.kind));
/** The effect a record names: its correlation id less an attempt's `.a<n>` (`e2.a1` is effect `e2`'s). */
const effectOf = (r: contracts.EventEnvelope) =>
  r.kind.startsWith("effects.effect.") ? String(body(r).correlationId).split(".")[0] : undefined;
const effectRecords = (rs: Records, id: string | undefined) =>
  rs.filter((r) => id !== undefined && effectOf(r) === id);

/** One kill point's restated row: T73's cell, the aimed effect at the kill, its action and its settle. */
export interface Lv02Row {
  readonly cell?: { readonly boundary: "B1a" | "B3" | "B4"; readonly variant: "X" | "Ip" };
  readonly cite: string;
  readonly tool?: string;
  readonly class?: Args[1];
  readonly onDoubt?: Args[2]["onDoubt"];
  /** The aimed effect's folded state at the kill. */
  readonly at?: Args[0];
  readonly action?: Action;
  /** T73's expected end: its state, outcome, attempts and world applications. */
  readonly after?: {
    readonly state: string;
    readonly outcome?: "ok" | "unknown";
    readonly attempts: number;
    readonly applied: number;
  };
  /** How many effects are in doubt at the kill. */
  readonly inDoubt: number;
}
export type Lv02Point = "mid" | "b4" | "b3" | "appr";
const EDIT = { tool: "edit", class: "idempotent", onDoubt: "reexecute_precondition" } as const;
export const LV02_ORACLE: Readonly<Record<Lv02Point, Lv02Row>> = Object.freeze({
  b3: {
    cell: { boundary: "B3", variant: "X" },
    cite: `${T73}:116 (expected), :149–170 (B3, X)`,
    ...{ tool: "shell", class: "irreversible", onDoubt: "surface", at: "in_doubt" },
    action: "surface",
    after: { state: "settled_unknown", outcome: "unknown", attempts: 1, applied: 0 },
    inDoubt: 1,
  },
  b4: {
    cell: { boundary: "B4", variant: "Ip" },
    cite: `${T73}:116 (expected), :149–170 (B4, Ip)`,
    ...EDIT,
    at: "in_doubt",
    action: "reexecute",
    after: { state: "settled", outcome: "ok", attempts: 2, applied: 1 },
    inDoubt: 1,
  },
  appr: {
    cell: { boundary: "B1a", variant: "Ip" },
    cite: `${T73}:116 (expected), :130–137 (B1a)`,
    ...EDIT,
    at: "pending_approval",
    action: "leave_pending",
    after: { state: "pending_approval", attempts: 0, applied: 0 },
    inDoubt: 0,
  },
  // Mid-step: no effect in doubt; T41's step 4 closes the cut-off call before the next request.
  mid: { cite: "T41's step 4 (ADR-161); REQ-KRN-136", inDoubt: 0 },
});
/** The row's action as `effects` gives it over the row's state and plan, or none for a row with no effect. */
export const pinned = (row: Lv02Row): Action | undefined =>
  row.at && row.class && row.onDoubt
    ? effects.recoveryAction(row.at, row.class, { onDoubt: row.onDoubt })
    : undefined;

/** A kill's copy, read: its aimed effect (the last intended) as `effects` folds it, and its in-doubt count. */
export function killReading(copy: Records) {
  const table: effects.EffectTable = new Map();
  copy.forEach((x) => effects.foldEvent(table, x as never));
  const states = [...table.values()].map((r) => effects.stateOf(r, false));
  const p = body(of(copy, "effects.effect.intended").at(-1));
  const last = [...table.values()].at(-1);
  const at = last ? effects.stateOf(last, false) : undefined;
  const plan = p.delivery?.recovery;
  return {
    tool: p.tool?.id,
    class: p.delivery?.class,
    onDoubt: plan?.onDoubt,
    at,
    action:
      at && p.delivery && plan ? effects.recoveryAction(at, p.delivery.class, plan) : undefined,
    attempts: of(effectRecords(copy, p.correlationId), "effects.effect.dispatched").length,
    inDoubt: states.filter((s) => s === "in_doubt").length,
    correlation: p.correlationId,
  };
}

/** The dispatch markers per effect: one intent, attempts dense from 1 and in order, at most one settle and one resolve. */
export function markers(rs: Records): string[] {
  const ids = new Set(rs.map(effectOf).filter((id) => id !== undefined));
  return [...ids].flatMap((id) => {
    const mine = effectRecords(rs, id);
    const n = (kind: string) => of(mine, `effects.effect.${kind}`);
    const attempts = n("dispatched").map((x) => body(x).attempt);
    const dense = attempts.every((a, i) => a === i + 1);
    const settled = n("settled")[0];
    const late = settled && n("dispatched").some((x) => x.seq > settled.seq);
    const ok =
      n("intended").length === 1 && dense && n("settled").length <= 1 && n("resolved").length <= 1;
    return ok && !late ? [] : [String(id)];
  });
}

/** The cut-off call at a mid-step kill: the copy's last `model.call.requested` that the copy never closes. */
function cutOff(copy: Records) {
  const closed = of(copy, "model.call.completed", "model.call.failed").map(
    (x) => `${String(body(x).call)}:${String(body(x).attempt)}`,
  );
  return of(copy, "model.call.requested")
    .filter((x) => !closed.includes(`${String(body(x).call)}:${String(body(x).attempt)}`))
    .at(-1);
}
/** REQ-KRN-136 on one mid-step kill: one release of the cut-off call's reservation, at its bound, `estimated`, before the next call. */
export function released(run: contracts.RunRef, rs: Records, copy: Records): boolean {
  const cut = cutOff(copy);
  if (!cut) {
    return false;
  }
  const p = body(cut);
  const attempt = kernel.attemptId(run, Number(p.call), Number(p.attempt));
  const mine = of(rs, "budget.reservation.released").filter((x) => body(x).attempt === attempt);
  const [one] = mine;
  const resumed = of(rs, "ledger.run.resumed").at(-1)?.seq ?? Infinity;
  const next = of(rs, "model.call.requested").find((x) => x.seq > resumed)?.seq ?? Infinity;
  const q = body(one);
  const bound = p.estimate;
  const tokens = [q.charged?.input_tokens, q.charged?.output_tokens];
  return (
    mine.length === 1 &&
    resumed < (one?.seq ?? 0) &&
    (one?.seq ?? Infinity) < next &&
    q.basis?.input_tokens === "estimated" &&
    q.basis?.output_tokens === "estimated" &&
    q.charged?.cost_usd !== undefined &&
    q.charged.cost_usd.coefficient !== "0" &&
    bound !== undefined &&
    tokens.join() ===
      [
        Number(bound.inputTokens.value) + Number(bound.inputTokens.errorBound),
        Number(bound.outputCap),
      ].join()
  );
}

/** One resumed run's checks over its records, its kill's copy and its point's row: each failed check's name. */
export function runChecks(
  run: contracts.RunRef,
  rs: Records,
  copy: Records,
  row: Lv02Row,
): string[] {
  const holds: string[] = [];
  const hold = (name: string, failed: boolean) => void (failed && holds.push(name));
  const ends = rs.filter((r) => RUN_ENDS.includes(r.kind));
  hold("one-terminal", ends.length !== 1 || ends[0] !== rs.at(-1));
  const bound = body(of(rs, "kernel.strategy.bound")[0]);
  const b = bound.strategy ?? (bound as Strategy);
  const resumed = of(rs, "ledger.run.resumed");
  const same = (s: Strategy | undefined) =>
    s !== undefined &&
    b.id !== undefined &&
    [s.id, s.version, s.knobsHash].join() === [b.id, b.version, b.knobsHash].join();
  hold(
    "strategy-bound",
    resumed.length === 0 || resumed.some((x) => !same(body(x).resume?.code?.identity?.strategy)),
  );
  hold("no-duplicate-marker", markers(rs).length > 0 || markers(copy).length > 0);
  const k = killReading(copy);
  hold("in-doubt", k.inDoubt !== row.inDoubt);
  if (row.after && row.at !== "pending_approval") {
    const mine = effectRecords(rs, k.correlation);
    const settles = of(mine, "effects.effect.settled");
    hold(
      "settled-per-plan",
      k.action !== row.action ||
        of(mine, "effects.effect.dispatched").length !== row.after.attempts ||
        settles.length !== 1 ||
        body(settles[0]).outcome?.kind !== row.after.outcome ||
        settles.filter((x) => body(x).outcome?.kind === "ok").length !== row.after.applied,
    );
  } else if (row.after) {
    hold("settled-per-plan", k.action !== row.action || k.attempts !== row.after.attempts);
  }
  if (row === LV02_ORACLE.mid) {
    hold("released-once", !released(run, rs, copy));
  }
  if (row === LV02_ORACLE.appr) {
    // The approval answered once, in the resuming child: after the first takeover (ruling 1, point 3).
    const answered = of(rs, "authority.approval.resolved");
    hold(
      "answered-once",
      answered.length !== 1 || (answered[0]?.seq ?? 0) < (resumed[0]?.seq ?? Infinity),
    );
  }
  return holds;
}

/** A refused resume holds unless its code is one the condition expects (`RESUME_REFUSALS`' own codes). */
export const resumeHolds = (
  refused: contracts.Refusal | undefined,
  expected: readonly string[] = [],
): boolean => refused !== undefined && !expected.includes(refused.code);

/** A store copy's records count over every stream, and `run`'s state there (its head, fence and lease). */
async function stored(copy: string, run: contracts.RunRef) {
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: copy });
  try {
    let total = 0;
    for (const s of await store.streams()) {
      const head = (await store.state(s)).head;
      total += head.kind === "committed" ? head.seq : 0;
    }
    const resumed = [];
    for await (const e of store.read({ kind: "run", ref: run } as never)) {
      resumed.push(...(e.kind === "ledger.run.resumed" ? [e.payload as Resumed] : []));
    }
    return { total, state: await store.state({ kind: "run", ref: run } as never), resumed };
  } finally {
    store.close();
  }
}
type Resumed = { readonly reason?: string; readonly previous?: { readonly pid?: number } };

/** What the superseded writer read (deliverable 3; REQ-RUN-332, REQ-RUN-331). */
export interface Superseded {
  /** The taking engine's `runs/resume` (the sweep leaves an expired lease of a live holder `unproven`). */
  resumed?:
    { readonly answer?: string | undefined; readonly refusal?: string | undefined } | undefined;
  /** The run's fence at the stop, then after the takeover; the takeover's reason and holders. */
  fence: number[];
  reason?: string | undefined;
  /** The takeover names the held child as the previous holder, and the next child as the new one. */
  holders?: boolean;
  /**
   * After SIGCONT: its in-flight call's end (a started run's kernel wires the lost lease to no abort,
   * `kernel.ts:3036`, so the call runs to its own deadline), and its engine's typed answer to a cancel.
   */
  halted?: boolean;
  driven?: string | undefined;
  /** Records the store gained across the continue, the next child held at the gate (no other writer). */
  appended?: number;
  /** T72's checker over the store after the continue: its violations. */
  violations?: number;
  /** The store's refusal of the held writer's appends: `superseded` once the fence is past its own. */
  stop?: "superseded" | undefined;
}
/**
 * The superseded writer (deliverable 3) at `replicate`: the holder is stopped by SIGSTOP at its aim, its
 * open request ended in the gate; the next child's composition clock (`EngineJob.clock`, `Lv01Deps.clock`)
 * starts past the lease the stop's copy records, so its sweep takes the run over `lease_expired`; once the
 * eval has moved past the replicate (the next child waits at the gate), the holder is continued by SIGCONT
 * and read, then killed by its handle. `o.clock` gives the next clock from the expiry (T103d's and the
 * mutant's parameter); `o.db` is the job's store, `o.dir` the step's directory.
 */
export function superseded(
  replicate: number,
  o: {
    readonly db: () => string;
    readonly dir: string;
    readonly ms?: number;
    readonly clock?: (expiry: number) => number;
  },
) {
  const read: Superseded = { fence: [] };
  // T103h (ADR-441; worker ruling 2): each snapshot's copy, for the job's census and byte scan.
  const copies: string[] = [];
  const ms = o.ms ?? 60_000;
  const writer: Lv02Writer = {
    replicate,
    hold: async (s, end) => {
      s.child.kill("SIGSTOP");
      end();
      return { aim: undefined, signal: "SIGSTOP", exit: null, drained: false };
    },
    next: async (copy, run) => {
      const { state } = await stored(copy, run);
      read.fence.push(state.fence);
      return { clock: (o.clock ?? ((x) => x + 1000))(state.lease?.expiresAt ?? 0) };
    },
    // The start-up sweep never advances an expired lease of a live holder (`unproven`, `ledger`'s
    // `sweep.ts`), so the next engine takes the run over by its own `runs/resume`, `lease_expired`.
    beside: async (next, run) => {
      await next.next("ready", ms);
      next.child.send({ t: "resume", run });
      const m = await next.next("resumed", ms);
      read.resumed = {
        answer: m?.answer as string | undefined,
        refusal: m?.refusal as string | undefined,
      };
    },
    after: async (next, run, held) => {
      const at = async (n: string) => {
        const s = await snapshot(o.db(), `${o.dir}/supersede-${String(replicate)}-${n}`);
        copies.push(s.copy);
        return s;
      };
      const before = await stored((await at("before")).copy, run);
      const [taken] = before.resumed;
      read.fence.push(before.state.fence);
      read.reason = taken?.reason;
      read.holders =
        taken?.previous?.pid === held.child.pid &&
        before.state.lease?.holder.pid === next.child.pid;
      try {
        held.child.kill("SIGCONT");
        read.halted = (await held.next("halted", ms)) !== undefined;
        held.child.send({ t: "driven", run });
        read.driven = (await held.next("driven", ms))?.code as string | undefined;
      } finally {
        held.child.kill("SIGKILL");
      }
      const last = await at("after");
      read.appended = (await stored(last.copy, run)).total - before.total;
      read.violations = last.checker.violations.length;
      read.stop = before.state.fence > (read.fence[0] ?? Infinity) ? "superseded" : undefined;
    },
  };
  return { writer, read, copies };
}

/**
 * T103d (ADR-437; worker ruling 3 for T103d): the writer's bound on asking a `runs/start` again, well
 * inside `secondWriter`'s own wait for it (`o.ms`, 60 s by default).
 */
export const SWEEP_WAIT_MS = 30_000;
/**
 * T103d (worker ruling 3): `start` asked again every `everyMs` while its engine's own start-up sweep holds
 * it off (`code` reads `sweep_pending`, a refusal that appends nothing), at most `waitMs` in all; any other
 * answer, a refusal included, is final. The writer's composition starts its sweep at its engine's start,
 * so a start made at once can meet it while the job's runs are live.
 */
export async function pastSweep<R>(
  start: () => Promise<R>,
  code: (r: R) => string | undefined,
  waitMs = SWEEP_WAIT_MS,
  everyMs = 100,
): Promise<R> {
  let r = await start();
  for (const end = Date.now() + waitMs; code(r) === "sweep_pending" && Date.now() < end;) {
    await new Promise((resolve) => setTimeout(resolve, everyMs));
    r = await start();
  }
  return r;
}

/** What the second writer read (deliverable 4; REQ-PLAT-302, REQ-RUN-331's INJ-02l cells ride it). */
export interface SecondWriter {
  runs?: readonly contracts.RunRef[];
  /** Each start's answer: its class and refusal code. */
  answers?: unknown;
  /** The job's run streams that moved while it wrote. */
  moved?: number;
  imported?: readonly string[];
  /** Requests its in-process transport was asked (each refused in process; nothing leaves). */
  sent?: number;
  started?: Started;
  drained?: boolean;
}
/**
 * Two writer processes on one store (deliverable 4) at `replicate`: once the next child is spawned to
 * resume it, a second engine process on `o.root`'s home (`../lv02-engine.child.ts`' writer mode, T101c's
 * HOST form) runs `o.ops`' scripted runs while the job's runs write, its environment the allowlist alone.
 * T105b (ADR-455): the next replicate's first request waits for its step, which opens once `beside` ends,
 * so a late writer meets no more writes. With `o.overlaps`, `beside` ends at the writer's first operation,
 * its second waits for a job run to move, and `rest`, at the next replicate, waits for the writer's end.
 */
export function secondWriter(
  replicate: number,
  o: {
    readonly root: string;
    readonly allowed: Readonly<Record<string, string>>;
    readonly dir: string;
    readonly ops?: readonly string[];
    readonly ms?: number;
    readonly overlaps?: boolean;
  },
) {
  const read: SecondWriter = {};
  const ops = o.ops ?? ["op-t103b-writer-1", "op-t103b-writer-2"];
  const { overlaps = false } = o;
  let ended: Promise<void> | undefined;
  const collect = async (w: Spawned, started: readonly Started[]) => {
    try {
      const m = await w.next("wrote", o.ms ?? 60_000);
      Object.assign(read, {
        runs: m?.runs as contracts.RunRef[] | undefined,
        answers: m?.answers,
        moved: m?.moved as number | undefined,
        imported: m?.imported as string[] | undefined,
        sent: m?.sent as number | undefined,
        started: started[0],
      });
    } finally {
      if (w.child.connected) {
        w.child.disconnect();
      }
      await w.exited;
      read.drained = await emptied(w.child.pid as number);
    }
  };
  const writer: Lv02Writer = {
    replicate,
    // Once the next child has read the job's user layer (its `ready`): the writer's HOST form rewrites it.
    beside: async (next) => {
      await next.next("ready", o.ms ?? 60_000);
      const started: Started[] = [];
      const as = { mode: "writer", root: o.root, op: ops[0] ?? "", key: HOST_KEY } as const;
      const input = { ...as, ops, ...(overlaps ? { overlaps } : {}) };
      const w: Spawned = spawnEngine(input, {
        allowed: o.allowed,
        dir: `${o.dir}/writer`,
        started,
      });
      ended = collect(w, started);
      await (overlaps ? Promise.race([w.next("first", o.ms ?? 60_000), ended]) : ended);
    },
  };
  const rest: Lv02Writer = { replicate: replicate + 1, beside: async () => ended };
  return { writer, rest, read };
}
/** Each commit group whole on its stream: its records at consecutive positions, none between them. */
export function groupsWhole(rs: Records): boolean {
  const seqs = new Map<string, number[]>();
  rs.forEach((r) => seqs.set(r.commit, [...(seqs.get(r.commit) ?? []), r.seq]));
  return [...seqs.values()].every((q) => q.every((x, i) => i === 0 || x === (q[i - 1] ?? 0) + 1));
}

/** The failed append group (deliverable 5): P7's reading, a `seam-finding` scope record in INJ-02p's form. */
export const FAILED_APPEND = Object.freeze({
  id: "lv02/failed-append-group",
  status: "seam-finding",
  rows: Object.freeze(["REQ-RUN-100"]),
  seam: "no public composed append is refused typed: the store port opens SQLite with the ambient deps only (sdk's defaults/roles.ts:403), so SqliteStoreDeps.fault is never bound on the composed path",
  basis: "ADR-432's P7; D-FIX.7-1 (4), INJ-02p's form; ruling 1 for T103b, point 2",
} as const);
/** A cell's claim: a scope record (a `seam-finding`) holds its rows, never a pass. */
export const scopeClaim = (record: { readonly status: string }): ClaimStatus =>
  record.status === "seam-finding" ? "hold" : "not-run";
/** Each `model.call.requested` that enables a provider-executed tool, by its recorded effect ceiling (REQ-RUN-318's condition). */
export const ceilings = (rs: Records) =>
  of(rs, "model.call.requested").filter(
    (x) => (x.payload as { effectCeiling?: string }).effectCeiling !== undefined,
  );

/** LV-02's cells for the two rows whose lines name no catalogued cell (`leg-amendments-r1.csv` 112, 118). */
export const LV02_CELLS: Readonly<Record<string, string>> = Object.freeze({
  "REQ-RUN-100": FAILED_APPEND.id,
  "REQ-RUN-318": "lv02/mid/kill",
});
/** LV-01's two bindings to LV-02 with LV-02's cell ids given (deliverable 6). */
export const LV02_BINDINGS = Object.freeze(
  LV01_BINDINGS.flatMap((b) => {
    const cell = LV02_CELLS[b.row];
    return cell && b.leg === "LV-02" ? [{ ...b, cell }] : [];
  }),
);
/**
 * The two cells' claims: REQ-RUN-318's on the mid-step kill's run checks (the kill held at the client's
 * `start` event: after `model.call.requested` and its reservation, before the request reaches the
 * transport, so no crash during a stream; ruling 1 for T103b, point 4), REQ-RUN-100's on the scope record.
 */
export function lv02BindingCells(mid: readonly (readonly string[])[]): ClaimCell[] {
  const ran = mid.length > 0 && mid.every((h) => h.length === 0);
  return [
    {
      cell: FAILED_APPEND.id,
      leg: "LV-02",
      status: scopeClaim(FAILED_APPEND),
      why: FAILED_APPEND.seam,
    },
    {
      cell: LV02_CELLS["REQ-RUN-318"] ?? "",
      leg: "LV-02",
      status: ran ? "pass" : "hold",
      why: "the mid-step kill, before the request reaches the transport (ADR-434)",
    },
  ];
}
/** The two rows read through `boundClaims` with LV-02's bindings, each beside the claim its own LV-02 cell gives. */
export function lv02Bound(claims: ClaimReport) {
  return boundClaims(claims, LV02_BINDINGS).map((x) => {
    const cell = LV02_BINDINGS.find((b) => b.row === x.row)?.cell;
    const cells = claims.rows.find((r) => r.row === x.row)?.cells ?? [];
    const on = cells.find((c) => c.leg === "LV-02" && c.cell === cell);
    return { ...x, cell, on: on?.status };
  });
}
