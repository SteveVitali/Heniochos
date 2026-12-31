/**
 * The headless client's run path (SD-167; REQ-DX-318, REQ-DX-333's C0 slice; U2 §5; ADR-376). One
 * entry, `runHeadless`, reads one command line with T96's `readInvocation`, answers it over the
 * reference engine, writes `cli-output@1` through the embedder's writers, drains the engine and
 * returns the one result, whose exit code is T96's `exitCodeOf`. It reads no terminal and touches no
 * `process` member: the process binding and its exit are the embedder's, which reports its signals and
 * its stdout's broken pipe through `HeadlessIO.triggers` (T96b).
 * - **The start** goes through T95b's onboarding over a Session wrapper that gives the prompt, or the
 *   request's content reference, as `runs/start`'s `task`, and keeps the start reply's class: an
 *   `outcome-unknown` start exits 8, never 3. A verified definition with no test argv is refused by
 *   the onboarding before any call (D-T93a-2), and exits 2.
 * - **The observation** reads the run by its cursor over `runs/events`, woken by the frames of a
 *   `runs/subscribe` opened from that cursor before the first read and again after each eviction or
 *   end, and kept open between reads. Each event must follow the last one by its sequence and its hash
 *   chain, else a `resync` record is written first; an engine `resync` is written as one. The writer's
 *   bounded queue holds the loop, so a consumer that stops reading stops the client's reads, never its
 *   committed facts. It ends at the terminal record, or at a suspended or parked head, but reads on
 *   past a suspension whose every wait is an approval of the run that the client answered (T96b), and
 *   past one a driver stop left until the engine's start-up sweep, which resumes such a run, has ended
 *   (FIX.25; ADR-464). The client itself never resumes a run.
 * - **`run wait`** observes an existing run the same way, from cursor 0; **`run inspect`** answers
 *   T95b's conversation view. Neither mutates the run.
 * - **The live controls (T96b; ADR-377).** The embedder's triggers stop the observation wherever it
 *   waits (`headless-dispatch.ts`): a signal cancels the run once and reconciles within the drain
 *   bound, a second one exits at once; a broken pipe or an expired `--wait-ms` never cancels, and the
 *   drain leaves the run at a resumable suspension. Each approval of the client's run is denied at
 *   once through the headless renderer (`headless-approvals.ts`).
 * - **The presentation gate (T96c; ADR-378).** Plaintext leaves only through it: under `content:
 *   "plaintext"` and `--format jsonl`, after the run's terminal record and before its result and the
 *   drain, the result's content references are exported to the `presentation@1` destination and
 *   written as `content` records only once the export's committed answer admits them, whole or not at
 *   all, and cut by a stop (`headless-gate.ts`). Under `--format json` the result keeps references.
 */
import { contracts, type contractsEngine, type contractsRun } from "@heniochos/sdk";
import { type DefinitionEntry, commandAt } from "./commands.js";
import { conversationView } from "./conversation-view.js";
import type { ReferenceConnection, ReferenceEngine } from "./engine.js";
import { denyAsked, earliestOf } from "./headless-approvals.js";
import { type Dispatch, type HeadlessTriggers, dispatcher } from "./headless-dispatch.js";
import { PRESENTATION_CODES, presented } from "./headless-gate.js";
import {
  type CliResult,
  type ExitFacts,
  type Observed,
  type OperationSummary,
  exitCodeOf,
  usageOf,
  verificationOf,
} from "./headless-exit.js";
import {
  CLI_OUTPUT_SCHEMA,
  type CliOutput,
  type OutputWriters,
  createOutput,
} from "./headless-output.js";
import {
  type CliFormat,
  type HeadlessInput,
  type HeadlessInvocation,
  type HeadlessRequest,
  formatOf,
  readInvocation,
} from "./headless-request.js";
import type { OnboardingRequest } from "./onboarding.js";

/**
 * The embedder's side of one invocation: its writers, the engine's clock, a verified task, and its
 * trigger source.
 */
