/**
 * The resumer (SD-073, SD-079; ADR-161, ADR-162; spec §5.2; R4 §3.3, §3.4, §3.8; REQ-RUN-400 to
 * -404, -406, -415, REQ-RUN-114, -307, -318, -336, REQ-POS-603, -800, -817, REQ-ARCH-918): the one
 * ordered procedure that rebuilds a run from the ledger alone and hands it back to its participant.
 * - **Read and admit** (no fence, nothing appended): the run's committed events, from a valid snapshot
 *   or position 1, with the chain verified; then the typed `ResumeRefusal` values in order.
 * - **Acquire** through `Ledger.acquire` (T25): the takeover's `ledger.run.resumed` records the
 *   snapshot, the code check and its result, and the resume count, and a recorded unpark comes first
 *   in the same group. Events committed between the read and the takeover are folded then.
 * - **Fence, guard, effects** through the gate's `recover` (T39, T40): the compute fence, then the
 *   crash-loop guard as recover's guard (its count read back from durable records, never memory),
 *   then each effect by its recorded plan.
 * - **Model, approvals, context, children, handoff**: a cut-off call closed by `model`'s injected
 *   builder; expired approvals take the typed default deny; the participant's folds; no child at C0;
 *   the state, the writer and the replay journal handed back. Nothing is visible before the takeover commits.
 */
import {
  type AmbientDeps,
  type CallOptions,
  type Digest,
  type EventEnvelope,
  type ProducerRef,
  type Refusal,
  type Result,
  type RunParkedBody,
  type RunRef,
  type RunUnparkedBody,
  ambient,
  canonicalize,
  digest,
  err,
  ok,
  refusal,
  requireSeams,
  validateConfig,
} from "@heniochos/contracts";
import type { DecisionContext } from "@heniochos/contracts/authority";
import type { FenceTarget } from "@heniochos/contracts/compute";
import {
  type CodeIdentity,
  type EffectClass,
  type EffectGate,
  type EffectOutcome,
  type EffectView,
  type EventDraft,
  type Ledger,
  type LedgerReader,
  type Projection,
  type ReconstructedCallBuilder,
  type RecoveryActions,
  type RecoveryReport,
  type RESUME_STEPS,
  type ResumeFacts,
  type ResumeRefusal,
  type RunLease,
  type RunWriter,
  projectEvent,
} from "@heniochos/contracts/run";
import { classRank } from "./classes.js";
import { SETTLED_KIND } from "./drafts.js";
import { type EffectTable, TERMINAL_KINDS, foldEvent, stateOf, viewOf } from "./fold.js";

const PART = "effects";
export type ResumeStep = (typeof RESUME_STEPS)[number];
/** A position on the run's own stream. */
export interface Position {
  readonly seq: number;
  readonly hash: Digest;
}
/** The facts that end a crash loop (R4 §3.3 step 4): a closed step, a closed turn, a new input, or an effect settled with a definite outcome. */
export const PROGRESS_KINDS = [
  "ledger.step.closed",
  "ledger.turn.closed",
  "ledger.input.received",
] as const;
/** The committed schemas the resumer names on the drafts it writes itself; a test holds each equal to its file. */
export const RESUME_SCHEMAS = Object.freeze({
  "ledger.run.parked": {
    id: "heniochos/ledger/run-parked@1",
    digest: "sha256:6ba1b0ffcf97724d647a6babb33feb00b04d87d6f58b1d02408bca766bca5dc5",
  },
  terminal: {
    id: "heniochos/terminal-outcome@1",
    digest: "sha256:8fc73e879affd1d32c43c5c8a9689f74f36a5a134d66492db545da6d8087f9b4",
  },
} as const);
/** Every code a resume, an unpark or a cancel fails with besides the six `ResumeRefusal` values (those append nothing either). */
export const RESUMER_ERRORS = [
  "run_unknown",
  "chain_broken",
  "ledger_unavailable",
  "append_refused",
  "reconstruction_invalid",
  "not_parked",
  "recovery_refused",
] as const;

export interface ResumerConfig {
  /** Resumes without a progress fact before the run is parked (R4 §3.3 step 4; default 5, pi-durable's limit). */
  readonly maxResumesWithoutProgress?: number;
  /** The lease each takeover asks for (default: the ledger's). */
  readonly leaseMs?: number;
}
/** A stored event's admission at this reader's versions (`ledger`'s `decodeEvent` over its registry), and the stamps it supports. */
export interface ReaderVersions {
  readonly supported: readonly string[];
  decode(e: EventEnvelope): Result<unknown, Refusal>;
}
export type ChainVerdict =
  { readonly kind: "verified" } | { readonly kind: "broken"; readonly firstBad: number };
