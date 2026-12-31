/**
 * The `EffectGate` (SD-068, SD-196; ADR-153, ADR-154; spec §5.2, §2.5 invariants 1–2, §2.8; R3 §3.3–
 * §3.7, §5.4, §5.7): the one path from a tool call that passed intake to a durable effect, over the
 * injected `RunWriter`, `LedgerReader`, `RunLease` and `DecisionPoint` seams only.
 * - `begin` (CG-1): a run-local ordinal, the one decision point, and the intent committed with the
 *   decision's drafts; a deny settles in that group; an immediate permit of a re-executable class
 *   may fold its first marker into it.
 * - `dispatch` (CG-2): the re-check of an approved call (REQ-POS-806), the run's cancellation, the
 *   last-third lease rule for at-most-once classes and the durable attempt cap, then the marker (with
 *   stage C's drafts through the SD-196 hook) before the permit is handed out.
 * - `settle` and `resolve` (CG-4, CG-5): once each, also refused by the store's unique slots.
 * - `run`: the four together; a `pure` call that completes before any other effect is intended
 *   commits intent, decision, marker and settle as one group (CG-6).
 * - A lost lease stops the gate (REQ-RUN-332): permits are aborted, cooperatively then hard, and every
 *   later call is refused with the typed stop. An effect begun by an earlier writer is never
 *   dispatched by `dispatch`, only by `recover`.
 * - `recover` (SD-072; ADR-159; R3 §6.2): the one in-doubt procedure after a takeover. It confirms the
 *   takeover's lease, stops the previous holder's compute through `ComputeFence` and checks that the
 *   stop evidence is recorded, refolds, acts on each effect by ordinal per the action table, and
 *   reports. Every write goes through the writer under the lease, and an at-most-once effect's
 *   recovery records name the stop evidence as their causes. A request's `guard` (T41's crash-loop
 *   guard) runs after the fence and may stop it there.
 * - The recovery guards (T40; ADR-160; R3 §4.3, §5.7, §6.1–§6.2): every new attempt presents the
 *   recorded arguments and uses the first marker's precondition (REQ-RUN-308), a first attempt reading
 *   its own (`firstPrecondition`; REQ-RUN-307; ADR-342); an `idempotent` effect
 *   whose cooperative stop went unacknowledged is re-executed by `run` (REQ-RUN-317); the durable cap
 *   settles typed (REQ-RUN-341); a never-dispatched effect settles `abandoned` with its reason, and
 *   `wave` re-reads cancellation before each wave of markers (REQ-RUN-309, -335); `close` writes the
 *   closing group (REQ-RUN-342); and a terminal subject takes no new fact on its run stream, its
 *   reconciliations going to its recovery stream (REQ-ARCH-802).
 */
import {
  type AmbientDeps,
  type CallOptions,
  type Refusal,
  RefusedError,
  type Result,
  ambient,
  callSignal,
  check,
  err,
  ok,
  refusal,
  requireSeams,
  validateConfig,
} from "@heniochos/contracts";
import type { RecordRef, RunResumedBody } from "@heniochos/contracts";
import type {
  Authorization,
  Decision,
  DecisionContext,
  DecisionPoint,
  ProposedEffect,
  Revalidator,
  RevalidationRequest,
} from "@heniochos/contracts/authority";
import type { ComputeFence, FenceTarget } from "@heniochos/contracts/compute";
import type { HandleBinding } from "@heniochos/contracts/harness";
import type {
  DecisionDrafts,
  DispatchPermit,
  EffectGate,
  EffectIntendedBody,
  EffectOutcome,
  EffectPreparation,
  EffectProposal,
  EffectResolution,
  EffectTicket,
  EffectView,
  EventDraft,
  EventSink,
  LedgerReader,
  ProbeVerdict,
  RecoveringEffect,
  RecoveryReport,
  RecoveryRequest,
  ReservationHold,
  RunLease,
  RunWriter,
} from "@heniochos/contracts/run";
import { admitAttempt } from "./attempts.js";
import { effectDelivery } from "./delivery.js";
import {
  intendedDraft,
  markerDraft,
  previewIntendedDraft,
  resolvedDraft,
  settledDraft,
  spilledSettleDraft,
} from "./drafts.js";
import {
  APPROVAL_REQUESTED_KIND,
  type EffectRecord,
  type EffectTable,
  FOLD_KINDS,
  TERMINAL_KINDS,
  foldEvent,
  stateOf,
  viewOf,
} from "./fold.js";
import { planPolicy } from "./plan.js";
import {
  type RecoveryAction,
  type StopState,
  atMostOnce,
  needsStop,
  recoveryAction,
  stopOf,
} from "./recovery.js";

const PART = "effects";
/** The decision record every decide group carries (S3; T55): the sole decision fact, linked to the effect by its ordinal. */
export const DECISION_KIND = "authority.decision.recorded";

/** Every reason a gate call refuses, besides T28's spec and key refusals, which pass through by their own codes. */
export const GATE_REFUSALS = [
  "superseded",
  "ledger_unavailable",
  "context_run_mismatch",
  "decision_unavailable",
  "decision_drafts_invalid",
  "append_refused",
  "effect_unknown",
  "effect_settled",
  "effect_in_doubt",
  "attempt_in_flight",
  "recovery_required",
  "recheck_required",
  "digest_mismatch",
  "input_invalid",
  "authorization_mismatch",
  "recheck_denied",
  "cancelled",
  "lease_low",
  "attempt_cap_reached",
  "precondition_required",
  "hook_failed",
  "hook_refused",
  "hook_draft_invalid",
  "outcome_invalid",
  "effect_not_dispatched",
  "effect_not_unknown",
  "executor_failed",
  "revalidator_missing",
  "takeover_mismatch",
  "subject_terminal",
  "terminal_invalid",
  "recovery_work_required",
  "effect_not_unresolved",
  "recovery_stream_missing",
  "not_pending_approval",
] as const;
type GateRefusal = (typeof GATE_REFUSALS)[number];

export interface EffectGateConfig {
  /** The run lease's length: an at-most-once marker needs a third of it left, or a renewal first (R3 §5.4; default 30 s). */
  readonly leaseMs?: number;
  /** How long after the cooperative stop the hard stop follows, on a lost lease (default 2 s). */
  readonly graceMs?: number;
  /** Whether an immediate permit of a re-executable class folds its first marker into CG-1 (default true). */
  readonly foldMarkers?: boolean;
  /** The attempt cap each intent's recovery plan records (default 3). */
  readonly maxAttempts?: number;
  /** The `unknown` policy per boundary each plan records (default `surface` everywhere, the C0 rule); `ask` is C1 and refused. */
  readonly onUnknown?: Partial<
    Record<"none" | "workspace" | "host" | "external", "surface" | "ask" | "fail">
  >;
  /** How long recovery's compute fence may try before its attempt ends unproven (default 10 s); reaching it never proves a stop. */
  readonly fenceMs?: number;
}
export interface EffectGateDeps extends AmbientDeps {
  readonly writer: RunWriter;
  readonly reader: LedgerReader;
  readonly lease: RunLease;
  /** The one decision point every proposed effect reaches before dispatch (REQ-ARCH-103); there is no gate without it. */
  readonly decide: DecisionPoint;
  /** The authority side's drafts of each decision, committed in the decide group (ADR-103). */
  readonly decisionDrafts: DecisionDrafts;
  /** The run's cancellation, re-read after every wait before each wave of markers (R3 §5.7); the kernel aborts it when it records a cancel. */
  readonly cancel?: AbortSignal;
  /** Stops a previous holder generation's executions before recovery (REQ-RUN-333; T61 implements it); without it no stop is proven. */
  readonly fence?: ComputeFence;
  /** The one path by which a recovery re-dispatch regains current authority (SD-194; T63 implements it); `recover` refuses without it. */
  readonly revalidator?: Revalidator;
  /** Keeps each unknown-delivery reservation held after recovery (REQ-SEC-717); the composer binds the budget meter's hold. */
  readonly reservations?: ReservationHold;
  /** The run's recovery stream, bound to its terminal event: once the run is terminal, its reconciliation facts go here only (REQ-ARCH-802). */
  readonly recovery?: EventSink;
  /**
   * A first attempt's precondition read (REQ-RUN-307; ADR-342): for an `idempotent` `precondition` effect
   * with no marker, called after the lease is asserted and before the marker. `read` is carried on the
   * marker and the permit; `check_failed`, the call's own check failing, settles the effect `abandoned`
   * `cancelled`; `unreadable`, or a throw, refuses `precondition_required` with nothing written. Without
   * it such an effect is refused `precondition_required`. A marked effect is never read (REQ-RUN-308).
   */
  readonly firstPrecondition?: (
    subject: RecoveringEffect,
    options?: CallOptions,
  ) => Promise<
    | {
        readonly kind: "read";
        readonly precondition: NonNullable<EffectPreparation["precondition"]>;
      }
    | { readonly kind: "check_failed" }
    | { readonly kind: "unreadable" }
  >;
}
const CONFIG_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    leaseMs: { type: "integer", minimum: 3, maximum: 86_400_000 },
    graceMs: { type: "integer", minimum: 0, maximum: 600_000 },
    foldMarkers: { type: "boolean" },
    maxAttempts: { type: "integer", minimum: 1, maximum: Number.MAX_SAFE_INTEGER },
    onUnknown: {
      type: "object",
      additionalProperties: false,
      properties: Object.fromEntries(
        ["none", "workspace", "host", "external"].map((b) => [
          b,
          { enum: ["surface", "ask", "fail"] },
        ]),
      ),
    },
    fenceMs: { type: "integer", minimum: 1, maximum: 600_000 },
  },
} as const;

