/**
 * The headless client's run path (SD-167; REQ-DX-318, REQ-DX-333's C0 slice; U2 §5; ADR-376). One
 * entry, `runHeadless`, reads one command line with T96's `readInvocation`, answers it over the
 * reference engine, writes `cli-output@1` through the embedder's writers, drains the engine and
 * returns the one result, whose exit code is T96's `exitCodeOf`. It reads no terminal and touches no
 * `process` member: the process binding, its signals and its exit are the embedder's (T96b's).
 * - **The start** goes through T95b's onboarding over a Session wrapper that gives the prompt, or the
 *   request's content reference, as `runs/start`'s `task`, and keeps the start reply's class: an
 *   `outcome-unknown` start exits 8, never 3. A verified definition with no test argv is refused by
 *   the onboarding before any call (D-T93a-2), and exits 2.
 * - **The observation** reads the run by its cursor over `runs/events`, woken by the frames of a
 *   `runs/subscribe` opened from that cursor before each read. Each event must follow the last one by
 *   its sequence and its hash chain, else a `resync` record is written first; an `evicted` frame
 *   reopens the subscription from the client's own cursor, and an engine `resync` is written as one.
 *   The writer's bounded queue holds the loop, so a consumer that stops reading stops the client's
 *   reads, never its committed facts. It ends at the terminal record, or at a suspended or parked head.
 * - **`run wait`** observes an existing run the same way; **`run inspect`** answers T95b's conversation
 *   view. Neither mutates the run.
 * - **Nothing leaves before T96b.** No plaintext export, no `content` record from a run, no approval
 *   answer, no signal handler: an approval waits on the engine's own route until its deadline.
 */
import { contracts, type contractsEngine, type contractsRun } from "@heniochos/sdk";
import { commandAt } from "./commands.js";
import { conversationView } from "./conversation-view.js";
import type { ReferenceConnection, ReferenceEngine } from "./engine.js";
import {
  type CliResult,
  type ExitFacts,
  type Observed,
  type OperationSummary,
  exitCodeOf,
  usageOf,
  verificationOf,
} from "./headless-exit.js";
import { type CliOutput, type OutputWriters, createOutput } from "./headless-output.js";
import {
  type HeadlessInput,
  type HeadlessRequest,
  formatOf,
  readInvocation,
} from "./headless-request.js";
import type { OnboardingRequest } from "./onboarding.js";

/** The embedder's side of one invocation: its writers, the engine's clock, and a verified task. */
export interface HeadlessIO extends OutputWriters {
  /** The clock the engine's composition was given, which the drain's deadline is read from. */
  readonly clock: contracts.Clock;
  /** A verified start's test command less its argv, and the task's fields (the onboarding's). */
  readonly task?: OnboardingRequest["task"];
}
/** The drain's budget after the result (U2 §5.2's proposed 10 seconds). */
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
});
const OUTCOME = "ledger.run.";

type Session = contractsEngine.EngineClient;
type Event = contracts.EventEnvelope;
type Frame = contractsEngine.EngineFrame;
type ResultBody = Omit<CliResult, "schema" | "kind" | "outputSeq">;
/** What one observation read: its cursor and chain, the run's state, and its terminal outcome. */
interface Seen {
  cursor: number;
  hash?: string;
  observed: Observed;
  terminal?: contractsRun.TerminalOutcome;
  plan?: string | undefined;
}

const summaryOf = (r: contracts.Refusal) => ({
  code: r.code,
  reason: r.reason,
  ...(r.path ? { path: r.path } : {}),
});
/** The result body of `operation` on `run`, as `seen`, for an output `complete` or not. */
function resultOf(
  operation: OperationSummary,
  at: { readonly run?: contracts.RunRef; readonly seen?: Seen; readonly required: boolean },
  complete: boolean,
): ResultBody {
  const { run, seen } = at;
  const terminal = seen?.terminal;
  const observed = seen?.observed ?? (operation.status === "unknown" ? "unknown" : "not_admitted");
  const facts: ExitFacts = {
    operation: operation.status,
    observed,
    ...(terminal ? { terminal } : {}),
    outputComplete: complete,
  };
  const result = terminal?.kind === "completed" ? terminal.result : undefined;
  return {
    ...(run ? { runId: run.run as string } : {}),
    ...(run && seen ? { cursor: { run, seq: seen.cursor } } : {}),
    operation,
    observed,
    ...(terminal ? { terminal } : {}),
    verification: verificationOf(terminal, at.required),
    usage: usageOf(terminal),
    content: result ? [result] : [],
    outputComplete: complete,
    exitCode: exitCodeOf(facts),
  };
}
/** An invocation that observes no run: its refusal's code on stderr, then its result. */
async function unobserved(
  out: CliOutput,
  operation: OperationSummary,
  required = false,
): Promise<CliResult> {
  await out.diagnose(operation.refusal?.code ?? "unknown");
  return out.end((complete) => resultOf(operation, { required }, complete));
}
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
 * engine `resync`, which is written first. Answers false when the subscription must be reopened.
 */
