/**
 * `@heniochos/effects`: the vocabulary every effect is recorded and recovered under (T28: the effect
 * classes and the delivery table, the registry rule for idempotency modes, the recovery plan recorded
 * with every intent, the idempotency key's input and exclusion rule, the failure classes and the
 * attempt cap over the durable attempt count; SD-067, SD-197; ADR-127, ADR-128), and the `EffectGate`
 * that records every tool call as a durable effect, with its drafts and the effect-state fold (T37;
 * SD-068, SD-196; ADR-153, ADR-154). It imports only `@heniochos/contracts` and takes the ledger
 * through the injected `RunWriter`, `LedgerReader` and `RunLease` seams; and the in-doubt recovery the
 * gate's `recover` runs, with its (class × state) action table and the stop-evidence requirement (T39;
 * SD-072; ADR-159), over the injected `ComputeFence`, `Revalidator` and `ReservationHold` seams; and
 * the recovery guards and run-close settlement (T40; ADR-160): the recorded arguments and first
 * marker's precondition on every new attempt, the re-execution of an unacknowledged idempotent stop,
 * the typed settle on the attempt cap, `abandoned` with its reason and the per-wave cancellation
 * re-read, the closing group, and, after terminality, the recovery stream and recovery-work runs.
 */
export {
  DELIVERY,
  type Delivery,
  EFFECT_CLASS_VOCABULARY,
  EFFECT_SPEC_REFUSALS,
  checkEffectSpec,
  classRank,
  effectiveClass,
  keyForwarding,
} from "./classes.js";
export {
  DEFAULT_PLAN_POLICY,
  type PlanPolicy,
  derivePlan,
  mergePlans,
  planPolicy,
  resumePlan,
} from "./plan.js";
export {
  KEY_INPUT_MEMBERS,
  type KeyBinding,
  type KeyInput,
  bindKey,
  checkKeyBinding,
  effectKey,
} from "./keys.js";
export { type DeliveryInput, effectDelivery } from "./delivery.js";
export {
  type AttemptCap,
  type AttemptCapConfig,
  type AttemptCapDeps,
  type AttemptVerdict,
  DISPATCHED_KIND,
  admitAttempt,
  attemptCount,
  createAttemptCap,
  nextAttempt,
} from "./attempts.js";
export {
  type EffectFailure,
  FAILURE_CLASSES,
  type FailureClass,
  TOOL_ERROR_FAILURES,
  classifyFailure,
} from "./failures.js";
export {
  DECISION_KIND,
  type EffectGateConfig,
  type EffectGateDeps,
  GATE_REFUSALS,
  beginWithPreview,
  closeWith,
  createEffectGate,
  settleWithSpill,
} from "./gate.js";
export {
  EFFECT_EVENT_SCHEMAS,
  EFFECT_INTENT_REVISION,
  EFFECT_MARKER_REVISION,
  EFFECT_SETTLE_REVISION,
  intendedDraft,
  markerDraft,
  previewIntendedDraft,
  resolvedDraft,
  settledDraft,
  spilledSettleDraft,
} from "./drafts.js";
export {
  APPROVAL_REQUESTED_KIND,
  EFFECT_WORDING,
  type EffectRecord,
  type EffectTable,
  FOLD_KINDS,
  TERMINAL_KINDS,
  foldEvent,
  stateOf,
  viewOf,
  wordingOf,
} from "./fold.js";
export {
  RECOVERY_TABLE,
  type RecoveryAction,
  type StopState,
  atMostOnce,
  needsStop,
  recoveryAction,
  stopOf,
} from "./recovery.js";
export {
  RECOVERY_WORK_REFUSALS,
  type RecoveryWork,
  type RecoveryWorkDeps,
  type RecoveryWorkRequest,
  admitRecoveryWork,
  reconcileWork,
} from "./terminal.js";
