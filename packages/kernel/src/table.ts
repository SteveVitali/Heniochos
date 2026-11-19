/**
 * The handling table (SD-126; ADR-191; REQ-KRN-105, REQ-KRN-103; K1 §6.3): every fact the kernel can
 * observe has a class, and every class maps to a transition of the loop or to a terminal outcome with
 * its reason and cause. The rows are K1 §6.3's. A class the table does not list takes the default row:
 * `failed/internal` with the class recorded as the error class, never `completed`. Pure data and pure
 * functions, so a run's handling is a deterministic function of its facts (REQ-KRN-102).
 */
import type { Directive } from "@heniochos/contracts/harness";
import type { ModelError, StopReason } from "@heniochos/contracts/model";
import type {
  RetryPolicy,
  RunFailedReason,
  RunRefusalReason,
  TerminalOutcome,
} from "@heniochos/contracts/run";

/** What the loop does next for a fact that does not end the run. `outcome` takes the terminal outcome the fact itself carries (a guard's, a cancellation's). */
export const TRANSITIONS = [
  "decide",
  "step",
  "dispatch",
  "validate",
  "compact",
  "truncate",
  "retry",
  "finish",
  "close_turn",
  "continue",
  "await_decision",
  "driver_stop",
  "outcome",
] as const;
export type Transition = (typeof TRANSITIONS)[number];
type Failed = Extract<TerminalOutcome, { kind: "failed" }>;
type Refused = Extract<TerminalOutcome, { kind: "refused" }>;
/** One row: K1 §6.3's row numbers, and a transition or a terminal outcome. */
export type Handling =
  | { readonly rows: readonly number[]; readonly next: Transition }
  | { readonly rows: readonly number[]; readonly end: TerminalOutcome };

const failed = (reason: RunFailedReason, cause: Failed["cause"], errorClass?: string): Failed => ({
  kind: "failed",
  reason,
  cause,
  ...(errorClass ? { errorClass } : {}),
});
const refused = (
  by: Refused["by"],
  reason: RunRefusalReason,
  cause: Refused["cause"],
): Refused => ({ kind: "refused", by, reason, cause });
const go = (rows: readonly number[], next: Transition): Handling => ({ rows, next });
const end = (rows: readonly number[], outcome: TerminalOutcome): Handling => ({
  rows,
  end: outcome,
});

