/**
 * The `EffectGate` seam (SD-068, SD-196; ADR-153, ADR-154; spec §5.2; R3 §3.3–§3.4, §5.4, §5.7),
 * C0 slice: declared here over the generated records it carries; `effects` implements it, and the
 * kernel and a hand-rolled loop receive it injected (`RunEnv.effects`). It is the one path from a
 * proposed tool call to a durable effect: the intent commits with its decision before any dispatch,
 * each attempt's marker is durable before its external action, and an outcome is visible only once
 * its settle has committed. `recover` (the in-doubt procedure) is T39's; `accept` and
 * `inputRequired` are C1.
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
  EffectOutcome,
  EffectProposal,
  EffectResolution,
  EffectTicket,
  EffectView,
  EventDraft,
  Instant,
  ProposedEffect,
  Refusal,
  WriterFence,
} from "../generated/types.js";

/**
 * The authority side's drafts of one decision: `authority.decision.recorded`, and for an `ask` its
 * approval request. The gate commits them in the decide group with the intent, each appended under
 * its own kind owner's producer (ADR-103); it never writes an authority body itself.
 */
export type DecisionDrafts = (decision: Decision, effect: ProposedEffect, context: DecisionContext) => readonly EventDraft[];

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
  stageC(marker: MarkerSlot, options?: CallOptions): Promise<Result<readonly EventDraft[], Refusal>>;
}

/** The re-check of a previously approved call at dispatch (REQ-POS-806): its authorization, and the input as presented now. */
export interface EffectRecheck {
  readonly authorization: Authorization;
  /** The presented arguments, their keyed digest, and the tool's input schema (JSON Schema 2020-12). */
  readonly input: { readonly value: unknown; readonly digest: ContentDigest; readonly schema: unknown };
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

export interface EffectGate {
  /** CG-1: assigns the ordinal, asks the decision point, and commits the intent with its decision (a deny settles in that group). */
  begin(proposal: EffectProposal, context: DecisionContext, options?: CallOptions & { readonly immediate?: boolean }): Promise<Result<EffectTicket, Refusal>>;
  /** CG-2: after the lease and cancellation re-checks, commits the attempt's marker and hands out its permit. */
  dispatch(ticket: EffectTicket, preparation?: EffectPreparation, options?: CallOptions): Promise<Result<DispatchPermit, Refusal>>;
  /** CG-4: the effect's one settle; its outcome is visible once this resolves. */
  settle(effect: number, outcome: EffectOutcome, options?: CallOptions): Promise<Result<EffectView, Refusal>>;
  /** CG-5: the one resolution of a settled `unknown`. */
  resolve(effect: number, resolution: EffectResolution, options?: CallOptions): Promise<Result<EffectView, Refusal>>;
  /** `begin`, `dispatch`, the executor and `settle`; a `pure` effect that completes before any other is intended commits in one group (CG-6). */
  run(proposal: EffectProposal, context: DecisionContext, exec: (permit: DispatchPermit) => Promise<EffectOutcome>, options?: CallOptions): Promise<Result<EffectView, Refusal>>;
  /** The fold's view of one effect, from committed facts only. */
  view(effect: number, options?: CallOptions): Promise<Result<EffectView, Refusal>>;
  /** Why the gate stopped driving the run after its lease was lost; it appends nothing more. */
  readonly stopped: Extract<DriverStop, "superseded" | "ledger_unavailable"> | undefined;
}
