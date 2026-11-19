/**
 * The `EffectGate` seam (SD-068, SD-196; ADR-153, ADR-154; spec §5.2; R3 §3.3–§3.4, §5.4, §5.7),
 * C0 slice: declared here over the generated records it carries; `effects` implements it, and the
 * kernel and a hand-rolled loop receive it injected (`RunEnv.effects`). It is the one path from a
 * proposed tool call to a durable effect: the intent commits with its decision before any dispatch,
 * each attempt's marker is durable before its external action, and an outcome is visible only once
 * its settle has committed. `recover` is the one in-doubt procedure after a takeover (SD-072; T39;
 * ADR-159); `wave` re-reads cancellation before each wave of markers and `close` writes the closing
 * group (T40; ADR-160); `accept` and `inputRequired` are C1.
 */
import type { CallOptions } from "../cancellation.js";
import type { Result } from "../result.js";
import type {
  Authorization,
  ContentDigest,
  ContentRef,
  Decision,
  DecisionContext,
  Digest,
  DriverStop,
  EffectIntendedBody,
  EffectOutcome,
  EffectProposal,
  EffectRef,
  EffectResolution,
  EffectTicket,
  EffectView,
  EventDraft,
  FenceTarget,
  Instant,
  OperationReceipt,
  ProposedEffect,
  RecordRef,
  RecoveryReport,
  Refusal,
  RunResumedBody,
  WriterFence,
} from "../generated/types.js";

/**
 * The authority side's drafts of one decision: `authority.decision.recorded`, and for an `ask` its
 * approval request. The gate commits them in the decide group with the intent, each appended under
 * its own kind owner's producer (ADR-103); it never writes an authority body itself.
 */
export type DecisionDrafts = (
  decision: Decision,
  effect: ProposedEffect,
  context: DecisionContext,
) => readonly EventDraft[];

/** One attempt's marker as the stage-C hook sees it, before it commits. */
export interface MarkerSlot {
  readonly effect: number;
  readonly attempt: number;
  readonly fence: WriterFence;
  readonly key: Digest;
}
/**
 * The marker-transaction hook (SD-196; ADR-06): approval stage C's drafts (the current decision and
 * the use receipt) commit in the same group as the dispatch marker, so both commit or neither does.
 * A refusal, a throw or a failed append writes neither, and the attempt is never dispatched.
 */
export interface MarkerHook {
  stageC(
    marker: MarkerSlot,
    options?: CallOptions,
  ): Promise<Result<readonly EventDraft[], Refusal>>;
}

/** The re-check of a previously approved call at dispatch (REQ-POS-806): its authorization, and the input as presented now. */
export interface EffectRecheck {
  readonly authorization: Authorization;
  /** The presented arguments, their keyed digest, and the tool's input schema (JSON Schema 2020-12). */
  readonly input: {
    readonly value: unknown;
    readonly digest: ContentDigest;
    readonly schema: unknown;
  };
}

/** What a dispatch prepared: the precondition read, an edit's pre-image already captured as content, the re-check and the stage-C hook. */
export interface EffectPreparation {
  readonly precondition?: { readonly pre: Digest; readonly post?: Digest };
  readonly preimage?: ContentRef;
  readonly recheck?: EffectRecheck;
  readonly hook?: MarkerHook;
}

/** One attempt's permission to act, handed out only after its marker is durable. */
export interface DispatchPermit {
  readonly effect: number;
  readonly attempt: number;
  /** The effect's idempotency key, the same across attempts and takeovers: a tool in `key` mode forwards it. */
  readonly key: Digest;
  readonly fence: WriterFence;
  readonly deadline: Instant;
  /** Aborted on the run's cancellation or a lost lease: the cooperative stop. */
  readonly signal: AbortSignal;
  /** Aborted a grace period after `signal` while the attempt has not returned: the hard stop. */
  readonly kill: AbortSignal;
  readonly precondition?: { readonly pre: Digest; readonly post?: Digest };
}

