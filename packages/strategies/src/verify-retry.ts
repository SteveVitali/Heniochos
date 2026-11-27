/**
 * `verify-retry`, K1 §4.4's C0 family with a deterministic outer loop (REQ-KRN-110), as the
 * `withVerification` combinator over an inner strategy. The inner strategy chooses; acceptance is
 * the run's completion gate's (SD-140; ADR-282): the inner `finish` becomes a `finish` with
 * `submitted`, the gate runs the task contract's validators on it, and its decision is a committed
 * `verify.task.verdict` whose verdicts reach the next observation as `validations` (T87a). On the
 * gate's `retry` feedback the strategy repairs with a model step tagged `retry`, so every step of a
 * repair round is its own cost line, until `maxRounds` validation rounds have failed; then it gives
 * up. The gate's own rounds bound the same loop and end it first when they are fewer. The strategy
 * never emits `validate`, which stays unbound at C0 (D-T87-2). Its state folds the gate's decisions
 * from the ledger, so a resume refolds the rounds.
 */
import { type EventEnvelope, RefusedError, digest, refusal, unwrap } from "@heniochos/contracts";
import type { KnobSpec } from "@heniochos/contracts/compose";
import {
  type ControlStrategy,
  type Directive,
  type StrategyContext,
  type StrategyDeclaration,
  repairRounds,
} from "@heniochos/contracts/harness";
import { PART, readStrategyKnobs } from "./knobs.js";
import { type ToolLoopState, toolLoop } from "./tool-loop.js";

/** `verify-retry`'s stable id, the component kind a binding names it by. */
export const VERIFY_RETRY_ID = "@heniochos/strategies#VerifyRetry";
type ValidatorId = NonNullable<StrategyDeclaration["requires"]["validators"]>[number];
/** The validator the strategy declares by default: the run's task contract's required validators, which its completion gate runs. */
export const TASK_VALIDATORS = "task-contract" as ValidatorId;
const TASK_VERDICT = "verify.task.verdict";

/** The combinator's state: the inner strategy's, the resolved `maxRounds`, the failed rounds and the gate's latest decision. */
export interface VerificationState<S> {
  readonly inner: S;
  readonly maxRounds: number;
  readonly failed: number;
  readonly decision?: string;
}
/** How `withVerification` names its composite: its id, its version (default 0.1.0) and the validator it declares. */
export interface VerificationOptions {
  /** The composite strategy's id. */
  readonly id: StrategyDeclaration["id"];
  readonly version?: string;
  /** The validator instance it declares (default `TASK_VALIDATORS`). */
  readonly validator?: ValidatorId;
}

const MAX_ROUNDS: KnobSpec = {
  name: "maxRounds",
  schema: { type: "integer", minimum: 1, maximum: 64 },
  default: 3,
  effect: [
    { observable: "event", kind: "ledger.step.opened", fields: ["directive"] },
    { observable: "event", kind: "ledger.turn.closed", fields: ["directive"] },
  ],
  effectTest: "maxRounds",
};
const REPAIR: Directive = {
  kind: "model_step",
  purpose: "retry",
  need: { view: "full" },
  toolset: "all",
};
/** The give-up's typed reason: its code, under a part-local schema whose digest is that of its code list. */
const GIVE_UP: Directive = {
  kind: "give_up",
  reason: {
    code: "verification_failed",
    schema: {
      id: "heniochos/strategies/give-up@1",
      digest: unwrap(digest(["verification_failed"]), PART),
    },
  },
};

/** `inner` inside the verification loop, as one strategy of the `verify-retry` family. */
export function withVerification<S>(
  inner: ControlStrategy<S>,
  options: VerificationOptions,
): ControlStrategy<VerificationState<S>> {
  if (inner.knobs.some((k) => k.name === MAX_ROUNDS.name)) {
    const why = "the inner strategy already declares maxRounds";
    throw new RefusedError(PART, refusal("knob_conflict", why, ["inner", "knobs"]));
  }
  const self: ControlStrategy<VerificationState<S>> = Object.freeze({
    id: options.id,
    version: options.version ?? "0.1.0",
    family: "verify-retry",
    knobs: [...inner.knobs, MAX_ROUNDS],
    requires: { ...inner.requires, validators: [options.validator ?? TASK_VALIDATORS] },
    init(context) {
      const { maxRounds, ...knobs } = readStrategyKnobs(self, context.knobs);
      const own = { ...context, knobs: knobs as StrategyContext["knobs"] };
      return { inner: inner.init(own), maxRounds: maxRounds as number, failed: 0 };
    },
    decide(state, observation) {
      if (observation?.validations?.length && state.decision === "retry") {
        return state.failed <= repairRounds(state.maxRounds) ? REPAIR : GIVE_UP;
      }
      const d = inner.decide(state.inner, observation);
      if (d.kind === "finish") {
        return { ...d, reason: "submitted" };
      }
      return d.kind === "model_step" && state.failed > 0 ? { ...d, purpose: "retry" } : d;
    },
    reduce(state, fact: EventEnvelope) {
      const next = { ...state, inner: inner.reduce(state.inner, fact) };
      if (fact.kind !== TASK_VERDICT) {
        return next;
      }
      const kind = (fact.payload as { decision?: { kind?: unknown } } | null)?.decision?.kind;
      const failed = kind === "retry" || kind === "escalate" ? 1 : 0;
      return { ...next, failed: state.failed + failed, decision: String(kind) };
    },
  } satisfies ControlStrategy<VerificationState<S>>);
  return self;
}

/** `verify-retry` 0.1.0 at C0: `tool-loop` inside the verification loop, with `onFinal` and `maxRounds`. */
export const verifyRetry: ControlStrategy<VerificationState<ToolLoopState>> = withVerification(
  toolLoop,
  { id: VERIFY_RETRY_ID },
);