export interface ResumerDeps extends AmbientDeps {
  readonly ledger: Pick<Ledger, "reader" | "acquire">;
  /** The producers a resumed run appends under: its parts' own, `ledger`'s for the park and terminal records, and `model`'s for a reconstructed call. */
  readonly producers: readonly ProducerRef[];
  /** The composer's gate over a taken-over run (its decision point, fence, revalidate seam, reservation hold and cancellation). */
  readonly effects: (seams: {
    readonly writer: RunWriter;
    readonly reader: LedgerReader;
    readonly lease: RunLease;
  }) => EffectGate;
  /** The ledger's chain check of the run stream, from its genesis or from an anchor (T24). */
  readonly verify: (
    run: RunRef,
    options?: CallOptions & { readonly anchor?: Position },
  ) => Promise<ChainVerdict>;
  readonly versions: ReaderVersions;
  /** `model`'s `failedDraft` (SD-079): the only writer of a reconstructed `model.call.failed`. */
  readonly callFailed: ReconstructedCallBuilder;
}
/** A participant fold a snapshot can stand in for: its format and implementation digest (R4 SN3, SN7). */
export interface ReplayFold<S = unknown> extends Projection<S> {
  readonly format: string;
  readonly implDigest: Digest;
}
/** A snapshot offered to a resume (R4 SN3): used only when all four SN4 checks pass. C0 writes none; full replay is its resume. */
export interface ResumeSnapshot {
  readonly seq: number;
  readonly anchorHash: Digest;
  readonly format: string;
  readonly foldImpl: Digest;
  readonly stateDigest: Digest;
  readonly state: unknown;
}
export interface ResumeOptions extends CallOptions {
  /** The code resuming: its plan digest and strategy binding, a hand-rolled loop's identity, or a participant's package version. */
  readonly code: CodeIdentity;
  readonly placements: FenceTarget["placements"];
  readonly context: DecisionContext;
  readonly actions: RecoveryActions;
  /** `'close'` takes the fence and ends the run `refused/<code>` on a version or code refusal (default `'leave'`). */
  readonly onRefusal?: "leave" | "close";
  readonly fold?: Projection | ReplayFold;
  readonly snapshot?: ResumeSnapshot;
  /** The participant's other folds (P-transcript, the handle table; T52), refolded at the context step. */
  readonly projections?: { readonly transcript?: Projection; readonly handles?: Projection };
  /** Called as each step starts, before anything it does. */
  readonly trace?: (step: ResumeStep) => void | Promise<void>;
}
/** A call cut off by the crash and how it was closed. */
export interface ReconstructedCall {
  readonly call: number;
  readonly attempt: number;
  readonly effectCeiling?: EffectClass;
  readonly providerEffects?: "may_have_run";
  /** Who may send it again: only the retry policy, at a ceiling of at most `observe`; never above it. */
  readonly resend: "retry_policy" | "never";
}
export interface ResumeReport {
  readonly run: RunRef;
  readonly fence: number;
  readonly steps: readonly ResumeStep[];
  readonly foldedEvents: number;
  readonly facts: ResumeFacts;
  readonly unparked?: Position;
  readonly effects: RecoveryReport;
  readonly modelCalls: readonly ReconstructedCall[];
  /** What reaches the strategy as typed observations (REQ-RUN-403). */
  readonly observations: readonly {
    readonly kind: "may_have_run";
    readonly call: number;
    readonly attempt: number;
  }[];
  readonly approvals: {
    readonly pending: number;
    readonly expired: number;
    readonly revalidated: number;
    readonly invalidated: number;
  };
  /** Each interrupted attempt's recorded deadline instant and whether it has passed at resume (REQ-RUN-336). */
  readonly attempts: readonly {
    readonly effect: number;
    readonly attempt: number;
    readonly deadline?: string;
    readonly passed: boolean;
  }[];
  readonly children: readonly never[];
}
/** One recorded effect, as the replay journal serves it (REQ-POS-800): its run-local ordinal, tool name, class, state, attempts and outcome. */
export interface JournalEntry {
  readonly ordinal: number;
  readonly name: string;
  readonly kind: EffectClass;
  readonly view: EffectView;
}
export type JournalAnswer =
  | { readonly served: { readonly ordinal: number; readonly outcome: EffectOutcome } }
  | { readonly live: { readonly ordinal: number } }
  | {
      readonly nondeterminism: {
        readonly ordinal: number;
        readonly recorded: { readonly name: string; readonly kind: string };
        readonly produced: { readonly name: string; readonly kind: string };
      };
    };
