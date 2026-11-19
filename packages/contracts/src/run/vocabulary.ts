/**
 * The closed vocabularies of the Run-plane seams and the effect lifecycle (SD-031, SD-032; ADR-050,
 * ADR-051), and of loop control and the execution envelope (SD-042, SD-191; ADR-071, ADR-072), each
 * spelled once and read by the schema sources.
 */
import type { RESOURCE_DIMENSIONS } from "../accounting.js";

/** `heniochos/effect-class@1` (R3 §4.1, K3 §3.4), in caution order: an unknown class is `irreversible`. */
export const EFFECT_CLASSES = [
  "pure",
  "observe",
  "idempotent",
  "compensable",
  "irreversible",
] as const;

/** How a repeat is made safe. `idempotent` takes one of the first three; `none` is the riskier classes' (R3 §4.1). */
export const IDEMPOTENCY_MODES = ["natural", "key", "precondition", "none"] as const;

/** The boundaries an effect may cross (K3 `EffectSpec`); a run sets its `unknown` policy per boundary (R3 §4.3 rule 4). */
export const EFFECT_BOUNDARIES = ["none", "workspace", "host", "external"] as const;

// ---- Delivery and recovery plans (SD-067; ADR-127; R3 §3.4, §4.2–§4.3), each in caution order ----

/** How an effect's attempts reach the world (REQ-RUN-312). No member promises a single execution of an external action. */
export const DELIVERY_MODES = ["recompute", "at-least-once", "at-most-once"] as const;
/**
 * What recovery does with an in-doubt effect, C0 slice. R3's `poll` (a recorded durable handle, C1)
 * is never a plan's action: a plan is derived at intent time, before any handle exists.
 */
export const DOUBT_ACTIONS = [
  "recompute",
  "reexecute",
  "reexecute_keyed",
  "reexecute_precondition",
  "compensate",
  "probe",
  "surface",
] as const;
/** A run's `unknown` policy for one boundary: `surface` (the C0 default), `ask` (the principal attests; C1) or `fail`. */
export const UNKNOWN_POLICIES = ["surface", "ask", "fail"] as const;

// ---- In-doubt recovery (SD-072; ADR-159; R3 §6.2, REQ-RUN-340) ----

/** The one resume procedure's steps, in their only order (REQ-RUN-340). */
export const RECOVERY_STEPS = ["acquire", "fence", "fold", "act", "report"] as const;
/**
 * What recovery does with one effect, by its folded state and recorded plan (the (class × state)
 * action table, C0 slice): `quarantine` is a probe, compensation or re-dispatch of an at-most-once
 * effect withheld because no observed stop evidence was recorded (REQ-ARCH-919).
 */
export const RECOVERY_ACTIONS = [
  "none",
  "leave_pending",
  "dispatch",
  "recompute",
  "reexecute",
  "probe",
  "compensate",
  "surface",
  "quarantine",
] as const;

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
export const STOP_MECHANISMS = [
  "process-tree",
  "provider-stop",
  "target-expiry",
  "target-generation",
] as const;

/**
 * The capabilities a feature can require of a store (X3 §5.1). `durableCommit` is a durable profile
 * whose read-back settings hold (REQ-PLAT-303; T24): an effect-capable run needs it.
 */
export const STORE_CAPABILITY_NAMES = [
  "atomicFencedAppend",
  "multiStreamAtomicCommit",
  "conditionalControlAppend",
  "durableOperationDedupe",
  "uniqueEffectSlot",
  "atomicCursorPosting",
  "durableCommit",
] as const;

/**
 * Why the ledger refuses one draft of a commit group (SD-056; R2 §3.3 `AppendError`, with T21's
 * `owner_mismatch` and `envelope_invalid`; ADR-104). `header_order`, `intent_duplicate` and
 * `ref_unresolved` are the commit path's (T23, T33); the rest are checked at envelope validation.
 */
export const APPEND_REFUSAL_REASONS = [
  "unknown_kind",
  "version_unsupported",
  "body_too_large",
  "content_inline",
  "header_order",
  "intent_duplicate",
  "ref_unresolved",
  "ephemeral_kind",
  "owner_mismatch",
  "envelope_invalid",
] as const;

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

// ---- Loop control and the execution envelope (SD-042, SD-191; K1 §5.3 and §6.1–§6.2) ----
// Each value domain equals its registered `reserved-values.csv` domain; `_`-prefixed extensions are
// never members (the registry admits exact entries only). `run.terminal@1` is T5's `RUN_OUTCOMES`.

/** `run.cause@1`: who or what an outcome is attributed to, independent of its kind. */
export const RUN_CAUSES = [
  "subject",
  "infrastructure",
  "instrument",
  "policy",
  "operator",
  "unknown",
] as const;
/** `run.completed-reason@1`. */
export const RUN_COMPLETED_REASONS = [
  "answered",
  "submitted",
  "plan_complete",
  "closed_idle",
] as const;
/** `run.failed-reason@1`: `internal` is unknown, never implicit success. */
export const RUN_FAILED_REASONS = [
  "model_error",
  "context_overflow",
  "malformed_output_limit",
  "tool_error_limit",
  "no_progress",
  "verification_failed",
  "verification_unavailable",
  "strategy_gave_up",
  "strategy_fault",
  "strategy_invalid_directive",
  "seam_fault",
  "invariant_violated",
  "budget_unpriced",
  "budget_meter_unavailable",
  "sandbox_unavailable",
  "unresolved_effects",
  "nondeterminism",
  "internal",
] as const;
/** `run.refusal-reason@1`: a domain refusal is a typed outcome, never a protocol parse error. */
export const RUN_REFUSAL_REASONS = [
  "model_refusal",
  "unsupported_requirement",
  "definition_invalid",
  "budget_unpriced",
  "budget_insufficient",
  "schema_version_unsupported",
  "resume_code_mismatch",
  "denied",
  "enforcement_unavailable",
] as const;
/** `run.driver-stop@1`: a process stops driving a run, which stays suspended; never a terminal outcome. */
export const DRIVER_STOPS = [
  "superseded",
  "evicted",
  "crashed",
  "host_shutdown",
  "ledger_unavailable",
] as const;
/** Why a run was taken over (REQ-RUN-331; R3 §5.3), recorded on `ledger.run.resumed`: the only four conditions a takeover is allowed on. */
export const TAKEOVER_REASONS = ["lease_expired", "released", "holder_dead", "operator"] as const;
/** `turn.outcome@1`: how each turn ends; `run_ended` is a turn outcome, not a durable event kind. */
export const TURN_OUTCOMES = [
  "idle",
  "awaiting_input",
  "awaiting_decision",
  "suspended",
  "run_ended",
] as const;