/** One effect as recovery acts on it: its ordinal, its committed intent, and its last durable attempt (0 when none). */
export interface RecoveringEffect {
  readonly effect: number;
  readonly intent: EffectIntendedBody;
  readonly attempt: number;
}
/** A helper effect recovery runs as a new decided effect (a probe or a compensation): its proposal and its executor. */
export interface HelperEffect<V> {
  readonly proposal: EffectProposal;
  run(permit: DispatchPermit, options?: CallOptions): Promise<V>;
}
/** A probe's answer about the probed attempt; `applied` carries the outcome the effect settles with. */
export type ProbeVerdict =
  | { readonly verdict: "applied"; readonly outcome: EffectOutcome }
  | { readonly verdict: "not_applied" | "indeterminate" };
/** A declared probe, an `observe` helper: its own outcome and its verdict. An `eventual` probe's `not_applied` counts as `indeterminate`. */
export interface ProbeAction extends HelperEffect<{
  readonly outcome: EffectOutcome;
  readonly verdict: ProbeVerdict;
}> {
  readonly consistency: "read-your-writes" | "eventual";
}
/** What the caller supplies for the effects recovery acts on, from each effect's durable proposing step. */
export interface RecoveryActions {
  /**
   * The effect as the caller presents it again, from its durable proposing step: recovery keeps the
   * recorded identity and class, and refuses the attempt `digest_mismatch` when the presented
   * arguments' digest differs from the intent's (REQ-RUN-308).
   */
  propose(effect: RecoveringEffect): ProposedEffect;
  /** One new attempt (a recompute, a re-execution or a re-dispatch) under its permit, which carries the effect's stable key and the first marker's precondition. */
  execute(
    effect: RecoveringEffect,
    permit: DispatchPermit,
    options?: CallOptions,
  ): Promise<EffectOutcome>;
  /** The effect's declared probe, an `observe` helper effect. */
  probe?(effect: RecoveringEffect): ProbeAction | undefined;
  /** The effect's absence-safe compensation, a new decided effect. */
  compensation?(effect: RecoveringEffect): HelperEffect<EffectOutcome> | undefined;
}
/** Keeps one effect's unknown-delivery reservation held for reconciliation: there is no release, refund or success path here (REQ-SEC-717). */
export interface ReservationHold {
  hold(
    effect: EffectRef,
    evidence: readonly RecordRef[],
    options?: CallOptions,
  ): Promise<Result<void, Refusal>>;
}
/** One recovery's inputs: the takeover it follows, the placements its fence stops, the current decision context and the actions. */
export interface RecoveryRequest {
  /** The `ledger.run.resumed` body `Ledger.acquire` committed (`LeasedRun.resumed`); the gate's writer holds its fence. */
  readonly takeover: RunResumedBody;
  readonly placements: FenceTarget["placements"];
  readonly context: DecisionContext;
  readonly actions: RecoveryActions;
  /** The delivery receipt of the wake or handoff that started this recovery: request acceptance only, never evidence that an effect applied (REQ-RUN-608). */
  readonly receipt?: OperationReceipt;
  /**
   * Called once after the compute fence and before the fold: `false` stops recovery there, with no
   * effect acted on and the report `halted: 'guard'`. The resumer's crash-loop guard parks the run
   * here (REQ-RUN-400's order; REQ-RUN-406; T41).
   */
  guard?(options?: CallOptions): Promise<boolean>;
}

