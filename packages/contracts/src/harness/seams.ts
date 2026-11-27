/**
 * The participation and context-control seams (SD-039, SD-041; ADR-063, ADR-066; spec §4.1; A3
 * §5.2, K1 §3.3, X1 §8 and §11.2, U1 §3.5), C0 slices, declared over the generated types of the
 * records they carry. A `Participant` fills a run's harness slot; its engine ports are the run
 * environment it is given and the handle it returns. `ContextControl` is the injected trusted host
 * port for X1's C0 replace and refresh edits; rewind and omit are its C1 extension. A
 * `ControlStrategy` is pure data plus pure functions over the strategy records (SD-042; ADR-071).
 * The `CompletionGate` is the one verification port a run's finish passes (SD-140; ADR-282; K6
 * §4.2): `verify` implements it and a loop receives it injected.
 */
import type { CallOptions, CommonCallOptions } from "../cancellation.js";
import type { DecisionPoint } from "../authority/seams.js";
import type { Spawner } from "../coordination/seams.js";
import type { ExecHandle } from "../compute/seams.js";
import type {
  ContextEdit,
  ContextEditReceipt,
  ContentRef,
  ContextPosition,
  ControlOutcome,
  Digest,
  Directive,
  EventDraft,
  EventEnvelope,
  EventSeq,
  Observation,
  OperationReceipt,
  OperationRef,
  OutcomeRecord,
  PrincipalInput,
  Refusal,
  RunRef,
  RunSpec,
  StrategyContext,
  StrategyDeclaration,
  TerminalOutcome,
} from "../generated/types.js";
import type { ModelClient } from "../model/seams.js";
import type { BudgetMeter } from "../run/budget.js";
import type { EffectGate } from "../run/effects.js";
import type { EventSink } from "../run/seams.js";
import type { Result } from "../result.js";
import type { EventStream } from "../streams.js";

/**
 * The seams a participant runs over, injected and never looked up: the sink, the one decision
 * point and the budget always; the model, the exec handle and the spawner when the run uses them.
 * The effect gate joins when its seam lands (D-T12-4).
 */
export interface RunEnv {
  readonly sink: EventSink;
  readonly decide: DecisionPoint;
  readonly budget: BudgetMeter;
  readonly model?: ModelClient;
  readonly exec?: ExecHandle;
  readonly spawn?: Spawner;
  /** The run's effect gate (SD-068): every tool call that passes intake becomes a durable effect through it. */
  readonly effects?: EffectGate;
}

/** A started run, as its host holds it: principal input, cancellation, the committed events then live deltas, and its one terminal outcome. */
export interface RunHandle {
  readonly run: RunRef;
  /** Settles with the run's terminal outcome; it never rejects for a run-level reason, which is an outcome. */
  readonly done: Promise<TerminalOutcome>;
  send(
    input: PrincipalInput,
    operation: OperationRef,
    options?: CommonCallOptions & { readonly whenBusy?: "steer" | "follow_up" },
  ): Promise<ControlOutcome>;
  cancel(
    reason: string,
    by: "principal" | "parent" | "operator",
    options?: CommonCallOptions,
  ): Promise<void>;
  events(after?: EventSeq, options?: CommonCallOptions): EventStream<EventEnvelope>;
}

/** Whatever fills the harness slot of a run. Its class is declared, never inferred; harness state is rebuilt from Run-plane facts. */
export interface Participant {
  readonly participantClass: "native" | "hosted";
  start(spec: RunSpec, env: RunEnv): RunHandle;
  resume(run: RunRef, env: RunEnv): RunHandle;
}

/** The C0 subset of X1's context-control port: replace and refresh always, rewind and omit never at C0. */
export interface ContextControl {
  capabilities(): {
    readonly replace: true;
    readonly refreshPrefix: true;
    readonly rewind: false;
    readonly omit: false;
  };
  /** One atomic commit of the edit, its epoch and its receipt; an expected-head mismatch refuses. */
  apply(
    operation: OperationRef,
    at: ContextPosition,
    edit: ContextEdit,
    options?: CommonCallOptions,
  ): Promise<
    | {
        readonly kind: "accepted";
        readonly receipt: OperationReceipt;
        readonly edit: ContextEditReceipt;
      }
    | Exclude<ControlOutcome, { readonly kind: "accepted" }>
  >;
}