/** The replay check over the recorded intents (REQ-RUN-114): the code's next intent against the one recorded at the next ordinal. */
export interface ReplayJournal {
  readonly entries: readonly JournalEntry[];
  next(
    produced: { readonly name: string; readonly kind: string },
    options?: CallOptions,
  ): Promise<JournalAnswer>;
}
export type ResumeOutcome =
  | {
      readonly resumed: ResumeReport;
      readonly writer: RunWriter;
      readonly lease: RunLease;
      readonly gate: EffectGate;
      readonly state: unknown;
      readonly views: { readonly transcript?: unknown; readonly handles?: unknown };
      readonly journal: ReplayJournal;
    }
  | { readonly parked: { readonly at: Position; readonly resumesWithoutProgress: number } }
  | {
      readonly closed: { readonly refusal: ResumeRefusal; readonly effects: readonly EffectView[] };
    }
  | { readonly refused: ResumeRefusal };
export interface UnparkRequest {
  readonly by: RunUnparkedBody["by"];
  readonly operation: string;
}
export interface Resumer {
  resume(run: RunRef, options: ResumeOptions): Promise<Result<ResumeOutcome, Refusal>>;
  /** A recorded unpark (a principal's or operator's), then the resume it allows; a repeat of the same operation appends nothing. */
  unpark(
    run: RunRef,
    request: UnparkRequest,
    options: ResumeOptions,
  ): Promise<
    Result<ResumeOutcome | { readonly unparked: Position; readonly repeated: true }, Refusal>
  >;
  /** A cancel: the takeover, then the closing group ending in `terminal`, with no recovery and no effect retried. */
  cancel(
    run: RunRef,
    terminal: readonly EventDraft[],
    options: Pick<ResumeOptions, "code" | "signal">,
  ): Promise<
    Result<
      { readonly cancelled: readonly EffectView[] } | { readonly refused: ResumeRefusal },
      Refusal
    >
  >;
  /** The candidates an automatic resumer may take: nonterminal, and parked only when asked for. */
  suspended(
    candidates: Iterable<RunRef> | AsyncIterable<RunRef>,
    q?: { readonly parked?: boolean },
    options?: CallOptions,
  ): AsyncIterable<{
    readonly run: RunRef;
    readonly parked: boolean;
    readonly resumesWithoutProgress: number;
  }>;
}

/** What one read of the run states (R4 §3.3 steps 0–1). */
interface Facts {
  readonly events: EventEnvelope[];
  head?: Position | undefined;
  terminal?: Position | undefined;
  unsupported?: string | undefined;
  /** The identity recorded at start (the plan digest and strategy binding) and on the first resume (a loop's or participant's). */
  readonly recorded: {
    planDigest?: Digest | undefined;
    strategy?: CodeIdentity["strategy"] | undefined;
    codeIdentity?: Digest | undefined;
    participant?: CodeIdentity["participant"] | undefined;
  };
  resumes: number;
  lastProgress?: Position | undefined;
  parked?: Position | undefined;
  readonly unparks: Map<string, Position>;
  readonly calls: Map<
    string,
    { call: number; attempt: number; step?: number; ceiling?: EffectClass; terminal: boolean }
  >;
  readonly table: EffectTable;
}
const pos = (e: EventEnvelope): Position => ({ seq: e.seq, hash: e.hash as Digest });
const canon = (v: unknown): string | undefined => {
  if (v === undefined) {
    return undefined;
  }
  const c = canonicalize(JSON.parse(JSON.stringify(v)) as never);
  return c.ok ? c.value : JSON.stringify(v);
};
const same = (a: unknown, b: unknown) => canon(a) === canon(b);
function foldFact(f: Facts, e: EventEnvelope, versions?: ReaderVersions): void {
  f.events.push(e);
  f.head = pos(e);
  if (versions && f.unsupported === undefined && !versions.decode(e).ok) {
    f.unsupported =
      e.kind === "ledger.run.created"
        ? String((e.payload as { specVersion?: unknown })?.specVersion)
        : String(e.schema?.id);
  }
  const p = e.payload as Record<string, unknown> | null;
  if (TERMINAL_KINDS.includes(e.kind)) {
    f.terminal = pos(e);
  } else if (e.kind === "compose.plan.bound") {
    f.recorded.planDigest ??= (p?.binding as { planDigest?: Digest } | undefined)?.planDigest;
  } else if (e.kind === "kernel.strategy.bound") {
    const s = ((p?.strategy as object | undefined) ?? p) as {
      id?: string;
      version?: string;
      knobsHash?: Digest;
    };
    f.recorded.strategy ??= {
      id: s.id,
      version: s.version,
      knobsHash: s.knobsHash,
    } as CodeIdentity["strategy"];
  } else if (e.kind === "ledger.run.resumed") {
    f.resumes += 1;
    const code = (p?.resume as ResumeFacts | undefined)?.code;
    if (code && code.result !== "mismatch") {
      f.recorded.codeIdentity ??= code.identity.codeIdentity;
      f.recorded.participant ??= code.identity.participant;
    }
  } else if (e.kind === "ledger.run.unparked") {
    f.unparks.set(String(p?.operation), pos(e));
    [f.resumes, f.parked] = [0, undefined];
  } else if (e.kind === "ledger.run.parked") {
    f.parked = pos(e);
  } else if (
    e.kind === "model.call.requested" ||
    e.kind === "model.call.completed" ||
    e.kind === "model.call.failed"
  ) {
    const key = `${String(p?.call)}:${String(p?.attempt)}`;
    if (e.kind === "model.call.requested") {
      f.calls.set(key, {
        call: p?.call as number,
        attempt: p?.attempt as number,
        ...(e.scope.step ? { step: e.scope.step } : {}),
        ...(p?.effectCeiling ? { ceiling: p.effectCeiling as EffectClass } : {}),
        terminal: false,
      });
    } else if (f.calls.has(key)) {
      (f.calls.get(key) as { terminal: boolean }).terminal = true;
    }
  }
  foldEvent(f.table, e);
  // A progress fact ends the crash loop (R4 §3.3 step 4): the count restarts and a park no longer holds.
  if (
    (PROGRESS_KINDS as readonly string[]).includes(e.kind) ||
    (e.kind === SETTLED_KIND && (p?.outcome as EffectOutcome | undefined)?.kind !== "unknown")
  ) {
    [f.resumes, f.lastProgress, f.parked] = [0, pos(e), undefined];
  }
}
const facts = (): Facts => ({
  events: [],
  recorded: {},
  resumes: 0,
  unparks: new Map(),
  calls: new Map(),
  table: new Map(),
});
/** The recorded identity's stated members only. */
const identity = (r: Facts["recorded"]): CodeIdentity =>
  Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined)) as CodeIdentity;