async function woken(frames: AsyncIterator<Frame>, out: CliOutput, seen: Seen) {
  for (;;) {
    const next = await frames.next();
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
/** Observes `run` from its start until its terminal record, or a suspended or parked head. */
async function observe(c: ReferenceConnection, run: contracts.RunRef, out: CliOutput) {
  const seen: Seen = { cursor: 0, observed: "running" };
  let frames: AsyncIterator<Frame> | undefined;
  let idle = 0;
  for (;;) {
    if (frames === undefined) {
      idle += 1;
      const from = [{ run, seq: seen.cursor }];
      const sub =
        idle > IDLE_SUBSCRIPTIONS
          ? undefined
          : await c.client.runs.subscribe({ runs: [run], from });
      if (sub?.kind !== "result") {
        return { ...seen, observed: "unknown" as const };
      }
      frames = c.frames(sub.value.subscription)[Symbol.asyncIterator]();
    }
    const before = seen.cursor;
    if (!(await readOn(c.client, run, out, seen))) {
      return { ...seen, observed: "unknown" as const };
    }
    idle = seen.cursor > before ? 0 : idle;
    if (seen.observed !== "running") {
      return seen;
    }
    if (!(await woken(frames, out, seen))) {
      frames = undefined;
    }
  }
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
/** `run`: the start through the onboarding over the task-giving wrapper, then the observation. */
async function started(
  engine: ReferenceEngine,
  c: ReferenceConnection,
  request: HeadlessRequest,
  out: CliOutput,
  io: HeadlessIO,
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
  const seen = await observe(c, run, out);
  const at = { run, seen, required: required ?? false };
  return out.end((complete) => resultOf(operation, at, complete));
}
/** `run wait`: the run's observation, after `runs/get` answers that the Session may read it. */
async function waited(
  engine: ReferenceEngine,
  c: ReferenceConnection,
  run: contracts.RunRef,
  out: CliOutput,
) {
  const got = await c.client.runs.get({ run });
  if (got.kind !== "result") {
    return refusedBy(
      out,
      "refused",
      contracts.refusal(got.error.data.code, got.error.message, ["run"]),
    );
  }
  const seen = await observe(c, run, out);
  const entry = engine.definitions.find((d) => d.planDigest === seen.plan);
  const at = { run, seen, required: entry?.verified ?? true };
  return out.end((complete) => resultOf({ status: "accepted" }, at, complete));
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
  const seen: Seen = { cursor: view.cursor, observed, ...(terminal ? { terminal } : {}) };
  const at = { run, seen, required: entry?.verified ?? true };
  return out.end((complete) => ({ ...resultOf({ status: "accepted" }, at, complete), view }));
}

/**
 * Answers one headless command line over the reference engine `engine`: `run`, `run wait` or `run
 * inspect`, with its one input from `input`, writing `cli-output@1` through `io`. A refusal of the
 * command line, or a reader that throws, exits 2 before any engine call. The engine is drained by
 * `io`'s clock plus `DRAIN_BUDGET_MS` before the result is returned.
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
  try {
    if (!read.ok) {
      return await refusedBy(out, "invalid", read.error);
    }
    const invocation = read.value;
    await out.record({
      kind: "hello",
      version: 1,
      format,
      content: "references",
      deltas: invocation.deltas,
      features: invocation.deltas ? ["deltas"] : [],
    });
    const opened = engine.open();
    if (!opened.ok) {
      return await refusedBy(out, "refused", opened.error);
    }
    const c = opened.value;
    try {
      if (invocation.verb === "run") {
        return await started(engine, c, invocation.request, out, io);
      }
      const run = { scope: engine.scope, run: invocation.run } as unknown as contracts.RunRef;
      return invocation.verb === "wait"
        ? await waited(engine, c, run, out)
        : await inspected(engine, c, run, out);
    } finally {
      c.close();
    }
  } finally {
    await engine.close(new Date(io.clock.now() + DRAIN_BUDGET_MS).toISOString());
  }
}