export interface EffectGate {
  /** CG-1: assigns the ordinal, asks the decision point, and commits the intent with its decision (a deny settles in that group). */
  begin(
    proposal: EffectProposal,
    context: DecisionContext,
    options?: CallOptions & { readonly immediate?: boolean },
  ): Promise<Result<EffectTicket, Refusal>>;
  /** CG-2: after the lease and cancellation re-checks, commits the attempt's marker and hands out its permit; a wave of one. */
  dispatch(
    ticket: EffectTicket,
    preparation?: EffectPreparation,
    options?: CallOptions,
  ): Promise<Result<DispatchPermit, Refusal>>;
  /**
   * One wave of dispatch markers (REQ-RUN-335; a K3 batch): each entry is prepared as `dispatch`
   * prepares it, the run's cancellation is re-read once after every wait, and the wave's markers
   * commit as one group. A pending cancel settles every prepared effect of the wave
   * `abandoned{cancelled}` in one group instead, with no marker and no permit. One result per entry,
   * in order.
   */
  wave(
    entries: readonly { readonly ticket: EffectTicket; readonly preparation?: EffectPreparation }[],
    options?: CallOptions,
  ): Promise<Result<readonly Result<DispatchPermit, Refusal>[], Refusal>>;
  /** CG-4: the effect's one settle; its outcome is visible once this resolves. */
  settle(
    effect: number,
    outcome: EffectOutcome,
    options?: CallOptions,
  ): Promise<Result<EffectView, Refusal>>;
  /** CG-5: the one resolution of a settled `unknown`. */
  resolve(
    effect: number,
    resolution: EffectResolution,
    options?: CallOptions,
  ): Promise<Result<EffectView, Refusal>>;
  /**
   * `begin`, `dispatch`, the executor and `settle`; a `pure` effect that completes before any other is
   * intended commits in one group (CG-6). `prepare` reads the preparation between the decide group
   * and the marker, which then never folds. An `idempotent` effect whose cooperative stop went
   * unacknowledged is re-executed here as attempt n+1, under its own key or the first marker's
   * precondition, and settles with that attempt's outcome, never handed to the model (REQ-RUN-317).
   */
  run(
    proposal: EffectProposal,
    context: DecisionContext,
    exec: (permit: DispatchPermit) => Promise<EffectOutcome>,
    options?: CallOptions & {
      readonly prepare?: (ticket: EffectTicket) => Promise<EffectPreparation>;
    },
  ): Promise<Result<EffectView, Refusal>>;
  /**
   * The in-doubt procedure (REQ-RUN-340): confirm the takeover's lease, fence the previous holder's
   * compute, refold, act on each effect per its recorded plan and the action table, then report. An
   * at-most-once effect is probed, compensated or re-dispatched only after recorded stop evidence.
   */
  recover(
    request: RecoveryRequest,
    options?: CallOptions,
  ): Promise<Result<RecoveryReport, Refusal>>;
  /**
   * Resolves a `pending_approval` effect from the run's own record (REQ-POS-805; T42): from any
   * surface, after any process loss, with no client-carried history. Current authority comes only
   * from the revalidate seam over the recorded approval (`ask` keeps it pending, `deny` settles it
   * `denied`); a `permit` dispatches it under the recorded arguments, which the call presented again
   * must match, and settles it. At or past the recorded deadline it takes the typed default deny.
   */
  answer(
    effect: number,
    request: Pick<RecoveryRequest, "context" | "actions">,
    options?: CallOptions,
  ): Promise<Result<EffectView, Refusal>>;
  /**
   * The closing group (REQ-RUN-342): every still-dispatched effect settles `unknown{run_closed}`, every
   * never-dispatched one `abandoned{run_ended}`, and every `unknown` nobody resolved resolves
   * `unresolved` with `by: 'run_close'`, committed with `terminal`, the run's terminal event, last in
   * the same group. Resolves with the views of the effects it closed. Afterwards the gate writes
   * nothing more to the run: a reconciliation goes to the subject's recovery stream (REQ-ARCH-802).
   */
  close(
    terminal: readonly EventDraft[],
    options?: CallOptions,
  ): Promise<Result<readonly EffectView[], Refusal>>;
  /** The fold's view of one effect, from committed facts only. */
  view(effect: number, options?: CallOptions): Promise<Result<EffectView, Refusal>>;
  /** Why the gate stopped driving the run after its lease was lost; it appends nothing more. */
  readonly stopped: Extract<DriverStop, "superseded" | "ledger_unavailable"> | undefined;
}