/** What this process holds of one effect it began: the proposal, the decision's authorization and, while an attempt runs, its permit. */
interface Live {
  readonly proposed: ProposedEffect;
  readonly ticket: EffectTicket;
  authorization?: Authorization;
  attempt?: {
    readonly permit: DispatchPermit;
    readonly stop: AbortController;
    readonly kill: AbortController;
    handed: boolean;
  };
}
/** A `pure` call running before its group commits (CG-6): flushed as CG-1 the moment any other effect is begun. */
interface PendingPure {
  readonly group: readonly EventDraft[];
  flushed?: Promise<Result<unknown, Refusal>>;
}

const no = (code: GateRefusal, reason: string): Result<never, Refusal> =>
  err(refusal(code, reason));
const iso = (ms: number) => new Date(ms).toISOString();
type Row = RecoveryReport["effects"][number];
const sameRun = (
  a: { readonly scope: object; readonly run: string },
  b: { readonly scope: object; readonly run: string },
) => a.run === b.run && JSON.stringify(a.scope) === JSON.stringify(b.scope);
/**
 * K3 §4.7 rule 3, on the settle side: a cooperative stop nobody acknowledged leaves an effect above
 * `observe` possibly still running, so it settles `unknown`, never `timeout` (T69 detects the stop).
 */
const unacknowledged = (o: EffectOutcome | undefined) =>
  o?.kind === "timeout" && o.stop === "cooperative" && o.acknowledged === false;
const observed = (o: EffectOutcome, cls: string): EffectOutcome =>
  unacknowledged(o) && cls !== "pure" && cls !== "observe"
    ? ({ kind: "unknown", tool: o.tool, reason: "stop_unacknowledged" } as EffectOutcome)
    : o;
/** A dispatch prepared up to its marker, before the wave re-reads cancellation; or the permit of a marker already folded into the decide group. */
type Prepared =
  | { readonly kind: "permit"; readonly permit: DispatchPermit }
  | {
      readonly kind: "marker";
      readonly effect: number;
      readonly cls: string;
      readonly tool: EffectOutcome["tool"];
      readonly attempt: number;
      readonly deadline: number;
      readonly drafts: readonly EventDraft[];
      readonly precondition?: EffectPreparation["precondition"];
    };
/** One new attempt of an effect that already has one: the call as presented again, how it regains current authority, and its executor. */
interface Retry {
  readonly presented: ProposedEffect;
  authorize(proposed: ProposedEffect): Promise<Decision | string>;
  execute(permit: DispatchPermit): Promise<EffectOutcome>;
}