export interface HeadlessIO extends OutputWriters {
  /** The clock the engine's composition was given, which the drain's deadline is read from. */
  readonly clock: contracts.Clock;
  /** A verified start's test command less its argv, and the task's fields (the onboarding's). */
  readonly task?: OnboardingRequest["task"];
  /** The process's signals and its stdout's broken pipe, and the alarm (T96b); none by default. */
  readonly triggers?: HeadlessTriggers;
}
/** The drain's budget after the result, and a signal's reconciliation bound (U2 §5.2's 10 seconds). */
export const DRAIN_BUDGET_MS = 10_000;
/** One `runs/events` page: with the queue, the most events the client holds. */
const PAGE = 16;
/** The subscriptions opened in a row with no event read, before the observation reads unknown. */
const IDLE_SUBSCRIPTIONS = 3;
/** Each life record's state: driven, or stopped at a resumable suspension or a park. */
const LIFE: Readonly<Record<string, Observed>> = Object.freeze({
  "ledger.run.started": "running",
  "ledger.run.resumed": "running",
  "ledger.run.unparked": "running",
  "ledger.run.suspended": "suspended",
  "ledger.run.parked": "parked",
  // A turn opens only on a driven run: the in-process wake past an answered approval (T96b).
  "ledger.turn.opened": "running",
});
const OUTCOME = "ledger.run.";
/** The stderr code of a broken pipe's detach (T96b). */
const DETACHED = "stdout/detached";

type Session = contractsEngine.EngineClient;
type Event = contracts.EventEnvelope;
type Frame = contractsEngine.EngineFrame;
type ResultBody = Omit<CliResult, "schema" | "kind" | "outputSeq">;
type Wait = { readonly source: { readonly kind: string; readonly approval?: string } };
/**
 * What one observation read: its cursor and chain, the run's state, its terminal outcome, its last
 * suspension, and the approvals it saw requested and has not sent an answer for, and those it denied.
 */
interface Seen {
  cursor: number;
  hash?: string;
  observed: Observed;
  terminal?: contractsRun.TerminalOutcome;
  plan?: string | undefined;
  suspension?: { readonly waits?: readonly Wait[]; readonly driverStop?: string };
  readonly asked: Set<string>;
  readonly answered: Set<string>;
}
/** A cut: settled once its stop comes, and read at once by `done`. */
interface Cut {
  readonly settled: Promise<void>;
  done: boolean;
}
/** A subscription's frames, with the one still awaited when the sweep's end came first. */
interface Frames {
  readonly from: AsyncIterator<Frame>;
  awaited?: Promise<IteratorResult<Frame>>;
}
const cutOf = (p: Promise<unknown>): Cut => {
  const cut: Cut = { done: false, settled: p.then(() => void (cut.done = true)) };
  return cut;
};
const seenAt = (): Seen => ({
  cursor: 0,
  observed: "running",
  asked: new Set(),
  answered: new Set(),
});

const summaryOf = (r: contracts.Refusal) => ({
  code: r.code,
  reason: r.reason,
  ...(r.path ? { path: r.path } : {}),
});
/** Where a result stands: its run, what was seen of it, and the stop that ended its observation. */
interface At {
  readonly run?: contracts.RunRef;
  readonly seen?: Seen;
  readonly required: boolean;
  readonly signal?: ExitFacts["signal"];
  readonly detached?: boolean;
  /** A stop cut the presentation gate's writing (T96c): the output is incomplete. */
  readonly isCut?: boolean;
}
/** The content references of a completed run's result. */
const contentOf = (terminal: contractsRun.TerminalOutcome | undefined) =>
  terminal?.kind === "completed" && terminal.result ? [terminal.result] : [];
/** The result body of `operation` on `run`, as `seen`, for an output `complete` or not. */
function resultOf(operation: OperationSummary, at: At, complete: boolean): ResultBody {
  const { run, seen } = at;
  const terminal = seen?.terminal;
  const observed = seen?.observed ?? (operation.status === "unknown" ? "unknown" : "not_admitted");
  const facts: ExitFacts = {
    operation: operation.status,
    ...(at.signal ? { signal: at.signal } : {}),
    ...(at.detached ? { detached: true } : {}),
    observed,
    ...(terminal ? { terminal } : {}),
    outputComplete: complete,
  };
  return {
    ...(run ? { runId: run.run as string } : {}),
    ...(run && seen ? { cursor: { run, seq: seen.cursor } } : {}),
    operation,
    observed,
    ...(terminal ? { terminal } : {}),
    verification: verificationOf(terminal, at.required),
    usage: usageOf(terminal),
    content: contentOf(terminal),
    outputComplete: complete,
    exitCode: exitCodeOf(facts),
  };
}
/** A result that is never written: after a broken pipe, or at a second signal. */
const unwritten = (body: ResultBody): CliResult =>
  Object.freeze({ schema: CLI_OUTPUT_SCHEMA, kind: "result", outputSeq: 0, ...body });