/** The table, one entry per fact class (K1 §6.3 rows 1–41). */
export const HANDLING = Object.freeze({
  "model.stop.end_turn": go([1], "decide"),
  "model.stop.stop_sequence": go([1], "decide"),
  "model.stop.tool_use": go([2], "decide"),
  "model.stop.max_tokens": go([3], "truncate"),
  "model.stop.refusal": end([4], refused("participant", "model_refusal", "subject")),
  "model.stop.content_filter": end([4], refused("participant", "model_refusal", "subject")),
  "model.stop.unknown": end([5], failed("internal", "unknown", "unknown_stop_reason")),
  // In K4's closed set, but no C0 path continues from them: never read as an end of turn.
  "model.stop.unsupported": end([5], failed("internal", "unknown", "unsupported_stop_reason")),
  "model.error.retryable": go([6], "retry"),
  "model.retry.abandoned": end([6], failed("model_error", "infrastructure")),
  "model.error.non_retryable": end([7], failed("model_error", "infrastructure")),
  "model.error.context_overflow": end([8], failed("context_overflow", "subject")),
  "budget.unpriced": end([9], failed("budget_unpriced", "policy")),
  "strategy.finish": go([10], "finish"),
  "strategy.give_up": end([11], failed("strategy_gave_up", "subject")),
  "strategy.threw": end([12], failed("strategy_fault", "subject")),
  "strategy.invalid_directive": end([13], failed("strategy_invalid_directive", "subject")),
  "strategy.yield_turn": go([14], "close_turn"),
  "strategy.await_input": go([14], "close_turn"),
  "strategy.model_step": go([1, 2, 3], "step"),
  "strategy.dispatch": go([20], "dispatch"),
  "strategy.invoke": go([20], "dispatch"),
  "strategy.validate": go([18], "validate"),
  "strategy.compact": go([8], "compact"),
  "guard.admit": go([15], "continue"),
  "guard.stop": go([15, 16, 17], "outcome"),
  "guard.meter_unavailable": end([17], failed("budget_meter_unavailable", "infrastructure")),
  "verify.passed": go([18], "outcome"),
  "verify.failed": end([18], failed("verification_failed", "subject")),
  "verify.unavailable": end([19], failed("verification_unavailable", "instrument")),
  "authority.permit": go([20], "continue"),
  "authority.deny": go([20], "continue"),
  "authority.ask": go([21], "await_decision"),
  "authority.denied_at_admission": end([22], refused("authority", "denied", "policy")),
  // The run's decision point throws, or answers no typed decision: no effect can be decided, so the run ends (REQ-DX-151; ADR-221). A host seam's fault is row 29's.
  "authority.fault": end([20, 29], failed("seam_fault", "infrastructure")),
  "sandbox.completed": go([23], "continue"),
  "sandbox.refused": go([24], "continue"),
  "sandbox.probe_none": end([25], refused("sandbox", "enforcement_unavailable", "infrastructure")),
  "sandbox.lost": end([26], failed("sandbox_unavailable", "infrastructure")),
  "effects.unknown": end([27], failed("unresolved_effects", "infrastructure")),
  "tools.outcome": go([28], "continue"),
  "seam.fault": end([29], failed("seam_fault", "subject")),
  "ledger.append_failed": go([30], "driver_stop"),
  "ledger.schema_newer": end([31], refused("kernel", "schema_version_unsupported", "policy")),
  "ledger.code_differs": end([31], refused("kernel", "resume_code_mismatch", "policy")),
  "ledger.replay_diverged": end([32], failed("nondeterminism", "subject")),
  "ledger.event_ceiling": go([33], "outcome"),
  "principal.input": go([34], "continue"),
  "principal.cancel": go([35], "outcome"),
  "principal.close_idle": end([36], {
    kind: "completed",
    reason: "closed_idle",
    cause: "subject",
    verification: { required: false, status: "not-run" },
  }),
  "coordination.child_terminal": go([37], "continue"),
  "coordination.parent_stopped": go([38], "outcome"),
  "coordination.carve_refused": go([39], "continue"),
  "admission.unsupported_requirement": end(
    [40],
    refused("kernel", "unsupported_requirement", "policy"),
  ),
  "admission.definition_invalid": end([40], refused("kernel", "definition_invalid", "policy")),
  "admission.budget_unpriced": end([40], refused("kernel", "budget_unpriced", "policy")),
  "admission.budget_insufficient": end([40], refused("kernel", "budget_insufficient", "policy")),
  "process.lost": go([41], "driver_stop"),
} satisfies Record<string, Handling>);
export type FactClass = keyof typeof HANDLING;
export const FACT_CLASSES = Object.freeze(Object.keys(HANDLING) as FactClass[]);

/** The default row (D): an unmapped fact ends the run `failed/internal`, its class recorded, never `completed`. */
export function handle(fact: string): Handling {
  return Object.hasOwn(HANDLING, fact)
    ? HANDLING[fact as FactClass]
    : end([], failed("internal", "unknown", fact.slice(0, 256).replace(/\s/gu, "_") || "unmapped"));
}

const DECIDE_STOPS: readonly StopReason[] = [
  "end_turn",
  "stop_sequence",
  "tool_use",
  "max_tokens",
  "refusal",
  "content_filter",
  "unknown",
];
/** A model stop's class (rows 1–5, 8). `context_window_exceeded` is the overflow row; `paused`, `compaction` and `error` have no C0 path. */
export function stopFact(stop: StopReason): FactClass {
  if (stop === "context_window_exceeded") {
    return "model.error.context_overflow";
  }
  return DECIDE_STOPS.includes(stop)
    ? (`model.stop.${stop}` as FactClass)
    : "model.stop.unsupported";
}
/** A model error's class (rows 6–8): retryable only when the envelope's policy lists its class. */
export function errorFact(error: ModelError, policy: RetryPolicy): FactClass {
  if (error.class === "context_overflow") {
    return "model.error.context_overflow";
  }
  return (policy.retryable as readonly string[]).includes(error.class)
    ? "model.error.retryable"
    : "model.error.non_retryable";
}
/** A directive's class (rows 10–14 and the executing transitions). */
export const directiveFact = (d: Directive): FactClass => `strategy.${d.kind}` as FactClass;