/** The gate over one run's writer, reader and lease, with its decision point. Refused `seam_missing` without any of the five seams. */
export function createEffectGate(config: EffectGateConfig, deps: EffectGateDeps): EffectGate {
  requireSeams(PART, deps, ["writer", "reader", "lease", "decide", "decisionDrafts"]);
  const c = validateConfig<EffectGateConfig>(PART, CONFIG_SCHEMA, config);
  for (const [b, p] of Object.entries(c.onUnknown ?? {})) {
    if (p === "ask") {
      throw new RefusedError(
        PART,
        refusal(
          "ask_unsupported",
          "the ask unknown policy is C1: a C0 run surfaces or fails an unknown effect",
          ["onUnknown", b],
        ),
      );
    }
  }
  const policy = planPolicy({
    ...(c.onUnknown ? { onUnknown: c.onUnknown } : {}),
    ...(c.maxAttempts ? { maxAttempts: c.maxAttempts } : {}),
  });
  if (!policy.ok) {
    throw new RefusedError(PART, policy.error);
  }
  const { clock } = ambient(deps);
  const { writer, reader, lease, decide } = deps;
  const run = writer.run;
  const leaseMs = c.leaseMs ?? 30_000;
  const table: EffectTable = new Map();
  const live = new Map<number, Live>();
  const pending = new Map<number, PendingPure>();
  let next = 1;
  let stopped: EffectGate["stopped"];
  let ready: Promise<void> | undefined;
  /** The run's terminal event, once committed or read: the run then takes no new fact (REQ-ARCH-802). */
  let terminal: RecordRef | undefined;
  /** The groups given to the writer and not folded yet: a close reads the table only after them (FIX.22). */
  const sent = new Set<Promise<unknown>>();
  /** A close is writing the run's last group: the gate commits nothing beside it (FIX.22). */
  let closing = false;

  /** Asks every attempt this process still drives to stop, cooperatively and then hard after the grace period. */
  function stopAttempts(code: string, why: string) {
    for (const l of live.values()) {
      const a = l.attempt;
      if (!a) {
        continue;
      }
      a.stop.abort(refusal(code, why));
      const t = setTimeout(
        () => a.kill.abort(refusal(code, "the attempt outlived the grace period after its stop")),
        c.graceMs ?? 2_000,
      );
      (t as { unref?: () => void }).unref?.();
    }
  }
  // A lost lease is a hard stop (REQ-RUN-332): no new marker, in-flight permits aborted, then killed.
  lease.onLost((why) => {
    stopped ??= why === "superseded" ? "superseded" : "ledger_unavailable";
    stopAttempts(stopped, "the run's lease was lost; this writer stops driving it");
  });
  const halted = (): Result<never, Refusal> | undefined =>
    stopped
      ? no(
          stopped,
          "the gate stopped driving the run after its lease was lost; it appends nothing more",
        )
      : undefined;
  const ended = (): Result<never, Refusal> | undefined =>
    terminal || closing
      ? no(
          "subject_terminal",
          "the run is terminal: it takes no new effect, attempt or settle, and a new probe or compensation runs only in a separately admitted recovery-work run",
        )
      : undefined;
  const load = (options?: CallOptions) =>
    (ready ??= (async () => {
      for await (const e of reader.events(run, {
        ...options,
        kinds: [...FOLD_KINDS, DECISION_KIND, ...TERMINAL_KINDS],
      })) {
        if (TERMINAL_KINDS.includes(e.kind)) {
          terminal = { stream: e.stream, seq: e.seq, hash: e.hash } as RecordRef;
        } else {
          foldEvent(table, e);
        }
      }
      next = Math.max(next, ...[...table.keys()].map((k) => k + 1));
    })());
  /** Why a group whose append threw wrote nothing: the lease's loss when it is lost, else `append_refused`. */
  const unwritten = (e: unknown): Result<never, Refusal> =>
    halted() ??
    no(
      "append_refused",
      `the group wrote nothing: ${(e as { code?: string }).code ?? "append failed"}`,
    );
  /**
   * Commits one group through the writer, folding it on success; a refused append writes nothing, and a
   * closing or closed run takes none. `causes` name the stop evidence a recovery write follows.
   */
  async function commit(
    group: readonly EventDraft[],
    options?: CallOptions,
    causes: readonly RecordRef[] = [],
  ): Promise<Result<void, Refusal>> {
    const end = ended();
    if (end) {
      return end;
    }
    const drafts =
      causes.length > 0 ? group.map((d) => ({ ...d, causes: [...causes] }) as EventDraft) : group;
    const done = (async (): Promise<Result<void, Refusal>> => {
      try {
        await writer.append(drafts, options);
      } catch (e) {
        return unwritten(e);
      }
      for (const d of drafts) {
        foldEvent(table, d as never);
      }
      return ok(undefined);
    })();
    sent.add(done);
    try {
      return await done;
    } finally {
      sent.delete(done);
    }
  }
  // An attempt is live only while this process holds its permit and still drives the run.
  const view = (r: EffectRecord): EffectView =>
    viewOf(run, r, stopped === undefined && live.get(r.effect)?.attempt !== undefined);
  const withEffect = (drafts: readonly EventDraft[], effect: number) =>
    drafts.map((d) => ({ ...d, scope: { ...d.scope, effect } }) as EventDraft);
  /** Commits the CG-1 group of every `pure` call still running before a new effect's intent (R3 CG-6). */
  async function flush(options?: CallOptions) {
    for (const [effect, p] of pending) {
      pending.delete(effect);
      p.flushed = commit(p.group, options);
      await p.flushed;
    }
  }
  function permitOf(
    effect: number,
    attempt: number,
    deadline: number,
    precondition?: EffectPreparation["precondition"],
  ) {
    const stop = new AbortController();
    const kill = new AbortController();
    const l = live.get(effect) as Live;
    // The cooperative stop also follows the run's cancellation.
    const signal = deps.cancel ? AbortSignal.any([stop.signal, deps.cancel]) : stop.signal;
    const permit: DispatchPermit = {
      effect,
      attempt,
      key: l.ticket.key,
      fence: writer.fence,
      deadline: new Date(deadline).toISOString() as DispatchPermit["deadline"],
      signal,
      kill: kill.signal,
      ...(precondition ? { precondition } : {}),
    };
    l.attempt = { permit, stop, kill, handed: false };
    return l.attempt;
  }

  /**
   * CG-1, or with `pure` the deferred CG-6 group. Returns the ticket, and with `deferPure` the pending
   * group instead of committing it. With `call`, which only `beginWithPreview` passes, the intent is
   * drafted at revision 2 with the proposal's preview and the call's tool-call id (ADR-358).
   */
  async function decideAndCommit(
    proposal: EffectProposal,
    context: DecisionContext,
    options:
      (CallOptions & { readonly immediate?: boolean; readonly deferPure?: boolean }) | undefined,
    call?: { readonly toolCallId: string },
  ): Promise<Result<EffectTicket, Refusal>> {
    const stop = halted();
    if (stop) {
      return stop;
    }
    callSignal(options)?.throwIfAborted();
    await load(options);
    const end = ended();
    if (end) {
      return end;
    }
    if (!sameRun(context.run, run)) {
      return no("context_run_mismatch", "the decision context names another run than the gate's");
    }
    const effect = next++;
    const delivery = effectDelivery(
      { runId: run.run, effect, argsDigest: proposal.args?.digest, spec: proposal.spec },
      policy.ok ? policy.value : undefined,
    );
    if (!delivery.ok) {
      return delivery;
    }
    // A repeat of an unresolved unknown effect (same tool, same argument digest) is flagged to the decision point (REQ-RUN-315).
    const repeatOf =
      proposal.repeatOf ??
      [...table.values()].find(
        (x) =>
          stateOf(x, false) === "settled_unknown" &&
          x.intent?.tool.id === proposal.tool.id &&
          x.intent.delivery.argsDigest === proposal.args.digest,
      )?.effect;
    const proposed = {
      effect: { run, ordinal: effect },
      args: proposal.args,
      argsDigest: proposal.args.digest,
      requirements: proposal.requirements,
      origin: proposal.origin,
      effectClass: delivery.value.class,
      preview: proposal.preview,
      mediation: proposal.mediation,
      ...(repeatOf === undefined ? {} : { repeatOf }),
    } as ProposedEffect;
    await flush(options);
    let decision: Decision;
    try {
      decision = await decide.decide(proposed, context, options);
    } catch {
      return no(
        "decision_unavailable",
        "the decision point failed; nothing was recorded and nothing is dispatched",
      );
    }
    const drafts = withEffect(deps.decisionDrafts(decision, proposed, context) ?? [], effect);
    const verdict = decision.verdict;
    const has = (kind: string) => drafts.some((d) => d.kind === kind);
    if (
      !has(DECISION_KIND) ||
      (verdict === "ask" && !has(APPROVAL_REQUESTED_KIND)) ||
      !drafts.every((d) => typeof d.kind === "string" && d.kind.startsWith("authority."))
    ) {
      return no(
        "decision_drafts_invalid",
        "a decide group carries the decision's own authority drafts: authority.decision.recorded, and for an ask its approval request",
      );
    }
    const cls = delivery.value.class;
    const intended =
      repeatOf === undefined ? proposal : ({ ...proposal, repeatOf } as EffectProposal);
    const group = [
      call
        ? previewIntendedDraft(effect, intended, delivery.value, call.toolCallId)
        : intendedDraft(effect, intended, delivery.value),
      ...drafts,
    ];
    const tool = proposal.tool.id as EffectOutcome["tool"];
    if (verdict === "deny") {
      group.push(settledDraft(effect, { kind: "denied", tool }, "mediated"));
    }
    const reexecutable =
      cls === "pure" ||
      cls === "observe" ||
      (cls === "idempotent" && delivery.value.idempotency !== "precondition");
    const folded =
      verdict === "permit" &&
      options?.immediate === true &&
      (c.foldMarkers ?? true) &&
      reexecutable &&
      deps.cancel?.aborted !== true;
    const deadline = clock.now() + proposal.timeoutMs;
    if (folded) {
      group.push(
        markerDraft(effect, {
          attempt: 1,
          fence: writer.fence.fence,
          deadline: new Date(deadline).toISOString(),
        }),
      );
    }
    const ticket: EffectTicket = {
      effect: { run, ordinal: effect },
      key: delivery.value.key,
      plan: delivery.value.recovery,
      verdict,
      folded,
    } as EffectTicket;
    live.set(effect, {
      proposed,
      ticket,
      ...(verdict === "permit" ? { authorization: decision.authorization } : {}),
    });
    if (folded) {
      permitOf(effect, 1, deadline);
    }
    if (folded && cls === "pure" && options?.deferPure === true) {
      pending.set(effect, { group });
      return ok(ticket);
    }
    const r = await commit(group, options);
    if (!r.ok) {
      return (live.delete(effect), r);
    }
    return ok(ticket);
  }

  /** REQ-POS-806: the presented call is the approved one, valid for the tool's schema, and current policy still permits it. */
  async function recheck(
    l: Live,
    r: EffectRecord,
    p: EffectPreparation | undefined,
    options?: CallOptions,
  ): Promise<Result<void, Refusal>> {
    const rc = p?.recheck;
    if (!rc) {
      return l.ticket.verdict === "permit"
        ? ok(undefined)
        : no(
            "recheck_required",
            "an approved call is re-checked at dispatch against current policy, its schema and its approved digest",
          );
    }
    // REQ-SEC-202 (T55): a re-check without its authorization is refused like no re-check, writing nothing.
    if (!rc.authorization || typeof rc.authorization !== "object") {
      return no(
        "recheck_required",
        "an approved call is re-checked with the authorization it was approved under",
      );
    }
    if (
      rc.input.digest !== r.intent?.delivery.argsDigest ||
      rc.input.digest !== rc.authorization.args
    ) {
      return no(
        "digest_mismatch",
        "the presented call's canonical digest differs from the approved one",
      );
    }
    if (!check(rc.input.schema, rc.input.value).ok) {
      return no("input_invalid", "the presented input does not validate against the tool's schema");
    }
    if (
      !decide.verify(rc.authorization, {
        effect: l.proposed,
        generation: rc.authorization.generation,
      })
    ) {
      return no("authorization_mismatch", "the authorization does not bind this effect");
    }
    let now;
    try {
      now = await decide.revalidate(rc.authorization, l.proposed, "dispatch", options);
    } catch {
      return no(
        "decision_unavailable",
        "the decision point failed to re-evaluate the approved call",
      );
    }
    if (now.verdict === "permit") {
      return ((l.authorization = rc.authorization), ok(undefined));
    }
    const tool = r.intent?.tool.id as EffectOutcome["tool"];
    const settled = await commit(
      [settledDraft(r.effect, { kind: "abandoned", tool, reason: "recheck_denied" }, "mediated")],
      options,
    );
    return settled.ok
      ? no(
          "recheck_denied",
          "current policy no longer permits the approved call (no matching rule denies)",
        )
      : settled;
  }

  /** Everything `dispatch` checks before the wave's cancellation re-read, up to the marker and stage C's drafts; nothing is committed but a re-check's deny. */
  async function prepare(
    ticket: EffectTicket,
    p: EffectPreparation | undefined,
    options?: CallOptions,
  ): Promise<Result<Prepared, Refusal>> {
    const effect = ticket?.effect?.ordinal;
    const r = table.get(effect);
    const l = live.get(effect);
    if (!r || !sameRun(ticket.effect.run, run)) {
      return no("effect_unknown", "no committed intent of this run has that ordinal");
    }
    if (r.settled) {
      return no("effect_settled", "an effect with a durable outcome is never dispatched again");
    }
    if (l?.attempt) {
      if (l.attempt.handed || !l.ticket.folded) {
        return no("attempt_in_flight", "the effect's attempt is already running");
      }
      return ((l.attempt.handed = true), ok({ kind: "permit", permit: l.attempt.permit }));
    }
    if (r.markers.length > 0) {
      return no(
        "effect_in_doubt",
        "the effect may have started under an earlier writer; only the recovery procedure dispatches it again",
      );
    }
    if (!l) {
      return no(
        "recovery_required",
        "an effect begun by an earlier writer is dispatched only through the recovery procedure, under current authority",
      );
    }
    const checked = await recheck(l, r, p, options);
    if (!checked.ok) {
      return checked;
    }
    const delivery = r.intent?.delivery;
    if (
      delivery?.idempotency === "precondition" &&
      delivery.class === "idempotent" &&
      !p?.precondition
    ) {
      return no(
        "precondition_required",
        "an idempotent effect in precondition mode records its precondition read on its marker",
      );
    }
    const admitted = await admitAttempt(reader, run, effect, l.ticket.plan, options);
    if (admitted.kind === "capped") {
      return no("attempt_cap_reached", "the effect's durable attempts reached its cap");
    }
    const deadline = clock.now() + (r.intent?.timeoutMs ?? 1);
    const marker = markerDraft(effect, {
      attempt: admitted.attempt,
      fence: writer.fence.fence,
      deadline: new Date(deadline).toISOString(),
      ...(p?.precondition ? { precondition: p.precondition } : {}),
      ...(p?.preimage ? { preimage: p.preimage } : {}),
    });
    let stageC: readonly EventDraft[] = [];
    if (p?.hook) {
      let h;
      try {
        h = await p.hook.stageC(
          { effect, attempt: admitted.attempt, fence: writer.fence, key: l.ticket.key },
          options,
        );
      } catch {
        return no(
          "hook_failed",
          "the stage-C hook failed; neither its records nor the marker were written",
        );
      }
      if (!h.ok) {
        return no("hook_refused", `stage C refused the dispatch: ${h.error.code}`);
      }
      if (!h.value.every((d) => typeof d.kind === "string" && !d.kind.startsWith("effects."))) {
        return no(
          "hook_draft_invalid",
          "stage C commits its own records; the gate alone writes effects records",
        );
      }
      stageC = withEffect(h.value, effect);
    }
    const tool = r.intent?.tool.id as EffectOutcome["tool"];
    return ok({
      kind: "marker",
      effect,
      cls: delivery?.class as string,
      tool,
      attempt: admitted.attempt,
      deadline,
      drafts: [marker, ...stageC],
      ...(p?.precondition ? { precondition: p.precondition } : {}),
    });
  }

  /** CG-2 for one wave (REQ-RUN-335; R3 §5.7): prepare each entry, re-read the run's cancellation once after every wait, then one marker group or one abandon group. */
  async function wave(
    entries: readonly { readonly ticket: EffectTicket; readonly preparation?: EffectPreparation }[],
    options?: CallOptions,
  ): Promise<Result<readonly Result<DispatchPermit, Refusal>[], Refusal>> {
    const stop = halted();
    if (stop) {
      return stop;
    }
    callSignal(options)?.throwIfAborted();
    await load(options);
    const end = ended();
    if (end) {
      return end;
    }
    const out: Result<DispatchPermit, Refusal>[] = [];
    const ready: {
      readonly index: number;
      readonly prep: Extract<Prepared, { kind: "marker" }>;
    }[] = [];
    const seen = new Set<number>();
    for (const [index, e] of entries.entries()) {
      const effect = e?.ticket?.effect?.ordinal;
      if (seen.has(effect)) {
        out[index] = no("attempt_in_flight", "an effect takes one attempt per wave");
        continue;
      }
      seen.add(effect);
      const p = await prepare(e?.ticket, e?.preparation, options);
      if (!p.ok) {
        out[index] = p;
      } else if (p.value.kind === "permit") {
        out[index] = ok(p.value.permit);
      } else {
        ready.push({ index, prep: p.value });
      }
    }
    if (ready.length === 0) {
      return ok(out);
    }
    // After every wait, the run's cancellation is re-read once for the wave: a pending cancel abandons all of it, with no marker.
    if (deps.cancel?.aborted) {
      const settled = await commit(
        ready.map(({ prep }) =>
          settledDraft(
            prep.effect,
            { kind: "abandoned", tool: prep.tool, reason: "cancelled" },
            "mediated",
          ),
        ),
        options,
      );
      if (!settled.ok) {
        return settled;
      }
      for (const { index } of ready) {
        out[index] = no(
          "cancelled",
          "the run was cancelled before this wave's markers; the effect is abandoned",
        );
      }
      return ok(out);
    }
    // Then the lease, for the wave's at-most-once effects (R3 §5.4).
    let go = ready;
    if (
      ready.some(({ prep }) => atMostOnce(prep.cls)) &&
      (await lease.assertDispatchable(Math.ceil(leaseMs / 3), options)).kind !== "held"
    ) {
      const h = halted();
      if (h) {
        return h;
      }
      for (const { index, prep } of ready) {
        if (atMostOnce(prep.cls)) {
          out[index] = no(
            "lease_low",
            "less than a third of the lease is left and it could not be renewed; an at-most-once effect is not dispatched",
          );
        }
      }
      go = ready.filter(({ prep }) => !atMostOnce(prep.cls));
    }
    if (go.length === 0) {
      return ok(out);
    }
    const committed = await commit(
      go.flatMap(({ prep }) => prep.drafts),
      options,
    );
    for (const { index, prep } of go) {
      if (!committed.ok) {
        out[index] = committed;
        continue;
      }
      const a = permitOf(prep.effect, prep.attempt, prep.deadline, prep.precondition);
      a.handed = true;
      out[index] = ok(a.permit);
    }
    return ok(out);
  }
  async function dispatch(
    ticket: EffectTicket,
    p?: EffectPreparation,
    options?: CallOptions,
  ): Promise<Result<DispatchPermit, Refusal>> {
    const w = await wave([{ ticket, ...(p ? { preparation: p } : {}) }], options);
    return w.ok ? (w.value[0] as Result<DispatchPermit, Refusal>) : w;
  }

  async function settle(
    effect: number,
    given: EffectOutcome,
    options?: CallOptions,
    causes?: readonly RecordRef[],
    spill?: readonly HandleBinding[],
  ): Promise<Result<EffectView, Refusal>> {
    const stop = halted();
    if (stop) {
      return stop;
    }
    await load(options);
    const end = ended();
    if (end) {
      return end;
    }
    const r = table.get(effect);
    if (!r?.intent) {
      return no("effect_unknown", "no committed intent of this run has that ordinal");
    }
    if (r.settled) {
      return no("effect_settled", "an effect is settled once");
    }
    if (given?.tool !== r.intent.tool.id || given.kind === "denied") {
      return no(
        "outcome_invalid",
        "a settle names the effect's own tool; a deny settles only in its decide group",
      );
    }
    const outcome = observed(given, r.intent.delivery.class);
    const last = r.markers.at(-1);
    if (outcome.kind === "abandoned" ? last !== undefined : last === undefined) {
      return no(
        last ? "outcome_invalid" : "effect_not_dispatched",
        "only a never-dispatched effect is abandoned, and only a dispatched one has an outcome",
      );
    }
    // REQ-RUN-309: an approval expires only past its request's recorded deadline, and the run's end abandons an effect only in the closing group.
    const expired =
      r.approvalDeadline !== undefined && Date.parse(r.approvalDeadline) <= clock.now();
    if (
      outcome.kind === "abandoned" &&
      (outcome.reason === "run_ended" || (outcome.reason === "approval_expired" && !expired))
    ) {
      return no(
        "outcome_invalid",
        "an approval expires only past its recorded deadline, and only the closing group abandons an effect for the run's end",
      );
    }
    // A settle about an earlier writer's attempt is written by recovery: reconstructed, never mediated (REQ-RUN-355).
    const mediation = last && last.fence < writer.fence.fence ? "reconstructed" : "mediated";
    const committed = await commit(
      [
        spill?.length
          ? spilledSettleDraft(effect, outcome, mediation, last?.attempt, spill)
          : settledDraft(effect, outcome, mediation, last?.attempt),
      ],
      options,
      causes,
    );
    if (!committed.ok) {
      return committed;
    }
    const l = live.get(effect);
    if (l?.attempt) {
      delete l.attempt;
    }
    return ok(view(r));
  }

  async function resolve(
    effect: number,
    resolution: EffectResolution,
    options?: CallOptions,
    causes?: readonly RecordRef[],
  ): Promise<Result<EffectView, Refusal>> {
    const stop = halted();
    if (stop) {
      return stop;
    }
    await load(options);
    const r = table.get(effect);
    if (!r?.intent) {
      return no("effect_unknown", "no committed intent of this run has that ordinal");
    }
    if (terminal) {
      return reconcile(r, resolution, options);
    }
    if (r.settled?.outcome.kind !== "unknown" || r.resolved) {
      return no("effect_not_unknown", "only a settled unknown is resolved, and once");
    }
    const committed = await commit([resolvedDraft(effect, resolution)], options, causes);
    return committed.ok ? ok(view(r)) : committed;
  }

  /**
   * REQ-ARCH-802: once the run is terminal, a late result or a principal's word about an effect it
   * left uncertain is a reconciliation fact on its recovery stream, never on the run stream; anything
   * that needs a new external action runs in a separately admitted recovery-work run (`admitRecoveryWork`).
   */
  async function reconcile(
    r: EffectRecord,
    resolution: EffectResolution,
    options?: CallOptions,
  ): Promise<Result<EffectView, Refusal>> {
    if (resolution?.by !== "late_result" && resolution?.by !== "principal") {
      return no(
        "recovery_work_required",
        "after the subject is terminal, a probe, compensation or re-execution runs only in a separately admitted recovery-work run",
      );
    }
    if (
      r.settled?.outcome.kind !== "unknown" ||
      (r.resolved !== undefined && r.resolved.resolution !== "unresolved")
    ) {
      return no(
        "effect_not_unresolved",
        "a reconciliation resolves an effect its run left unknown or unresolved",
      );
    }
    if (!deps.recovery) {
      return no(
        "recovery_stream_missing",
        "a terminal subject's reconciliation facts go to its recovery stream, and the gate has none",
      );
    }
    try {
      await deps.recovery.append([resolvedDraft(r.effect, resolution)], options);
    } catch (e) {
      return no(
        "append_refused",
        `the reconciliation wrote nothing: ${(e as { code?: string }).code ?? "append failed"}`,
      );
    }
    return ok(view(r));
  }

  /** The live decision's re-check for a new attempt (REQ-POS-806): current policy must still permit the call. */
  async function liveAuthority(
    l: Live,
    proposed: ProposedEffect,
    options?: CallOptions,
  ): Promise<Decision | string> {
    if (!l.authorization) {
      return "recheck_required";
    }
    try {
      return await decide.revalidate(l.authorization, proposed, "dispatch", options);
    } catch {
      return "decision_unavailable";
    }
  }

  type RunOptions = CallOptions & {
    readonly prepare?: (ticket: EffectTicket) => Promise<EffectPreparation>;
  };
  async function runEffect(
    proposal: EffectProposal,
    context: DecisionContext,
    exec: (permit: DispatchPermit) => Promise<EffectOutcome>,
    options?: RunOptions,
  ): Promise<Result<EffectView, Refusal>> {
    // With a preparation, the marker follows it in its own commit and never folds into the decide group.
    const begun = await decideAndCommit(proposal, context, {
      ...options,
      immediate: options?.prepare === undefined,
      deferPure: true,
    });
    if (!begun.ok) {
      return begun;
    }
    const effect = begun.value.effect.ordinal;
    const p = pending.get(effect);
    if (begun.value.verdict !== "permit") {
      return ok(view(table.get(effect) as EffectRecord));
    }
    const held = live.get(effect)?.attempt;
    let prepared: EffectPreparation | undefined;
    try {
      prepared = held ? undefined : await options?.prepare?.(begun.value);
    } catch {
      return no(
        "executor_failed",
        "the preparation failed before any marker; nothing was dispatched",
      );
    }
    const permit =
      p && held
        ? ((held.handed = true), ok(held.permit))
        : await dispatch(begun.value, prepared, options);
    if (!permit.ok) {
      return permit;
    }
    let outcome: EffectOutcome;
    try {
      outcome = await exec(permit.value);
    } catch {
      if (p && pending.delete(effect)) {
        return (
          live.delete(effect),
          no("executor_failed", "the pure computation failed before anything was recorded")
        );
      }
      if (p?.flushed) {
        await p.flushed;
      }
      await settle(
        effect,
        {
          kind: "unknown",
          tool: proposal.tool.id as EffectOutcome["tool"],
          reason: "executor_failed",
        },
        options,
      );
      return no("executor_failed", "the executor failed; its effect is settled unknown");
    }
    // CG-6: a pure call that completed before any other effect was intended commits as one group.
    if (p && pending.delete(effect)) {
      const stop = halted();
      if (stop) {
        return stop;
      }
      const r = await commit([...p.group, settledDraft(effect, outcome, "mediated", 1)], options);
      if (!r.ok) {
        return r;
      }
      delete (live.get(effect) as Live).attempt;
      return ok(view(table.get(effect) as EffectRecord));
    }
    if (p?.flushed && !(await p.flushed).ok) {
      return no("append_refused", "the pure call's intent did not commit");
    }
    const r = table.get(effect) as EffectRecord;
    if (unacknowledged(outcome) && r.intent?.delivery.class === "idempotent") {
      return retryUnacknowledged(r, exec, options);
    }
    return settle(effect, outcome, options);
  }

  /**
   * REQ-RUN-317: an `idempotent` attempt whose cooperative stop went unacknowledged may still be
   * running, so it is re-executed as attempt n+1 under its own key or the first marker's
   * precondition, and the effect settles with that attempt's outcome; the doubt is never handed to
   * the model. Without a new attempt (a cancel, a lost lease, a denied re-check, the cap) it settles
   * `unknown` as K3 §4.7 rule 3 says, or typed on the cap, and recovery or the run's close takes it.
   */
  async function retryUnacknowledged(
    r: EffectRecord,
    exec: (permit: DispatchPermit) => Promise<EffectOutcome>,
    options?: CallOptions,
  ): Promise<Result<EffectView, Refusal>> {
    const l = live.get(r.effect) as Live;
    // The stopped attempt is told to stop hard before its re-execution starts.
    l.attempt?.stop.abort(
      refusal(
        "stop_unacknowledged",
        "the attempt did not acknowledge its cooperative stop; it is re-executed",
      ),
    );
    l.attempt?.kill.abort(
      refusal(
        "stop_unacknowledged",
        "the attempt did not acknowledge its cooperative stop; it is re-executed",
      ),
    );
    delete l.attempt;
    if (!halted()) {
      await reattempt(
        r,
        "settle",
        [],
        {
          presented: l.proposed,
          authorize: (proposed) => liveAuthority(l, proposed, options),
          execute: exec,
        },
        options,
      );
    }
    if (r.settled) {
      return ok(view(r));
    }
    return settle(
      r.effect,
      { kind: "unknown", tool: r.intent?.tool.id, reason: "stop_unacknowledged" } as EffectOutcome,
      options,
    );
  }

  // ---- In-doubt recovery (SD-072; ADR-159; R3 §6.2; REQ-RUN-340) ----

  /** Step 2: stops the previous holder generation on the run's placements; the stop counts only once its proof is a committed record of this run. */
  async function fenceCompute(
    t: RunResumedBody,
    placements: FenceTarget["placements"],
    options?: CallOptions,
  ): Promise<StopState> {
    if (!t.previous) {
      return { kind: "unproven", reason: "previous_holder_unknown" };
    }
    if (!deps.fence) {
      return { kind: "unproven", reason: "fence_unavailable" };
    }
    const previous = { holder: t.previous.instance, generation: t.previousFence } as Parameters<
      ComputeFence["stop"]
    >[0];
    let result;
    try {
      result = await deps.fence.stop(
        previous,
        { run, placements, deadline: iso(clock.now() + (c.fenceMs ?? 10_000)) } as FenceTarget,
        options,
      );
    } catch {
      return { kind: "unproven", reason: "fence_failed" };
    }
    const stop = stopOf(result, previous, Array.isArray(placements) ? placements : []);
    if (stop.kind !== "confirmed") {
      return stop;
    }
    for (const p of stop.evidence.proof) {
      const e =
        p.stream?.kind === "run" && sameRun(p.stream.ref, run)
          ? await reader.get({ run, seq: p.seq, hash: p.hash }, options).catch(() => undefined)
          : undefined;
      if (e?.hash !== p.hash) {
        return { kind: "unproven", reason: "stop_evidence_unrecorded" };
      }
    }
    return stop;
  }

  /**
   * One new attempt of an effect that already had one, or of a permitted effect on resume: the
   * recorded arguments presented again (REQ-RUN-308), current authority, the run's cancellation,
   * the durable cap (settled typed when reached, REQ-RUN-341), the first marker's precondition (or a
   * first attempt's read, `firstPrecondition`), and its marker durable before the action. Returns why
   * not, if it did not finish; a first attempt settled `abandoned` by its own check answers as settled.
   */
  async function reattempt(
    r: EffectRecord,
    finish: "settle" | "resolve",
    causes: readonly RecordRef[],
    retry: Retry,
    options?: CallOptions,
  ): Promise<string | undefined> {
    const intent = r.intent as EffectIntendedBody;
    const { effect } = r;
    const ref = { run, ordinal: effect };
    // The attempt presents the intent's recorded arguments; any other digest is refused (R3 §4.3 rule 2).
    if (
      retry.presented?.argsDigest !== intent.delivery.argsDigest ||
      retry.presented.args?.digest !== intent.args.digest
    ) {
      return "digest_mismatch";
    }
    // Recovery keeps the recorded identity and class (R3 §3.10 rules 2–3).
    const proposed = {
      ...retry.presented,
      effect: ref,
      effectClass: intent.delivery.class,
    } as ProposedEffect;
    const decision = await retry.authorize(proposed);
    if (typeof decision === "string") {
      return decision;
    }
    if (decision.verdict !== "permit") {
      return decision.verdict === "ask" ? "recheck_pending" : "recheck_denied";
    }
    if (deps.cancel?.aborted) {
      return "cancelled";
    }
    const admitted = await admitAttempt(reader, run, effect, intent.delivery.recovery, options);
    if (admitted.kind === "capped") {
      return capped(r, causes, options);
    }
    // A precondition re-execution uses the precondition its first marker recorded, never one read now
    // (REQ-RUN-308). A first attempt, with no marker, reads it now under the lease, as a fresh dispatch
    // does, or settles `abandoned` where the call's own check fails (REQ-RUN-307; ADR-342).
    let precondition = r.markers[0]?.precondition;
    if (
      intent.delivery.class === "idempotent" &&
      intent.delivery.idempotency === "precondition" &&
      !precondition
    ) {
      const read = r.markers.length === 0 ? deps.firstPrecondition : undefined;
      if (!read) {
        return "precondition_required";
      }
      if ((await lease.assertDispatchable(Math.ceil(leaseMs / 3), options)).kind !== "held") {
        return stopped ?? "lease_low";
      }
      let answer: Awaited<ReturnType<typeof read>> | undefined;
      try {
        answer = await read({ effect, intent, attempt: admitted.attempt }, options);
      } catch {
        // A throw is no read possible: nothing is written.
        answer = undefined;
      }
      if (answer?.kind === "check_failed") {
        const abandoned = { kind: "abandoned", tool: intent.tool.id, reason: "cancelled" };
        return code(await settle(effect, abandoned as EffectOutcome, options, causes));
      }
      if (answer?.kind !== "read") {
        return "precondition_required";
      }
      precondition = answer.precondition;
    }
    if (
      atMostOnce(intent.delivery.class) &&
      (await lease.assertDispatchable(Math.ceil(leaseMs / 3), options)).kind !== "held"
    ) {
      return stopped ?? "lease_low";
    }
    const deadline = clock.now() + intent.timeoutMs;
    const marked = await commit(
      [
        markerDraft(effect, {
          attempt: admitted.attempt,
          fence: writer.fence.fence,
          deadline: iso(deadline),
          ...(precondition ? { precondition } : {}),
        }),
      ],
      options,
      causes,
    );
    if (!marked.ok) {
      return marked.error.code;
    }
    live.set(effect, {
      proposed,
      ticket: {
        effect: ref,
        key: intent.delivery.key,
        plan: intent.delivery.recovery,
        verdict: "permit",
        folded: false,
      } as EffectTicket,
      authorization: decision.authorization,
    });
    const a = permitOf(effect, admitted.attempt, deadline, precondition);
    a.handed = true;
    let outcome: EffectOutcome;
    try {
      outcome = await retry.execute(a.permit);
    } catch {
      outcome = {
        kind: "unknown",
        tool: intent.tool.id,
        reason: "executor_failed",
      } as EffectOutcome;
    }
    if (finish === "settle") {
      return code(await settle(effect, outcome, options, causes));
    }
    delete (live.get(effect) as Live).attempt;
    return outcome.kind === "ok"
      ? code(await resolve(effect, { resolution: "applied", by: "reexecution" }, options, causes))
      : "reexecution_failed";
  }
  /**
   * REQ-RUN-341 over T28's rule and durable count (SD-197): an effect cut off `maxAttempts` times
   * settles typed instead of crashing again. A re-executable class settles
   * `tool_error{resource_limit, crash_loop}`, an at-most-once one `unknown{crash_loop}`, and a settled
   * `unknown` whose re-execution is capped resolves `unresolved`.
   */
  async function capped(
    r: EffectRecord,
    causes: readonly RecordRef[],
    options?: CallOptions,
  ): Promise<string> {
    const intent = r.intent as EffectIntendedBody;
    const tool = intent.tool.id;
    const outcome = (
      atMostOnce(intent.delivery.class)
        ? { kind: "unknown", tool, reason: "crash_loop" }
        : { kind: "tool_error", tool, errorClass: "resource_limit", reason: "crash_loop" }
    ) as EffectOutcome;
    const written = r.settled
      ? await resolve(r.effect, { resolution: "unresolved", by: "reexecution" }, options, causes)
      : await settle(r.effect, outcome, options, causes);
    return code(written) ?? "attempt_cap_reached";
  }
  /** A recovery attempt: the caller presents the call again, and the revalidate seam gives current authority for `purpose`. */
  const recovering = (
    subject: RecoveringEffect,
    purpose: "resume" | "redispatch",
    request: RecoveryRequest,
    options?: CallOptions,
  ): Retry => ({
    presented: request.actions.propose(subject),
    async authorize(proposed) {
      try {
        return await (deps.revalidator as Revalidator).revalidate(
          { purpose, effect: proposed.effect, recorded: { kind: "none" } } as RevalidationRequest,
          proposed,
          request.context,
          options,
        );
      } catch {
        return "decision_unavailable";
      }
    },
    execute: (permit) => request.actions.execute(subject, permit, options),
  });
  /**
   * REQ-POS-805 (T42): a `pending_approval` effect answered from the run's own record, after any
   * process loss and with no client-carried history. Its authority is the revalidate seam's decision
   * over the recorded approval (`ask` keeps it pending and writes nothing, `deny` settles it `denied`);
   * a permit dispatches attempt 1 under the recorded arguments, which the call presented again must
   * match, and settles it. At or past the recorded deadline, expiry wins: the typed default deny.
   */
  async function answer(
    effect: number,
    request: Pick<RecoveryRequest, "context" | "actions">,
    options?: CallOptions,
  ): Promise<Result<EffectView, Refusal>> {
    const stop = halted();
    if (stop) {
      return stop;
    }
    callSignal(options)?.throwIfAborted();
    await load(options);
    const end = ended();
    if (end) {
      return end;
    }
    const r = table.get(effect);
    if (!r?.intent) {
      return no("effect_unknown", "no committed intent of this run has that ordinal");
    }
    if (stateOf(r, false) !== "pending_approval") {
      return no("not_pending_approval", "only an effect pending approval is answered");
    }
    if (!deps.revalidator) {
      return no(
        "revalidator_missing",
        "an answer regains current authority only through the injected revalidate seam",
      );
    }
    const tool = r.intent.tool.id as EffectOutcome["tool"];
    if (r.approvalDeadline !== undefined && Date.parse(r.approvalDeadline) <= clock.now()) {
      return settle(
        effect,
        { kind: "abandoned", tool, reason: "approval_expired" } as EffectOutcome,
        options,
      );
    }
    const subject: RecoveringEffect = { effect, intent: r.intent, attempt: 1 };
    const recorded = {
      kind: "pending-approval",
      approval: r.approvalId,
      binding: r.approvalBinding,
      deadline: r.approvalDeadline,
    };
    let verdict: Decision["verdict"] | undefined;
    const why = await reattempt(
      r,
      "settle",
      [],
      {
        presented: request.actions.propose(subject),
        async authorize(proposed) {
          try {
            const d = await (deps.revalidator as Revalidator).revalidate(
              { purpose: "resume", effect: proposed.effect, recorded } as RevalidationRequest,
              proposed,
              request.context,
              options,
            );
            return ((verdict = d.verdict), d);
          } catch {
            return "decision_unavailable";
          }
        },
        execute: (permit) => request.actions.execute(subject, permit, options),
      },
      options,
    );
    if (verdict === "deny") {
      const denied = await commit(
        [settledDraft(effect, { kind: "denied", tool } as EffectOutcome, "mediated")],
        options,
      );
      if (!denied.ok) {
        return denied;
      }
    } else if (why !== undefined && why !== "recheck_pending") {
      return err(
        refusal(
          why,
          "the answer did not settle the effect; it stays pending unless its attempt began",
        ),
      );
    }
    return ok(view(r));
  }
  const code = (r: Result<unknown, Refusal>) => (r.ok ? undefined : r.error.code);
  const unknownOf = (r: EffectRecord): EffectOutcome =>
    ({ kind: "unknown", tool: r.intent?.tool.id, reason: "in_doubt" }) as EffectOutcome;

  /** Settles an in-doubt effect `unknown` (reconstructed): the plan has no action left that yields a definite outcome (R3 §6.1). */
  const surface = async (r: EffectRecord, causes: readonly RecordRef[], options?: CallOptions) =>
    r.settled ? undefined : code(await settle(r.effect, unknownOf(r), options, causes));

  /** R3 §4.2 step 5: settle `unknown`, run the absence-safe compensation as a new decided effect, resolve `compensated`. */
  async function compensate(
    r: EffectRecord,
    subject: RecoveringEffect,
    causes: readonly RecordRef[],
    request: RecoveryRequest,
    options?: CallOptions,
  ): Promise<string | undefined> {
    const helper = request.actions.compensation?.(subject);
    if (!helper) {
      return (await surface(r, causes, options)) ?? "compensation_unavailable";
    }
    if (!r.settled) {
      const settled = code(await settle(r.effect, unknownOf(r), options, causes));
      if (settled) {
        return settled;
      }
    }
    const ran = await runEffect(
      { ...helper.proposal, parent: r.effect } as EffectProposal,
      request.context,
      (permit) => helper.run(permit, options),
      options,
    );
    if (!ran.ok || ran.value.outcome.kind !== "ok") {
      return "compensation_failed";
    }
    return code(
      await resolve(r.effect, { resolution: "compensated", by: "compensation" }, options, causes),
    );
  }

  /** R3 §4.2 step 4: the declared probe, an `observe` helper effect. Only a read-your-writes `not_applied` is determinate; anything else falls back. */
  async function probe(
    r: EffectRecord,
    subject: RecoveringEffect,
    causes: readonly RecordRef[],
    request: RecoveryRequest,
    options?: CallOptions,
  ): Promise<string | undefined> {
    const helper = request.actions.probe?.(subject);
    let verdict: ProbeVerdict | undefined;
    if (helper) {
      const ran = await runEffect(
        { ...helper.proposal, parent: r.effect } as EffectProposal,
        request.context,
        async (permit) => {
          const answer = await helper.run(permit, options);
          verdict = answer.verdict;
          return answer.outcome;
        },
        options,
      );
      if (
        !ran.ok ||
        (verdict?.verdict === "not_applied" && helper.consistency !== "read-your-writes")
      ) {
        verdict = undefined;
      }
    }
    if (verdict?.verdict === "applied") {
      return r.settled
        ? code(await resolve(r.effect, { resolution: "applied", by: "probe" }, options, causes))
        : code(await settle(r.effect, verdict.outcome, options, causes));
    }
    if (verdict?.verdict === "not_applied") {
      return r.settled
        ? code(await resolve(r.effect, { resolution: "not_applied", by: "probe" }, options, causes))
        : reattempt(
            r,
            "settle",
            causes,
            recovering(subject, "redispatch", request, options),
            options,
          );
    }
    if (subject.intent.delivery.recovery.fallback === "compensate") {
      return compensate(r, subject, causes, request, options);
    }
    return (await surface(r, causes, options)) ?? "probe_indeterminate";
  }

  /**
   * A permitted effect that never dispatched: its first attempt after revalidation, or `abandoned`
   * with why (REQ-RUN-307, -309): a denied re-check, which includes a call presented with other
   * arguments than its recorded digest (T41), or a cancel.
   */
  async function resume(
    r: EffectRecord,
    subject: RecoveringEffect,
    causes: readonly RecordRef[],
    request: RecoveryRequest,
    options?: CallOptions,
  ): Promise<string | undefined> {
    const why = await reattempt(
      r,
      "settle",
      causes,
      recovering(subject, "resume", request, options),
      options,
    );
    if (
      (why !== "recheck_denied" && why !== "cancelled" && why !== "digest_mismatch") ||
      r.settled ||
      r.markers.length > 0
    ) {
      return why;
    }
    const reason = why === "cancelled" ? "cancelled" : "recheck_denied";
    return (
      code(
        await settle(
          r.effect,
          { kind: "abandoned", tool: subject.intent.tool.id, reason } as EffectOutcome,
          options,
        ),
      ) ?? why
    );
  }

  /** Step 4 for one effect: the table's action under the stop-evidence requirement, and its report row. */
  async function act(
    r: EffectRecord,
    stop: StopState,
    request: RecoveryRequest,
    options?: CallOptions,
  ): Promise<Row | undefined> {
    const intent = r.intent;
    if (!intent) {
      return undefined;
    }
    const found = stateOf(r, false);
    const cls = intent.delivery.class;
    const subject: RecoveringEffect = {
      effect: r.effect,
      intent,
      attempt: r.markers.at(-1)?.attempt ?? 0,
    };
    const causes = atMostOnce(cls) && stop.kind === "confirmed" ? stop.evidence.proof : [];
    let action: RecoveryAction = recoveryAction(found, cls, intent.delivery.recovery);
    let reason: string | undefined;
    if (needsStop(action, cls) && stop.kind !== "confirmed") {
      [action, reason] = ["quarantine", stop.reason];
    } else if (action === "dispatch") {
      reason = await resume(r, subject, causes, request, options);
    } else if (action === "recompute" || action === "reexecute") {
      reason = await reattempt(
        r,
        r.settled ? "resolve" : "settle",
        causes,
        recovering(subject, "redispatch", request, options),
        options,
      );
    } else if (action === "probe") {
      reason = await probe(r, subject, causes, request, options);
    } else if (action === "compensate") {
      reason = await compensate(r, subject, causes, request, options);
    } else if (action === "surface") {
      reason = await surface(r, causes, options);
    }
    return {
      effect: r.effect,
      tool: intent.tool.id,
      class: cls,
      key: intent.delivery.key,
      found,
      action,
      state: stateOf(r, false),
      attempts: new Set(r.markers.map((m) => m.attempt)).size,
      ...(reason ? { reason } : {}),
    } as Row;
  }

  async function recover(
    request: RecoveryRequest,
    options?: CallOptions,
  ): Promise<Result<RecoveryReport, Refusal>> {
    const stop0 = halted();
    if (stop0) {
      return stop0;
    }
    callSignal(options)?.throwIfAborted();
    // A terminal subject is never recovered (REQ-ARCH-802); its head says so without folding before the fence.
    if (!terminal) {
      const h = await reader.head(run, options);
      const last =
        h.kind === "committed"
          ? await reader.get({ run, seq: h.seq, hash: h.hash }, options)
          : undefined;
      if (last && TERMINAL_KINDS.includes(last.kind)) {
        terminal = { stream: last.stream, seq: last.seq, hash: last.hash } as RecordRef;
      }
    }
    const end = ended();
    if (end) {
      return end;
    }
    if (!deps.revalidator) {
      return no(
        "revalidator_missing",
        "recovery regains current authority only through the injected revalidate seam",
      );
    }
    const t = request?.takeover;
    // 1. Acquire: the gate's writer holds the run at the fence its takeover raised, and the lease is held.
    if (t?.fence !== writer.fence.fence) {
      return no(
        "takeover_mismatch",
        "recovery runs under the writer at the fence its takeover raised",
      );
    }
    const status = await lease.renew(options);
    if (status.kind !== "held") {
      return (
        halted() ??
        no(
          status.kind === "lost" && status.why === "superseded"
            ? "superseded"
            : "ledger_unavailable",
          "the takeover's lease is not held",
        )
      );
    }
    const steps: RecoveryReport["steps"][number][] = ["acquire"];
    // 2. Fence compute, before any in-doubt effect is touched (REQ-RUN-333).
    const stop = await fenceCompute(t, request.placements, options);
    steps.push("fence");
    // The request's guard runs between the fence and the fold: the resumer's crash-loop guard parks the run here (T41).
    if (request.guard && !(await request.guard(options))) {
      return ok({
        run,
        steps,
        takeover: { fence: t.fence, previousFence: t.previousFence, reason: t.reason },
        stop,
        effects: [],
        interrupted: [],
        unknown: [],
        held: [],
        successClosure: "refused",
        halted: "guard",
      } as RecoveryReport);
    }
    // 3. Fold from committed facts only, after the fence.
    table.clear();
    ready = undefined;
    await load(options);
    steps.push("fold");
    // 4. Act per effect state, by ordinal (R3 §6.2 step 3); helper effects begun here are not acted on again.
    const rows: Row[] = [];
    const interrupted: RecoveryReport["interrupted"][number][] = [];
    for (const r of [...table.values()].sort((a, b) => a.effect - b.effect)) {
      const h = halted();
      if (h) {
        return h;
      }
      if (r.intent && stateOf(r, false) === "in_doubt") {
        interrupted.push({
          effect: r.effect,
          tool: r.intent.tool.id,
          attempt: r.markers.at(-1)?.attempt,
          key: r.intent.delivery.key,
        } as RecoveryReport["interrupted"][number]);
      }
      const row = await act(r, stop, request, options);
      if (row) {
        rows.push(row);
      }
    }
    steps.push("act");
    // 5. Report: what is left uncertain keeps its reservation held, and no success closure is admissible while it is (REQ-SEC-717).
    const uncertain = rows.filter(
      (row) => row.state === "in_doubt" || row.state === "settled_unknown",
    );
    const unknown = uncertain.map((row) => {
      const policy = table.get(row.effect)?.intent?.delivery.recovery.onUnknown ?? "surface";
      return {
        effect: row.effect,
        policy,
        ...(policy === "ask" ? { refused: "ask_unsupported" } : {}),
      };
    });
    const held: RecoveryReport["held"][number][] = [];
    for (const row of uncertain) {
      const refs = table.get(row.effect)?.refs ?? [];
      const h =
        deps.reservations && refs.length > 0
          ? await deps.reservations
              .hold({ run, ordinal: row.effect } as never, refs.slice(-4), options)
              .catch(() => undefined)
          : undefined;
      if (h?.ok) {
        held.push(row.effect);
      }
    }
    steps.push("report");
    return ok({
      run,
      steps,
      takeover: { fence: t.fence, previousFence: t.previousFence, reason: t.reason },
      stop,
      effects: rows,
      interrupted,
      unknown,
      held,
      ...(unknown.some((u) => u.policy === "fail")
        ? { end: { kind: "failed", reason: "unresolved_effects" } }
        : {}),
      successClosure: uncertain.length > 0 ? "refused" : "admissible",
    } as RecoveryReport);
  }
  /**
   * The closing group (REQ-RUN-342; R3 §6.1): what the run leaves open is settled and listed before
   * its terminal event, in the same group, so a reader never interprets an absent outcome. A
   * still-dispatched effect settles `unknown{run_closed}`, a never-dispatched one `abandoned{run_ended}`,
   * and every `unknown` nobody resolved (these included) resolves `unresolved` by `run_close`. `write`
   * commits it; what `write` throws passes through, and the run is then not closed. Where the gate has
   * stopped, or the run is terminal or closing already, `write` is given `group` alone.
   */
  async function closeOver<T>(
    group: readonly EventDraft[],
    write: (all: readonly EventDraft[]) => Promise<T>,
    options?: CallOptions,
  ): Promise<{ readonly written: T; readonly closed: readonly number[] }> {
    const shut = () => stopped !== undefined || ended() !== undefined;
    if (!shut()) {
      await load(options);
      await flush(options);
    }
    if (shut()) {
      return { written: await write(group), closed: [] };
    }
    closing = true;
    try {
      // A group already sent is folded first, so none of its effects settles twice; none is sent after it.
      await Promise.all(sent);
      const { drafts, closed } = leftOpen();
      const all = [...drafts, ...group];
      const written = await write(all);
      for (const d of all) {
        foldEvent(table, d as never);
      }
      const head = writer.head as { readonly seq: number; readonly hash: string };
      terminal = { stream: { kind: "run", ref: run }, seq: head.seq, hash: head.hash } as RecordRef;
      stopAttempts("subject_terminal", "the run closed; its attempts stop");
      return { written, closed };
    } finally {
      closing = false;
    }
  }
  /** The records that settle and list what the fold holds open, by ordinal, and the effects they close. */
  function leftOpen() {
    const drafts: EventDraft[] = [];
    const closed: number[] = [];
    for (const r of [...table.values()].sort((a, b) => a.effect - b.effect)) {
      if (!r.intent || r.resolved) {
        continue;
      }
      const tool = r.intent.tool.id as EffectOutcome["tool"];
      const last = r.markers.at(-1);
      if (!r.settled && !last) {
        drafts.push(
          settledDraft(r.effect, { kind: "abandoned", tool, reason: "run_ended" }, "mediated"),
        );
      } else if (!r.settled && last) {
        drafts.push(
          settledDraft(
            r.effect,
            { kind: "unknown", tool, reason: "run_closed" },
            last.fence < writer.fence.fence ? "reconstructed" : "mediated",
            last.attempt,
          ),
        );
      } else if (r.settled?.outcome.kind !== "unknown") {
        continue;
      }
      if (r.settled || last) {
        drafts.push(resolvedDraft(r.effect, { resolution: "unresolved", by: "run_close" }));
      }
      closed.push(r.effect);
    }
    return { drafts, closed };
  }
  async function close(
    group: readonly EventDraft[],
    options?: CallOptions,
  ): Promise<Result<readonly EffectView[], Refusal>> {
    const stop = halted();
    if (stop) {
      return stop;
    }
    callSignal(options)?.throwIfAborted();
    await load(options);
    const end = ended();
    if (end) {
      return end;
    }
    const kinds = (group ?? []).map((d) => String(d?.kind));
    if (
      kinds.length === 0 ||
      !TERMINAL_KINDS.includes(kinds.at(-1) as string) ||
      kinds.slice(0, -1).some((k) => TERMINAL_KINDS.includes(k) || k.startsWith("effects."))
    ) {
      return no(
        "terminal_invalid",
        "the closing group ends with the run's one terminal event, and the gate alone writes effects records",
      );
    }
    try {
      const { closed } = await closeOver(group, (all) => writer.append(all, options), options);
      return ok(closed.map((e) => view(table.get(e) as EffectRecord)));
    } catch (e) {
      return unwritten(e);
    }
  }

  const gate: EffectGate = {
    begin: (proposal, context, options) =>
      decideAndCommit(proposal, context, { ...options, deferPure: false }),
    dispatch,
    wave,
    settle: (effect, outcome, options) => settle(effect, outcome, options),
    resolve: (effect, resolution, options) => resolve(effect, resolution, options),
    run: runEffect,
    recover,
    answer,
    close,
    async view(effect, options) {
      await load(options);
      const r = table.get(effect);
      return r?.intent
        ? ok(view(r))
        : no("effect_unknown", "no committed intent of this run has that ordinal");
    },
    get stopped() {
      return stopped;
    },
  };
  SPILL_SETTLES.set(gate, (effect, outcome, spill, options) =>
    settle(effect, outcome, options, undefined, spill),
  );
  PREVIEW_BEGINS.set(gate, (proposal, context, toolCallId, options) =>
    decideAndCommit(proposal, context, { ...options, deferPure: false }, { toolCallId }),
  );
  CLOSES.set(gate, async (group, write) => (await closeOver(group, write)).written);
  return gate;
}

