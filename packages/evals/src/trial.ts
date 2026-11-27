/**
 * Trial failure causes and their retry and grade policy (SD-159; ADR-281; REQ-EVAL-118; E1:648).
 * A trial records exactly one cause from T13's `run.cause@1`, which `evals` imports and never
 * redeclares: the policy is keyed by `RunCause`, so its causes are T13's. Each cause declares how
 * many re-runs it allows and how the trial is graded: scored, not-scorable (missing data, out of
 * every denominator) or excluded (counted apart). The default follows K1's cause classes as the
 * experiment engine reads them: only subject endings are scored and never re-run, infrastructure
 * endings re-run up to twice, and operator endings are excluded.
 */
import { type Refusal, type Result, err, ok, refusal } from "@heniochos/contracts";
import { RUN_CAUSES, type RunCause } from "@heniochos/contracts/run";
import type { ScoreRecord } from "@heniochos/contracts/measurement";

/** How a trial of a cause is graded. */
export const TRIAL_GRADES = ["score", "not-scorable", "excluded"] as const;
export type TrialGrade = (typeof TRIAL_GRADES)[number];
export interface CausePolicy {
  /** Re-runs allowed after the first attempt. */
  readonly retries: number;
  readonly grade: TrialGrade;
}
/** One policy per `run.cause@1` value. */
export type TrialPolicy = Readonly<Record<RunCause, CausePolicy>>;
/** The most re-runs any cause may declare. */
export const MAX_RETRIES = 8;

export const DEFAULT_TRIAL_POLICY: TrialPolicy = Object.freeze({
  subject: { retries: 0, grade: "score" },
  infrastructure: { retries: 2, grade: "not-scorable" },
  instrument: { retries: 0, grade: "not-scorable" },
  policy: { retries: 0, grade: "not-scorable" },
  operator: { retries: 0, grade: "excluded" },
  unknown: { retries: 0, grade: "not-scorable" },
});

/** A trial: its identity, its one cause, and one score record per scorer. */
export interface TrialRecord {
  readonly trial: string;
  readonly case: string;
  readonly replicate: number;
  /** The attempt, from 1; a re-run is the next attempt of the same trial. */
  readonly attempt: number;
  readonly cause: RunCause;
  /** Whether the subject gave an answer; a scored trial without one is counted as no-answer. */
  readonly answered: boolean;
  readonly results: readonly ScoreRecord[];
}

const no = (code: string, reason: string, path: readonly (string | number)[] = []) =>
  err(refusal(code, reason, path));
const isCause = (v: unknown): v is RunCause => (RUN_CAUSES as readonly unknown[]).includes(v);

/** Refuses a policy that misses a cause or adds one, states a retry count outside 0..8 or an unknown grade, or re-runs subject endings. */
export function checkTrialPolicy(policy: TrialPolicy): Result<TrialPolicy, Refusal> {
  const keys = Object.keys(policy);
  if (keys.length !== RUN_CAUSES.length || !keys.every(isCause)) {
    return no("policy_invalid", "a trial policy states exactly one entry per run.cause@1 value");
  }
  for (const cause of RUN_CAUSES) {
    const p = policy[cause];
    if (!Number.isSafeInteger(p.retries) || p.retries < 0 || p.retries > MAX_RETRIES) {
      return no("policy_invalid", "a cause allows 0 to 8 re-runs", [cause, "retries"]);
    }
    if (!(TRIAL_GRADES as readonly string[]).includes(p.grade)) {
      return no("policy_invalid", "a cause grades score, not-scorable or excluded", [
        cause,
        "grade",
      ]);
    }
  }
  return policy.subject.retries === 0
    ? ok(policy)
    : no(
        "retry_selects",
        "a subject ending is never re-run: re-running on the outcome would select",
        ["subject", "retries"],
      );
}

/** Whether a trial whose `attempt` ended with `cause` may run again under `policy`. */
export const retryAllowed = (policy: TrialPolicy, cause: RunCause, attempt: number): boolean =>
  attempt < 1 + policy[cause].retries;

/** Refuses a trial with no single `run.cause@1` cause, an attempt past the policy's re-run cap, or two results from one scorer. */
export function checkTrial(
  trial: TrialRecord,
  policy: TrialPolicy = DEFAULT_TRIAL_POLICY,
): Result<TrialRecord, Refusal> {
  if (!isCause(trial.cause)) {
    return no("cause_invalid", "a trial records exactly one run.cause@1 cause", ["cause"]);
  }
  if (!Number.isSafeInteger(trial.attempt) || trial.attempt < 1) {
    return no("attempt_invalid", "an attempt counts from 1", ["attempt"]);
  }
  if (trial.attempt > 1 + Math.max(...RUN_CAUSES.map((c) => policy[c].retries))) {
    return no("attempt_over_cap", "a re-run stays within the policy's declared re-runs", [
      "attempt",
    ]);
  }
  const scorers = trial.results.map((r) => `${r.scorer.id}@${r.scorer.version}`);
  return new Set(scorers).size === scorers.length
    ? ok(trial)
    : no("outcome_count", "a trial records one result per scorer", ["results"]);
}