/**
 * A control strategy (K1 §4.3): its declared data, and three pure functions over typed facts. `decide`
 * is deterministic and total, never throwing; `reduce` folds ledger facts, so resume is a refold.
 */
export interface ControlStrategy<S> extends StrategyDeclaration {
  init(context: StrategyContext): S;
  decide(state: S, observation: Observation): Directive;
  reduce(state: S, fact: EventEnvelope): S;
}

/**
 * A run's proposed finish (K6 §4.2; REQ-KRN-613): a finish candidate, never a completion, until its
 * gate allows it. `result` is the run's valid final output as submitted, never repaired (K3 FO-10).
 */
export interface FinishCandidate {
  readonly run: RunRef;
  readonly reason: Extract<Directive, { readonly kind: "finish" }>["reason"];
  readonly result?: ContentRef;
  /** The run's committed head when it proposed the finish: the frontier its verdicts bind. */
  readonly head: EventSeq;
}
/**
 * What an `allow` binds (K6 §4.2; REQ-KRN-612): the run, the task contract's identity, the
 * candidate's head and the workspace snapshot the required predicate was demonstrated on, under one
 * digest. Terminal admission presents it back to the gate's `admit`.
 */
export interface CompletionToken {
  readonly run: RunRef;
  readonly task: Digest;
  readonly head: EventSeq;
  readonly snapshot: Digest;
  readonly digest: Digest;
}
/**
 * The gate's answer to one candidate, as a value (K6 §4.1, §4.4). `feedback` is the validators'
 * outcomes, T5's shared record, for the strategy's next observation; `drafts` are the verdict
 * records the caller commits before it acts on the decision. Only `allow` lets a run complete, with
 * its `verification` for the terminal; `retry` keeps the candidate and the run active for a repair
 * round; `escalate` asks the principal; `block` ends the run failed; `exhausted` ends it with the
 * budget ceiling's own exit when the ceiling removed a required verifier (REQ-SCOPE-311).
 */
export type CompletionDecision =
  | {
      readonly kind: "allow";
      readonly verification: Extract<
        TerminalOutcome,
        { readonly kind: "completed" }
      >["verification"];
      readonly token: CompletionToken;
      readonly feedback: readonly OutcomeRecord[];
      readonly drafts: readonly EventDraft[];
    }
  | {
      readonly kind: "retry";
      /** The validation round just run, counting the initial one, and the task contract's `maxRounds`. */
      readonly round: number;
      readonly rounds: number;
      readonly feedback: readonly OutcomeRecord[];
      readonly drafts: readonly EventDraft[];
    }
  | {
      readonly kind: "escalate";
      readonly feedback: readonly OutcomeRecord[];
      readonly drafts: readonly EventDraft[];
    }
  | {
      readonly kind: "block";
      readonly reason: "verification_failed" | "verification_unavailable";
      readonly feedback: readonly OutcomeRecord[];
      readonly drafts: readonly EventDraft[];
    }
  | {
      readonly kind: "exhausted";
      readonly outcome: Extract<TerminalOutcome, { readonly kind: "budget_exhausted" }>;
      readonly feedback: readonly OutcomeRecord[];
      readonly drafts: readonly EventDraft[];
    };
/**
 * The completion gate (SD-140; ADR-282; K6 §4.2, REQ-KRN-612, -613, -617): every finish of a run
 * bound to a task contract passes it. `required` says whether the contract requires a validator, so
 * the run cannot complete without an `allow`. `beforeFinish` runs the required validators on the
 * current snapshot and answers a decision; `admit` re-checks an `allow`'s token at terminal
 * admission, refusing it when the head or the workspace snapshot moved since.
 */
export interface CompletionGate {
  readonly required: boolean;
  beforeFinish(candidate: FinishCandidate, options?: CallOptions): Promise<CompletionDecision>;
  admit(
    token: CompletionToken,
    current: { readonly head: EventSeq },
    options?: CallOptions,
  ): Promise<Result<CompletionToken, Refusal>>;
}