/** An invocation that observes no run: its refusal's code on stderr, then its result. */
async function unobserved(
  out: CliOutput,
  operation: OperationSummary,
  required = false,
): Promise<CliResult> {
  await out.diagnose(operation.refusal?.code ?? "unknown");
  return out.end((complete) => resultOf(operation, { required }, complete));
}
/** The run `run` names in `engine`'s scope. */
const runOf = (engine: ReferenceEngine, run: string) =>
  ({ scope: engine.scope, run }) as unknown as contracts.RunRef;
/** A refusal before any run is observed, by the client (`invalid`) or by the engine. */
const refusedBy = (out: CliOutput, status: "invalid" | "refused", r: contracts.Refusal) =>
  unobserved(out, { status, refusal: summaryOf(r) });

/** Reads `run` after `seen`'s cursor, page by page, writing each event; false if a read fails. */
async function readOn(session: Session, run: contracts.RunRef, out: CliOutput, seen: Seen) {
  for (;;) {
    const after = seen.cursor > 0 ? { after: seen.cursor } : {};
    const reply = await session.runs.events({ run, ...after, limit: PAGE });
    if (reply.kind !== "result") {
      return false;
    }
    const { events } = reply.value as { readonly events: readonly Event[] };
    for (const e of events) {
      // An event at or behind the cursor is written already: deduplicated by its identity.
      if (e.seq < seen.cursor || (e.seq === seen.cursor && e.hash === seen.hash)) {
        continue;
      }
      const isChained = seen.hash === undefined || e.previous === seen.hash;
      if (e.seq !== seen.cursor + 1 || !isChained) {
        await out.record({
          kind: "resync",
          reason: "store_changed",
          resumeFrom: { run, seq: seen.cursor },
        });
      }
      await out.event({ run, seq: e.seq }, e);
      seen.cursor = e.seq;
      seen.hash = e.hash;
      if (e.kind === "compose.plan.bound") {
        seen.plan = (e.payload as { binding?: { planDigest?: string } }).binding?.planDigest;
      }
      if (e.kind === "authority.approval.requested") {
        seen.asked.add((e.payload as { approval: string }).approval);
      }
      if (e.kind === "authority.approval.resolved") {
        seen.asked.delete((e.payload as { approval: string }).approval);
      }
      if (e.kind === "ledger.run.suspended") {
        seen.suspension = e.payload as NonNullable<Seen["suspension"]>;
      }
      if (contracts.RUN_OUTCOMES.some((o) => e.kind === `${OUTCOME}${o}`)) {
        seen.terminal = e.payload as contractsRun.TerminalOutcome;
        seen.observed = e.kind.slice(OUTCOME.length) as Observed;
        return true;
      }
      seen.observed = LIFE[e.kind] ?? seen.observed;
    }
    if (events.length < PAGE) {
      return true;
    }
  }
}
/**
 * Waits on `frames` for a reason to read again: an event past the cursor, the run's end, or an
 * engine `resync`, which is written first. Answers false when the subscription must be reopened, and
 * undefined at the first of `ends`, which leaves the frame still awaited to the next wait.
 */
async function woken(frames: Frames, out: CliOutput, seen: Seen, ends: readonly Cut[]) {
  for (;;) {
    frames.awaited ??= frames.from.next();
    const next = await Promise.race([frames.awaited, ...ends.map((end) => end.settled)]);
    if (next === undefined) {
      return undefined;
    }
    delete frames.awaited;
    if (next.done === true || next.value.type === "evicted") {
      return false;
    }
    const f = next.value;
    if (f.type === "resync") {
      await out.record({
        kind: "resync",
        reason: f.reason,
        ...(f.resumeFrom ? { resumeFrom: f.resumeFrom } : {}),
      });
      // A store behind the cursor is read again from its head: the consumer refreshes.
      if (f.resumeFrom !== undefined && f.resumeFrom.seq < seen.cursor) {
        seen.cursor = f.resumeFrom.seq;
        delete seen.hash;
      }
      return true;
    }
    if (f.type === "delta" && f.after.seq === seen.cursor) {
      out.delta(f.after, f.delta);
    }
    if ((f.type === "event" && f.cursor.seq > seen.cursor) || f.type === "end") {
      return true;
    }
  }
}
/** Whether `seen`'s suspended head waits only on approvals of the run that the client denied. */
const isAnswered = ({ observed, suspension: s, answered }: Seen) =>
  observed === "suspended" &&
  s?.driverStop === undefined &&
  (s?.waits?.length ?? 0) > 0 &&
  (s?.waits ?? []).every(
    (w) => w.source.kind === "hitl_response" && answered.has(w.source.approval as string),
  );
