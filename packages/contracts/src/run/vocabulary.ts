/**
 * The closed vocabularies of the Run-plane seams and the effect lifecycle (SD-031, SD-032; ADR-050,
 * ADR-051), each spelled once and read by the schema sources.
 */

/** `heniochos/effect-class@1` (R3 §4.1, K3 §3.4), in caution order: an unknown class is `irreversible`. */
export const EFFECT_CLASSES = ["pure", "observe", "idempotent", "compensable", "irreversible"] as const;

/** How a repeat is made safe. `idempotent` takes one of the first three; `none` is the riskier classes' (R3 §4.1). */
export const IDEMPOTENCY_MODES = ["natural", "key", "precondition", "none"] as const;

/** X1 §5's closed effect fold, with `awaiting_input`, `in_doubt` and `settled_unknown` kept distinct. */
export const EFFECT_STATES = [
  "intended",
  "pending_approval",
  "permitted",
  "dispatched",
  "accepted",
  "awaiting_input",
  "in_doubt",
  "settled_denied",
  "settled",
  "settled_unknown",
  "resolved",
  "unresolved",
  "abandoned",
] as const;

/**
 * The only mechanisms that can prove a stop (X1 §5). A timeout, deadline, cooperative abort, lease
 * expiry, disconnect or provider not-found is never one, so none is a member.
 */
export const STOP_MECHANISMS = ["process-tree", "provider-stop", "target-expiry", "target-generation"] as const;

/** The capabilities a feature can require of a store (X3 §5.1). */
export const STORE_CAPABILITY_NAMES = ["atomicFencedAppend", "multiStreamAtomicCommit", "conditionalControlAppend", "durableOperationDedupe", "uniqueEffectSlot", "atomicCursorPosting"] as const;

/** Every reason `evaluateClosure` refuses for, in the order it tests them. */
export const CLOSURE_REFUSAL_CODES = [
  "closure_frontier_over_cap",
  "closure_limits_exceed_store",
  "closure_transition_undeclared",
  "closure_maximum_unknown",
  "closure_group_over_limit",
  "closure_transitions_incomplete",
  "closure_reserve_exceeded",
  "closure_residual_over_limit",
] as const;

/** `heniochos/mediation@1` (X1 XR-04, X1:173): who observed a fact. H1's `inferred` is `reconstructed` with a heuristic detection. */
export const MEDIATION_ORIGINS = ["mediated", "reported", "reconstructed"] as const;