/** Each gate's settle with its call's spill bindings, by gate: no member of `EffectGate` carries them (ADR-304). */
const SPILL_SETTLES = new WeakMap<
  EffectGate,
  (
    effect: number,
    outcome: EffectOutcome,
    spill: readonly HandleBinding[],
    options?: CallOptions,
  ) => Promise<Result<EffectView, Refusal>>
>();
/** Each gate's begin at the intent's revision 2, by gate: no member of `EffectGate` carries it (ADR-358). */
const PREVIEW_BEGINS = new WeakMap<
  EffectGate,
  (
    proposal: EffectProposal,
    context: DecisionContext,
    toolCallId: string,
    options?: CallOptions & { readonly immediate?: boolean },
  ) => Promise<Result<EffectTicket, Refusal>>
>();
type Close = <T>(
  group: readonly EventDraft[],
  write: (all: readonly EventDraft[]) => Promise<T>,
) => Promise<T>;
/** Each gate's close over a caller's own append, by gate: no member of `EffectGate` carries it (ADR-458). */
const CLOSES = new WeakMap<EffectGate, Close>();
/**
 * Closes `gate`'s run through the caller's own append (REQ-RUN-342; ADR-458), for a caller that ends the
 * run itself. `write` is given `group`, which ends with the run's terminal event, after the records that
 * settle and list what the run leaves open, as `gate.close` orders them, to commit as one group. A settle
 * already sent is folded first, so none is written twice; one that comes later is refused
 * `subject_terminal`. What `write` throws passes through unchanged and closes nothing. Where the gate has
 * stopped, or its run is terminal or closing already, `write` is given `group` alone. A gate this package
 * did not build is refused `gate_unknown`, thrown before `write` is called.
 */