/** REQ-RUN-404, pinned: the plan digest and strategy binding equal the recorded ones; a hand-rolled loop's or participant's identity equals the one its first resume recorded. */
export function checkCode(
  recorded: CodeIdentity,
  running: CodeIdentity,
): ResumeFacts["code"]["result"] {
  if (
    !same(recorded.planDigest, running.planDigest) ||
    !same(recorded.strategy, running.strategy)
  ) {
    return "mismatch";
  }
  let pinned = false;
  for (const k of ["codeIdentity", "participant"] as const) {
    if (recorded[k] === undefined) {
      pinned ||= running[k] !== undefined;
    } else if (!same(recorded[k], running[k])) {
      return "mismatch";
    }
  }
  return pinned ? "recorded" : "equal";
}

/**
 * A heartbeat's timer (REQ-RUN-336): a beat resets only the tool's own inactivity timeout, in memory,
 * and is never recorded; the attempt's deadline is the instant its marker recorded and no beat moves it.
 */
export function inactivity(timeoutMs: number, deadline: string, deps: AmbientDeps = {}) {
  const { clock } = ambient(deps);
  let last = clock.now();
  return Object.freeze({
    beat: () => void (last = clock.now()),
    expired: (): "inactive" | "deadline" | undefined =>
      clock.now() >= Date.parse(deadline)
        ? "deadline"
        : clock.now() - last >= timeoutMs
          ? "inactive"
          : undefined,
  });
}

const CONFIG_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    maxResumesWithoutProgress: { type: "integer", minimum: 1, maximum: 1000 },
    leaseMs: { type: "integer", minimum: 3, maximum: 86_400_000 },
  },
} as const;
const no = (
  code: (typeof RESUMER_ERRORS)[number],
  why: string,
  path: readonly (string | number)[] = [],
): Result<never, Refusal> => err(refusal(code, why, path));
const terminalDraft = (kind: "refused" | "failed", payload: Record<string, unknown>): EventDraft =>
  ({
    kind: `ledger.run.${kind}`,
    schema: RESUME_SCHEMAS.terminal,
    payload: { kind, ...payload },
  }) as unknown as EventDraft;
const appendCause = (e: unknown) => {
  const x = (e as { error?: { reason?: string; code?: string }; code?: string } | null) ?? {};
  return x.error?.reason ?? x.error?.code ?? x.code ?? "append_failed";
};

