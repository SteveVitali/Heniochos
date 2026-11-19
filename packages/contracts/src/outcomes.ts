/**
 * Typed outcomes (SD-028; ADR-035). `OutcomeRecord` (`heniochos/outcome@1`) is the one result type
 * of in-loop validators and offline scorers (REQ-ARCH-117); `RunOutcome` (`heniochos/run-outcome@1`)
 * is REQ-ARCH-122's closed set, never a generic error. `tallyOutcomes` is the vocabulary's counting
 * fold: not-scorable is counted apart, never as a failure, a score or an error.
 */
import { ContractViolation } from "./errors.js";
import type { OutcomeRecord, RunOutcome } from "./generated/types.js";

/** REQ-ARCH-122's run outcomes (A3 §7.3), in its order. */
export const RUN_OUTCOMES = [
  "completed",
  "failed",
  "cancelled",
  "budget_exhausted",
  "refused",
] as const;
/** The outcome kinds, in X1's order. */
export const OUTCOME_KINDS = ["scored", "not-scorable", "errored"] as const;

/** True when `value` is one of the five run outcomes. */
export const isRunOutcome = (value: unknown): value is RunOutcome =>
  (RUN_OUTCOMES as readonly unknown[]).includes(value);

export interface OutcomeTally {
  readonly scored: number;
  readonly notScorable: number;
  readonly errored: number;
}

/**
 * Counts outcome records by kind. A not-scorable record is missing data: it adds to `notScorable`
 * only. A value outside the vocabulary is the caller's unchecked input and throws `ContractViolation`.
 */
export function tallyOutcomes(records: Iterable<OutcomeRecord>): OutcomeTally {
  let scored = 0;
  let notScorable = 0;
  let errored = 0;
  for (const r of records) {
    if (r.kind === "scored") {
      scored++;
    } else if (r.kind === "not-scorable") {
      notScorable++;
    } else if (r.kind === "errored") {
      errored++;
    } else {
      throw new ContractViolation(
        "contracts/outcome_kind_unknown",
        "outcome-records-are-checked",
        "an outcome record is scored, not-scorable or errored",
      );
    }
  }
  return { scored, notScorable, errored };
}