/** Whether `seen` stands at a suspension that a driver stop left, as the suspension itself says. */
const isDriverStopped = ({ observed, suspension }: Seen) =>
  observed === "suspended" && suspension?.driverStop !== undefined;
/**
 * Observes `run` after `seen` until its terminal record, a suspended or parked head it does not read
 * past, or `cut`; with `settle`, only until the terminal record or `cut`. `deny` answers each approval
 * the observation saw requested.
 *
 * A driver stop's suspension is a place to wait until `swept`, the start-up sweep's end. Once the
 * observation has gone on past one, the first read begun after that end decides, a `running` head
 * included, since a resume can exit recording nothing; unless a denial of the client's was accepted,
 * whose takeover drives the run. An observation that met no such suspension is never ended by `swept`.
 */
async function observe(
  c: ReferenceConnection,
  run: contracts.RunRef,
  out: CliOutput,
  seen: Seen,
  cut: Cut,
  o: { readonly settle?: boolean; readonly deny?: () => Promise<void>; readonly swept?: Cut } = {},
) {
  let frames: Frames | undefined;
  let idle = 0;
  let isPast = false;
  for (;;) {
    if (frames === undefined) {
      idle += 1;
      const from = [{ run, seq: seen.cursor }];
      const sub =
        idle > IDLE_SUBSCRIPTIONS
          ? undefined
          : await c.client.runs.subscribe({ runs: [run], from });
      if (sub?.kind !== "result") {
        seen.observed = "unknown";
        return;
      }
      frames = { from: c.frames(sub.value.subscription)[Symbol.asyncIterator]() };
    }
    // Sampled before the read, never after it: the page's writing and the denial come between, so an
    // end sampled at the stop test could belong to a head already stale.
    const isSwept = o.swept?.done ?? true;
    const before = seen.cursor;
    if (!(await readOn(c.client, run, out, seen))) {
      seen.observed = "unknown";
      return;
    }
    if (seen.asked.size > 0 && o.deny && !cut.done) {
      await o.deny();
    }
    idle = seen.cursor > before ? 0 : idle;
    const isWaiting = !isSwept && isDriverStopped(seen);
    isPast ||= isWaiting;
    const isUndriven = isPast && isSwept && seen.answered.size === 0;
    const isStopped = seen.observed === "running" ? isUndriven : !isWaiting && !isAnswered(seen);
    if (seen.terminal !== undefined || (isStopped && !o.settle) || cut.done) {
      return;
    }
    const ends = isPast && !isSwept && o.swept ? [cut, o.swept] : [cut];
    const woke = await woken(frames, out, seen, ends);
    if (woke === undefined && cut.done) {
      return;
    }
    if (woke === false) {
      frames = undefined;
    }
  }
}
/**
 * Observes `run` until its end or `d`'s first stop, denying each approval it saw requested. On a
 * signal, a run with no terminal record is cancelled once and read on until its terminal record or the
 * drain bound on `io.clock`; past the bound, a run the records show running is `unknown`.
 */
