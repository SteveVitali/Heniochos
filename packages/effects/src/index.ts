/**
 * `@heniochos/effects`, T28's slice: the vocabulary every effect is recorded and recovered under. The
 * effect classes and the delivery table, the registry rule for idempotency modes, the recovery plan
 * recorded with every intent, the idempotency key's input and exclusion rule, the failure classes and
 * the attempt cap over the durable attempt count (SD-067, SD-197; ADR-127, ADR-128). It imports only
 * `@heniochos/contracts` and takes the ledger through the injected `LedgerReader` seam. The
 * `EffectGate` that uses these is T37's.
 */
export { DELIVERY, type Delivery, EFFECT_CLASS_VOCABULARY, EFFECT_SPEC_REFUSALS, checkEffectSpec, classRank, effectiveClass, keyForwarding } from "./classes.js";
export { DEFAULT_PLAN_POLICY, type PlanPolicy, derivePlan, mergePlans, planPolicy, resumePlan } from "./plan.js";
export { KEY_INPUT_MEMBERS, type KeyBinding, type KeyInput, bindKey, checkKeyBinding, effectKey } from "./keys.js";
export { type DeliveryInput, effectDelivery } from "./delivery.js";
export { type AttemptCap, type AttemptCapConfig, type AttemptCapDeps, type AttemptVerdict, DISPATCHED_KIND, admitAttempt, attemptCount, createAttemptCap, nextAttempt } from "./attempts.js";
export { type EffectFailure, FAILURE_CLASSES, type FailureClass, TOOL_ERROR_FAILURES, classifyFailure } from "./failures.js";