/** The resumer over a ledger, the composer's gate factory and the injected seams; refused `seam_missing` without any. */
export function createResumer(config: ResumerConfig, deps: ResumerDeps): Resumer {
  requireSeams(PART, deps, ["ledger", "producers", "effects", "verify", "versions", "callFailed"]);
  const c = validateConfig<ResumerConfig>(PART, CONFIG_SCHEMA, config);
  const max = c.maxResumesWithoutProgress ?? 5;
  const { clock } = ambient(deps);
  const reader = deps.ledger.reader;

  async function read(
    run: RunRef,
    options?: CallOptions & { readonly after?: number },
    into: Facts = facts(),
  ): Promise<Facts> {
    for await (const e of reader.events(run, {
      ...(options?.signal ? { signal: options.signal } : {}),
      ...(options?.after ? { after: options.after as never } : {}),
    })) {
      foldFact(into, e, deps.versions);
    }
    return into;
  }
  /** A snapshot is used only if all four checks pass (R4 SN4): format, fold implementation, anchor hash (one point read) and state digest. */
  async function usable(
    run: RunRef,
    s: ResumeSnapshot | undefined,
    fold: Projection | ReplayFold | undefined,
    options?: CallOptions,
  ): Promise<boolean> {
    const replay = fold as Partial<ReplayFold> | undefined;
    if (
      !s ||
      !replay?.format ||
      replay.declaration?.rows !== "per-run" ||
      s.format !== replay.format ||
      s.foldImpl !== replay.implDigest
    ) {
      return false;
    }
    const anchor =
      Number.isSafeInteger(s.seq) && s.seq >= 1
        ? await reader.get({ run, seq: s.seq, hash: s.anchorHash } as never, options)
        : undefined;
    const state = digest(s.state as never);
    return anchor?.hash === s.anchorHash && state.ok && state.value === s.stateDigest;
  }
  const refusalOf = async (
    run: RunRef,
    r: { code: string; holder?: unknown; expiresAt?: unknown; terminal?: number },
  ): Promise<ResumeRefusal | undefined> => {
    if (r.code === "held") {
      return { code: "held", holder: r.holder, expiresAt: r.expiresAt } as ResumeRefusal;
    }
    if (r.code !== "closed") {
      return undefined;
    }
    for await (const e of reader.events(run, {
      after: ((r.terminal ?? 1) - 1) as never,
      until: r.terminal as never,
    })) {
      return { code: "closed", terminal: pos(e) } as ResumeRefusal;
    }
    return undefined;
  };

  /** Steps 0–1: read and admit. Returns the facts, the snapshot used, and the first refusal in R4's order. */
  async function admit(
    run: RunRef,
    o: ResumeOptions & { readonly unpark?: UnparkRequest },
    trace: (s: ResumeStep) => Promise<void>,
  ) {
    await trace("read");
    const f = await read(run, o);
    if (!f.head) {
      return {
        error: no("run_unknown", "the store holds no committed event of the run", ["run"]),
      } as const;
    }
    const snapshot = (await usable(run, o.snapshot, o.fold, o))
      ? (o.snapshot as ResumeSnapshot)
      : undefined;
    const first = f.events[0]?.seq ?? 1;
    const available = first === 1 || (snapshot !== undefined && snapshot.seq >= first - 1);
    if (available) {
      const chain = await deps.verify(run, {
        ...(o.signal ? { signal: o.signal } : {}),
        ...(snapshot ? { anchor: { seq: snapshot.seq, hash: snapshot.anchorHash } } : {}),
      });
      if (chain.kind !== "verified") {
        return {
          error: no("chain_broken", `the run's chain breaks first at position ${chain.firstBad}`, [
            "chain",
            chain.firstBad,
          ]),
        } as const;
      }
    }
    await trace("admit");
    const result = checkCode(identity(f.recorded), o.code);
    let refused: ResumeRefusal | undefined;
    if (f.terminal) {
      refused = { code: "closed", terminal: f.terminal } as ResumeRefusal;
    } else if (f.parked && !o.unpark) {
      refused = {
        code: "parked",
        at: f.parked,
        resumesWithoutProgress: f.resumes,
      } as ResumeRefusal;
    }
    // An unreadable prefix comes before the version and code checks: the identity recorded at start is in it.
    else if (!available) {
      refused = { code: "history_unavailable", earliestAvailable: first } as ResumeRefusal;
    } else if (f.unsupported !== undefined) {
      refused = {
        code: "schema_version_unsupported",
        recorded: f.unsupported,
        supported: [...deps.versions.supported],
      } as ResumeRefusal;
    } else if (result === "mismatch") {
      refused = {
        code: "resume_code_mismatch",
        recorded: identity(f.recorded),
        running: o.code,
      } as ResumeRefusal;
    }
    const resume = {
      ...(snapshot ? { snapshot: { seq: snapshot.seq, digest: snapshot.stateDigest } } : {}),
      code: { check: "pinned", result, identity: o.code },
      resumesWithoutProgress: o.unpark ? 1 : f.resumes + 1,
    } as ResumeFacts;
    return { f, snapshot, refused, resume } as const;
  }
  /** Step 2: the takeover; a refusal of it writes nothing. */
  async function acquire(run: RunRef, resume: ResumeFacts, unpark: UnparkRequest | undefined) {
    const leased = await deps.ledger.acquire(run, deps.producers, {
      ...(c.leaseMs ? { leaseMs: c.leaseMs } : {}),
      resume,
      ...(unpark
        ? { unpark: { by: unpark.by, operation: unpark.operation } as RunUnparkedBody }
        : {}),
    });
    if (leased.ok) {
      return { leased: leased.value } as const;
    }
    const refused = await refusalOf(run, leased.error as never);
    return refused
      ? ({ refused } as const)
      : ({
          error:
            leased.error.code === "not_found"
              ? no("run_unknown", "no such run in this store", ["run"])
              : no("ledger_unavailable", "the takeover could not be committed", [
                  "acquire",
                  leased.error.code,
                ]),
        } as const);
  }
  const gateOf = (l: { readonly writer: RunWriter; readonly lease: RunLease }) =>
    deps.effects({ writer: l.writer, reader, lease: l.lease });

  async function resume(
    run: RunRef,
    o: ResumeOptions & { readonly unpark?: UnparkRequest },
  ): Promise<Result<ResumeOutcome, Refusal>> {
    const steps: ResumeStep[] = [];
    const trace = async (s: ResumeStep) => (steps.push(s), await o.trace?.(s));
    const a = await admit(run, o, trace);
    if ("error" in a) {
      return a.error as Result<never, Refusal>;
    }
    const { f, snapshot, refused } = a;
    const closes =
      o.onRefusal === "close" &&
      (refused?.code === "resume_code_mismatch" || refused?.code === "schema_version_unsupported");
    if (refused && !closes) {
      return ok({ refused });
    }
    await trace("acquire");
    const taken = await acquire(run, a.resume, o.unpark);
    if ("error" in taken) {
      return taken.error as Result<never, Refusal>;
    }
    if ("refused" in taken) {
      return ok({ refused: taken.refused });
    }
    const { writer, lease, resumed } = taken.leased;
    const gate = gateOf(taken.leased);
    if (refused) {
      // onRefusal 'close' (REQ-RUN-401): the run ends with the refusal as its terminal outcome, after the closing group.
      const closed = await gate.close(
        [terminalDraft("refused", { by: "kernel", reason: refused.code, cause: "infrastructure" })],
        o,
      );
      return closed.ok
        ? ok({ closed: { refusal: refused, effects: closed.value } })
        : no("append_refused", `the closing group wrote nothing: ${closed.error.code}`, [
            "close",
            closed.error.code,
          ]);
    }
    // What the previous holder committed between the read and the takeover is folded now (R4 §3.3 step 2).
    await read(run, { ...o, after: (f.head as Position).seq }, f);
    const unparked = o.unpark ? f.unparks.get(o.unpark.operation) : undefined;
    // Steps 3–5: the gate's recover fences, runs the crash-loop guard, then acts on each effect by its plan.
    await trace("fence");
    let parked: { at: Position; resumesWithoutProgress: number } | undefined;
    let parkError: Result<never, Refusal> | undefined;
    const guard = async (options?: CallOptions) => {
      await trace("guard");
      const now = await read(run, options);
      if (now.resumes < max) {
        return true;
      }
      const body: RunParkedBody = {
        resumesWithoutProgress: now.resumes,
        maxResumesWithoutProgress: max,
        ...(now.lastProgress ? { lastProgress: now.lastProgress } : {}),
      } as RunParkedBody;
      try {
        await writer.append(
          [
            {
              kind: "ledger.run.parked",
              schema: RESUME_SCHEMAS["ledger.run.parked"],
              payload: body,
            } as unknown as EventDraft,
          ],
          options,
        );
      } catch (e) {
        parkError = no("append_refused", "the park wrote nothing", ["parked", appendCause(e)]);
        return false;
      }
      const h = writer.head as unknown as Position;
      parked = { at: { seq: h.seq, hash: h.hash }, resumesWithoutProgress: now.resumes };
      await lease.release(options);
      return false;
    };
    const recovered = await gate.recover(
      {
        takeover: resumed,
        placements: o.placements,
        context: o.context,
        actions: o.actions,
        guard,
      },
      o,
    );
    if (parkError) {
      return parkError;
    }
    if (parked) {
      return ok({ parked });
    }
    if (!recovered.ok) {
      return no("recovery_refused", `recovery refused: ${recovered.error.code}`, [
        "recover",
        recovered.error.code,
      ]);
    }
    await trace("effects");
    // Step 6 (REQ-RUN-403, -318, REQ-ARCH-918): each cut-off call is closed by model's builder before any new request.
    await trace("model");
    const modelCalls: ReconstructedCall[] = [];
    for (const call of [...f.calls.values()].filter((x) => !x.terminal)) {
      const above = call.ceiling !== undefined && classRank(call.ceiling) > classRank("observe");
      const built = deps.callFailed({
        call: call.call,
        attempt: call.attempt,
        error: { class: "aborted", retryable: false },
        reconstructed: "driver_stop",
        ...(above ? { providerEffects: "may_have_run" } : {}),
        ...(call.step ? { step: call.step } : {}),
      });
      if (!built.ok) {
        return built;
      }
      if (built.value.artifacts.length > 0 || built.value.draft.kind !== "model.call.failed") {
        return no(
          "reconstruction_invalid",
          "a reconstructed call is one model.call.failed with no partial accounting",
          ["model"],
        );
      }
      try {
        await writer.append([built.value.draft], o);
      } catch (e) {
        return no("append_refused", "the reconstructed call wrote nothing", [
          "model",
          appendCause(e),
        ]);
      }
      modelCalls.push({
        call: call.call,
        attempt: call.attempt,
        ...(call.ceiling ? { effectCeiling: call.ceiling } : {}),
        ...(above ? { providerEffects: "may_have_run" as const } : {}),
        resend: above ? "never" : "retry_policy",
      });
    }
    // Step 7 (REQ-RUN-307, -336, REQ-POS-603): permits were re-checked by recover's dispatch action; an approval past its recorded deadline takes the typed default deny.
    await trace("approvals");
    const rows = recovered.value.effects;
    const after = await read(run, o);
    let [pending, expired] = [0, 0];
    for (const r of [...after.table.values()].filter(
      (x) => x.intent && stateOf(x, false) === "pending_approval",
    )) {
      if (r.approvalDeadline !== undefined && Date.parse(r.approvalDeadline) <= clock.now()) {
        const denied = await gate.settle(
          r.effect,
          {
            kind: "abandoned",
            tool: r.intent?.tool.id,
            reason: "approval_expired",
          } as EffectOutcome,
          o,
        );
        if (!denied.ok) {
          return no("append_refused", `the default deny wrote nothing: ${denied.error.code}`, [
            "approvals",
            denied.error.code,
          ]);
        }
        expired += 1;
      } else {
        pending += 1;
      }
    }
    const permits = rows.filter((r) => r.found === "permitted");
    const attempts = recovered.value.interrupted.map((i) => {
      const deadline = f.table
        .get(i.effect)
        ?.markers.find((m) => m.attempt === i.attempt)?.deadline;
      return {
        effect: i.effect,
        attempt: i.attempt,
        ...(deadline ? { deadline } : {}),
        passed: deadline !== undefined && Date.parse(deadline) <= clock.now(),
      };
    });
    // Steps 8–10: the participant's folds from the same committed events, no child at C0, then the handoff.
    await trace("context");
    const final = await read(run, o);
    const fold = (p: Projection | undefined, from?: ResumeSnapshot) => {
      if (!p) {
        return undefined;
      }
      const rows = new Map<string, unknown>(from ? [["", from.state]] : []);
      for (const e of final.events) {
        if (from && e.seq <= from.seq) {
          continue;
        }
        const out = projectEvent(p, e, (key) => rows.get(key));
        if (out) {
          rows.set(out.key, out.row);
        }
      }
      return p.declaration.rows === "per-run" ? rows.get("") : Object.fromEntries(rows);
    };
    const views = {
      ...(o.projections?.transcript ? { transcript: fold(o.projections.transcript) } : {}),
      ...(o.projections?.handles ? { handles: fold(o.projections.handles) } : {}),
    };
    await trace("children");
    await trace("handoff");
    const report: ResumeReport = {
      run,
      fence: resumed.fence,
      steps,
      foldedEvents: final.events.length,
      facts: a.resume,
      ...(unparked ? { unparked } : {}),
      effects: recovered.value,
      modelCalls,
      observations: modelCalls
        .filter((m) => m.resend === "never")
        .map((m) => ({ kind: "may_have_run" as const, call: m.call, attempt: m.attempt })),
      approvals: {
        pending,
        expired,
        revalidated: permits.filter((r) => r.state !== "permitted" && r.state !== "abandoned")
          .length,
        invalidated: permits.filter((r) => r.state === "abandoned").length,
      },
      attempts,
      children: [],
    };
    return ok({
      resumed: report,
      writer,
      lease,
      gate,
      state: fold(o.fold, snapshot),
      views,
      journal: journalOf(final.table, run, gate),
    });
  }

  /** The replay check (REQ-RUN-114, REQ-POS-800, REQ-RUN-200): by run-local ordinal, kind (class) and name; a mismatch ends the run `failed/nondeterminism` and re-executes nothing. */
  function journalOf(table: EffectTable, run: RunRef, gate: EffectGate): ReplayJournal {
    // The participant's own intents: a helper effect (recovery's probe or compensation, or a nested code-mode effect its cell's journal serves) has a parent.
    const entries: JournalEntry[] = [...table.values()]
      .filter((r) => r.intent && r.intent.parent === undefined)
      .sort((x, y) => x.effect - y.effect)
      .map((r) => ({
        ordinal: r.effect,
        name: r.intent?.tool.id as string,
        kind: r.intent?.delivery.class as EffectClass,
        view: viewOf(run, r, false),
      }));
    // A new effect takes the next ordinal after every recorded one, helpers included (REQ-RUN-200).
    const last = Math.max(0, ...table.keys());
    let at = 0;
    let stopped: JournalAnswer | undefined;
    return {
      entries,
      async next(produced, options) {
        if (stopped) {
          return stopped;
        }
        const recorded = entries[at];
        at += 1;
        if (!recorded) {
          return { live: { ordinal: last + at - entries.length } };
        }
        if (recorded.name !== produced?.name || recorded.kind !== produced?.kind) {
          stopped = {
            nondeterminism: {
              ordinal: recorded.ordinal,
              recorded: { name: recorded.name, kind: recorded.kind },
              produced: { name: String(produced?.name), kind: String(produced?.kind) },
            },
          };
          await gate.close(
            [terminalDraft("failed", { reason: "nondeterminism", cause: "subject" })],
            options,
          );
          return stopped;
        }
        const o = recorded.view.outcome;
        return recorded.view.state === "settled" ||
          recorded.view.state === "settled_denied" ||
          recorded.view.state === "abandoned" ||
          recorded.view.state === "resolved"
          ? { served: { ordinal: recorded.ordinal, outcome: o } }
          : { live: { ordinal: recorded.ordinal } };
      },
    };
  }

  return {
    resume: (run, options) => resume(run, options),
    async unpark(run, request, options) {
      const f = await read(run, options);
      if (!f.head) {
        return no("run_unknown", "the store holds no committed event of the run", ["run"]);
      }
      if (f.terminal) {
        return ok({ refused: { code: "closed", terminal: f.terminal } as ResumeRefusal });
      }
      // A repeat of a recorded unpark operation returns what it recorded and appends nothing, even if the run was parked again since.
      const before = f.unparks.get(request?.operation);
      if (before) {
        return ok({ unparked: before, repeated: true as const });
      }
      if (!f.parked) {
        return no("not_parked", "only a parked run is unparked", ["run"]);
      }
      return resume(run, { ...options, unpark: request });
    },
    async cancel(run, terminal, options) {
      const f = await read(run, options);
      if (!f.head) {
        return no("run_unknown", "the store holds no committed event of the run", ["run"]);
      }
      if (f.terminal) {
        return ok({ refused: { code: "closed", terminal: f.terminal } as ResumeRefusal });
      }
      const taken = await acquire(
        run,
        {
          code: {
            check: "pinned",
            result: checkCode(identity(f.recorded), options.code),
            identity: options.code,
          },
          resumesWithoutProgress: f.resumes + 1,
        } as ResumeFacts,
        undefined,
      );
      if ("error" in taken) {
        return taken.error as Result<never, Refusal>;
      }
      if ("refused" in taken) {
        return ok({ refused: taken.refused });
      }
      const closed = await gateOf(taken.leased).close(terminal, options);
      return closed.ok
        ? ok({ cancelled: closed.value })
        : no("append_refused", `the closing group wrote nothing: ${closed.error.code}`, [
            "close",
            closed.error.code,
          ]);
    },
    async *suspended(candidates, q = {}, options) {
      for await (const run of candidates) {
        const f = await read(run, options);
        if (!f.head || f.terminal || (f.parked !== undefined) !== (q.parked === true)) {
          continue;
        }
        yield { run, parked: f.parked !== undefined, resumesWithoutProgress: f.resumes };
      }
    },
  };
}
