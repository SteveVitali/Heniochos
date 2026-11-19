/**
 * The participation and context-control seams (SD-039, SD-041; ADR-063, ADR-066; spec §4.1; A3
 * §5.2, K1 §3.3, X1 §8 and §11.2, U1 §3.5), C0 slices, declared over the generated types of the
 * records they carry. A `Participant` fills a run's harness slot; its engine ports are the run
 * environment it is given and the handle it returns. `ContextControl` is the injected trusted host
 * port for X1's C0 replace and refresh edits; rewind and omit are its C1 extension. A
 * `ControlStrategy` is pure data plus pure functions over the strategy records (SD-042; ADR-071).
 */
import type { CommonCallOptions } from "../cancellation.js";
import type { DecisionPoint } from "../authority/seams.js";
import type { Spawner } from "../coordination/seams.js";
import type { ExecHandle } from "../compute/seams.js";
import type {
  ContextEdit,
  ContextEditReceipt,
  ContextPosition,
  ControlOutcome,
  Directive,
  EventEnvelope,
  EventSeq,
  Observation,
  OperationReceipt,
  OperationRef,
  PrincipalInput,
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