async function followed(
  engine: ReferenceEngine,
  c: ReferenceConnection,
  run: contracts.RunRef,
  out: CliOutput,
  d: Dispatch,
) {
  const seen = seenAt();
  const entryOf = (): DefinitionEntry | undefined =>
    engine.definitions.find((e) => e.planDigest === seen.plan);
  const deny = () => denyAsked(c.client, run, out, seen, earliestOf(entryOf()));
  await observe(c, run, out, seen, cutOf(d.stopped), { deny, swept: cutOf(engine.swept) });
  const { stop } = d;
  if ((stop === "SIGINT" || stop === "SIGTERM") && seen.terminal === undefined) {
    const reason = `the headless client caught ${stop}`;
    await c.client.runs.cancel({ operationId: `op-${crypto.randomUUID()}`, run, reason });
    const bound = cutOf(Promise.race([d.after(DRAIN_BUDGET_MS), d.again]));
    void bound.settled.then(() => out.interrupt());
    await observe(c, run, out, seen, bound, { settle: true });
    seen.observed =
      seen.terminal === undefined && seen.observed === "running" ? "unknown" : seen.observed;
  }
  return { seen, entry: entryOf() };
}
/** The result at `at`: written, unless the pipe broke, when stderr names the detach and nothing is. */
async function ended(out: CliOutput, d: Dispatch, operation: OperationSummary, at: At) {
  const { stop } = d;
  if (d.exited) {
    return unwritten(resultOf(operation, at, false));
  }
  if (stop === "pipe") {
    await out.diagnose(DETACHED);
    return unwritten(resultOf(operation, { ...at, detached: true }, false));
  }
  const signal = stop === "SIGINT" || stop === "SIGTERM" ? { signal: stop } : {};
  return out.end((complete) => resultOf(operation, { ...at, ...signal }, complete && !at.isCut));
}

/** The operation a start's reply says: never sent, accepted, definitely refused, or unknown. */
function operationOf(
  request: HeadlessRequest,
  reply: contractsEngine.EngineReply<unknown> | undefined,
  onboarded: contracts.Result<unknown, contracts.Refusal>,
): OperationSummary {
  const { operationId } = request;
  if (reply === undefined) {
    const refusal = onboarded.ok ? undefined : summaryOf(onboarded.error);
    return { status: "invalid", operationId, ...(refusal ? { refusal } : {}) };
  }
  if (reply.kind === "error") {
    const refusal = { code: reply.error.data.code, reason: reply.error.message };
    return { status: "refused", operationId, refusal };
  }
  const result = reply.value as contractsEngine.EngineMutationResult;
  if (result.class === "success") {
    return { status: "accepted", operationId, replayed: result.receipt.replayed };
  }
  const status = result.class === "outcome-unknown" ? "unknown" : "refused";
  return { status, operationId, refusal: summaryOf(result.refusal) };
}
/**
 * `run`: the start through the onboarding over the task-giving wrapper, then the observation, then a
 * plaintext request's presentation gate in `format`.
 */
async function started(
  engine: ReferenceEngine,
  c: ReferenceConnection,
  request: HeadlessRequest,
  format: CliFormat,
  out: CliOutput,
  io: HeadlessIO,
  d: Dispatch,
): Promise<CliResult> {
  const part =
    "text" in request.input
      ? { kind: "text", text: request.input.text }
      : { kind: "content", ref: request.input.content };
  let reply: contractsEngine.EngineReply<unknown> | undefined;
  const runs = {
    ...c.client.runs,
    start: async (params: object, options?: contracts.CallOptions) =>
      (reply = await c.client.runs.start({ ...params, task: { parts: [part] } } as never, options)),
  };
  const onboarded = await engine.onboard({ ...c.client, runs } as Session, {
    operationId: request.operationId,
    definition: request.definition,
    answers: { testArgv: async () => request.test?.argv, unverified: async () => undefined },
    ...(io.task ? { task: io.task } : {}),
  });
  const operation = operationOf(request, reply, onboarded);
  const required = commandAt(engine.commands, ["start", request.definition])?.entry?.verified;
  if (operation.status === "invalid") {
    return unobserved(out, operation, required);
  }
  const run = onboarded.ok ? onboarded.value.run : undefined;
  const { status, replayed, refusal } = operation;
  await out.record({
    kind: "receipt",
    operationId: request.operationId,
    status: status as "accepted" | "refused" | "unknown",
    ...(run ? { runId: run.run as string } : {}),
    ...(replayed === undefined ? {} : { replayed }),
    ...(refusal ? { refusal } : {}),
  });
  if (run === undefined) {
    return unobserved(out, operation, required);
  }
  const { seen } = await followed(engine, c, run, out, d);
  let isCut = false;
  if (request.content === "plaintext" && format === "json") {
    // The JSON framing writes only the result: no export, no decision, references only (ADR-378).
    await out.diagnose(PRESENTATION_CODES.referencesOnly);
  } else if (request.content === "plaintext") {
    isCut = await presented(engine.presentation, c.client, contentOf(seen.terminal), out, d);
  }
  return ended(out, d, operation, { run, seen, required: required ?? false, isCut });
}
/** `run wait`: the run's observation, after `runs/get` answers that the Session may read it. */
async function waited(
  engine: ReferenceEngine,
  c: ReferenceConnection,
  run: contracts.RunRef,
  out: CliOutput,
  d: Dispatch,
) {
  const got = await c.client.runs.get({ run });
  if (got.kind !== "result") {
    return refusedBy(
      out,
      "refused",
      contracts.refusal(got.error.data.code, got.error.message, ["run"]),
    );
  }
  const { seen, entry } = await followed(engine, c, run, out, d);
  return ended(out, d, { status: "accepted" }, { run, seen, required: entry?.verified ?? true });
}
/** `run inspect`: one result carrying the run's conversation view, read through the Session. */
async function inspected(
  engine: ReferenceEngine,
  c: ReferenceConnection,
  run: contracts.RunRef,
  out: CliOutput,
) {
  const viewed = await conversationView(c.client, run, engine.health().storeHeld);
  if (!viewed.ok) {
    return refusedBy(out, "refused", viewed.error);
  }
  const view = viewed.value;
  const terminal = view.terminal?.outcome as contractsRun.TerminalOutcome | undefined;
  const observed: Observed = terminal?.kind ?? (view.state === "ended" ? "unknown" : view.state);
  const entry = engine.definitions.find((d) => d.planDigest === view.binding.planDigest);
  const seen: Seen = {
    ...seenAt(),
    cursor: view.cursor,
    observed,
    ...(terminal ? { terminal } : {}),
  };
  const at = { run, seen, required: entry?.verified ?? true };
  return out.end((complete) => ({ ...resultOf({ status: "accepted" }, at, complete), view }));
}