/**
 * K1 §5.3's budget dimensions (REQ-KRN-112), each metered on one T3 resource dimension, so the
 * envelope composes the accounting vocabulary and declares no unit of its own. `cost_usd` is money
 * in USD.
 */
export const BUDGET_METERS = Object.freeze({
  steps: "steps",
  model_calls: "model_calls",
  input_tokens: "input_tokens",
  output_tokens: "output_tokens",
  total_tokens: "total_tokens",
  cost_usd: "money",
  turn_wall_ms: "wall_ms",
  run_wall_ms: "wall_ms",
  sandbox_ms: "sandbox_instance_ms",
  tool_calls: "tool_calls",
  spawns: "spawns",
  recursion_depth: "depth",
  ledger_events: "ledger_events",
} as const satisfies Record<string, keyof typeof RESOURCE_DIMENSIONS>);
/** The budget dimensions, in K1's order. */
export const BUDGET_DIMENSIONS = Object.keys(BUDGET_METERS) as [
  keyof typeof BUDGET_METERS,
  ...(keyof typeof BUDGET_METERS)[],
];
/** The loop-shape guards a call outcome counts toward (K3 §4.5); the envelope's `guards` states their thresholds. */
export const GUARD_COUNTERS = [
  "maxConsecutiveMalformed",
  "maxConsecutiveToolErrors",
  "maxIdenticalToolErrors",
] as const;

// ---- Projections and replay (SD-069, SD-070; ADR-156, ADR-157; R2 §6, R4 §5.2) ----

/** The typed `ResumeRefusal` values (REQ-RUN-401; R4 §3.8), each appending nothing. */
export const RESUME_REFUSALS = [
  "closed",
  "held",
  "parked",
  "schema_version_unsupported",
  "resume_code_mismatch",
  "history_unavailable",
] as const;
/** REQ-RUN-400's resume procedure, in its order (R4 §3.3 steps 0–10; SD-073). */
export const RESUME_STEPS = [
  "read",
  "admit",
  "acquire",
  "fence",
  "guard",
  "effects",
  "model",
  "approvals",
  "context",
  "children",
  "handoff",
] as const;
/** `heniochos/replay-mode@1` (R4 §5.2): the six replay modes, in R4's order. */
export const REPLAY_MODES = [
  "inspect",
  "verify",
  "resume",
  "fork",
  "counterfactual",
  "counterfactual-gated",
] as const;
/** The event envelope's fields a projection may declare dropped (R2 §6.2 `drops`). Identity and position (`kind`, `stream`, `seq`, `previous`, `hash`) are never dropped. */
export const PROJECTION_DROPPABLE_FIELDS = [
  "schema",
  "commit",
  "at",
  "producer",
  "scope",
  "correlate",
  "causes",
  "evidence",
  "attrs",
  "payload",
] as const;

// ---- Persisted waits and triggers, C0 slice (SD-074, SD-199; T42; R5 §2.2, §4.1, §4.3; REQ-RUN-603, -624, REQ-ARCH-220) ----

/** `heniochos/trigger@1`'s source kinds, R5 §2.2's catalogue: a one-shot timer, a HITL response, a generic input, then the C2 cron, interval and admitted-source kinds. */
export const TRIGGER_SOURCES = [
  "timer",
  "hitl_response",
  "input",
  "cron",
  "interval",
  "source",
] as const;
/** The source kinds C0 admits, each a run-local wait; the others are refused `unsupported_source`. */
export const C0_TRIGGER_SOURCES = ["timer", "hitl_response", "input"] as const;
/** REQ-ARCH-220's tiers: the run-local wait, manual resume, then the C1 deadline waker and the C2 full scheduler. */
export const WAIT_TIERS = ["wait", "manual", "deadline", "scheduler"] as const;
/** The tiers C0 admits; it keeps no private queue, and a wait is resumed through the run's own record. */
export const C0_WAIT_TIERS = ["wait", "manual"] as const;
/** Why a trigger or wait is not admitted at C0: a later source, a later tier, a target other than its own run, or a target acceptance TTL on a wait that has no approval deadline (Amendment 1, A-17). */
export const TRIGGER_REFUSALS = [
  "unsupported_source",
  "tier_unsupported",
  "target_unsupported",
  "ttl_unsupported",
] as const;
/** The clocks that bound a HITL wait under an execution envelope (R5 §4.3), in the order an earliest-bound tie is reported. */
export const HITL_CLOCKS = [
  "approvalDeadlineMs",
  "stepMs",
  "noProgressMs",
  "turn_wall_ms",
  "run_wall_ms",
] as const;
/** SD-199: the long-HITL typed refusal's code (OQ-12 A). C0 has no long-HITL profile; a request for one, or for a wait past the earliest bound, is refused with it. */
export const LONG_HITL_REFUSAL = "long_hitl_unsupported";