export async function closeWith<T>(
  gate: EffectGate,
  group: readonly EventDraft[],
  write: (all: readonly EventDraft[]) => Promise<T>,
): Promise<T> {
  const close = CLOSES.get(gate);
  if (!close) {
    throw new RefusedError(
      PART,
      refusal("gate_unknown", "a run closes only through a gate effects built", ["gate"]),
    );
  }
  return close(group, write);
}
/**
 * Begins `proposal`'s effect on `gate` as `gate.begin` does, with its intent at revision 2: the
 * proposal's stored preview and the model's tool-call id in `surface` (D-T68-5; D-T94n.2a-1; ADR-358).
 * A gate this package did not build has no such begin and is refused `gate_unknown`, appending nothing.
 */
export async function beginWithPreview(
  gate: EffectGate,
  proposal: EffectProposal,
  context: DecisionContext,
  toolCallId: string,
  options?: CallOptions & { readonly immediate?: boolean },
): Promise<Result<EffectTicket, Refusal>> {
  const begin = PREVIEW_BEGINS.get(gate);
  return begin
    ? begin(proposal, context, toolCallId, options)
    : err(
        refusal("gate_unknown", "a revision-2 intent begins only on a gate effects built", [
          "gate",
        ]),
      );
}
/**
 * Settles `effect` on `gate` with the handles its output spilled to (D-T69-5; ADR-304): the settle is
 * written at revision 2 with the bindings inline, so each commits in its settle's group; with none, it
 * is `gate.settle`. A gate this package did not build has no spill settle and is refused `gate_unknown`.
 */
export async function settleWithSpill(
  gate: EffectGate,
  effect: number,
  outcome: EffectOutcome,
  spill: readonly HandleBinding[],
  options?: CallOptions,
): Promise<Result<EffectView, Refusal>> {
  if (spill.length === 0) {
    return gate.settle(effect, outcome, options);
  }
  const settle = SPILL_SETTLES.get(gate);
  return settle
    ? settle(effect, outcome, spill, options)
    : err(refusal("gate_unknown", "a spill settles only on a gate effects built", ["gate"]));
}