/**
 * Answers one headless command line over the reference engine `engine`: `run`, `run wait` or `run
 * inspect`, with its one input from `input`, writing `cli-output@1` through `io`. A refusal of the
 * command line, or a reader that throws, exits 2 before any engine call. The engine is drained by
 * `io`'s clock plus `DRAIN_BUDGET_MS` before the result is returned. A signal caught after the first
 * stop answers at once, without waiting for the output or the drain, with a result never written.
 */
export async function runHeadless(
  engine: ReferenceEngine,
  argv: readonly string[],
  input: HeadlessInput,
  io: HeadlessIO,
): Promise<CliResult> {
  const unread = contracts.refusal("engine/invalid_params", "the input could not be read", [
    "input",
  ]);
  const read = await readInvocation(argv, input).catch(() => contracts.err(unread));
  const format = read.ok ? read.value.format : formatOf(argv);
  const out = createOutput(format, io, read.ok && read.value.deltas);
  const d = dispatcher(io);
  void d.stopped.then(() => out.interrupt());
  let isAtOnce = false;
  const atOnce = d.again.then((signal) => {
    isAtOnce = true;
    out.interrupt();
    return unwritten(resultOf({ status: "unknown" }, { required: false, signal }, false));
  });
  try {
    return await Promise.race([answered(engine, read, out, io, d), atOnce]);
  } finally {
    const closing = engine.close(new Date(io.clock.now() + DRAIN_BUDGET_MS).toISOString());
    await Promise.race([closing, isAtOnce ? undefined : atOnce]);
    d.close();
  }
}
/** The invocation `read`, answered through `out` with `d`'s stops. */
async function answered(
  engine: ReferenceEngine,
  read: contracts.Result<HeadlessInvocation, contracts.Refusal>,
  out: CliOutput,
  io: HeadlessIO,
  d: Dispatch,
): Promise<CliResult> {
  if (!read.ok) {
    return refusedBy(out, "invalid", read.error);
  }
  const invocation = read.value;
  await out.record({
    kind: "hello",
    version: 1,
    format: invocation.format,
    content: invocation.verb === "run" ? invocation.request.content : "references",
    deltas: invocation.deltas,
    features: invocation.deltas ? ["deltas"] : [],
  });
  const opened = engine.open();
  if (!opened.ok) {
    return refusedBy(out, "refused", opened.error);
  }
  const c = opened.value;
  try {
    if (invocation.verb === "inspect") {
      return await inspected(engine, c, runOf(engine, invocation.run), out);
    }
    d.expire(invocation.waitMs);
    return invocation.verb === "run"
      ? await started(engine, c, invocation.request, invocation.format, out, io, d)
      : await waited(engine, c, runOf(engine, invocation.run), out, d);
  } finally {
    c.close();
  }
}
