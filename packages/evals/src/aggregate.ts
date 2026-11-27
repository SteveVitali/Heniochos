/**
 * Aggregates over trials (SD-159; ADR-281; REQ-EVAL-103, REQ-SCOPE-308's C0 slice; E1:633, A4:575).
 * Per scorer, an aggregate reports scored, not-scorable, errored and excluded counts and an explicit
 * no-answer count. Its denominator is the scored results only: a not-scorable or errored result is
 * missing data, never a zero, and a trial whose cause the policy does not score is not-scorable (or
 * excluded) whatever its scorer recorded. A statistic over no scored result is null, never zero.
 * Only a trial's last attempt counts.
 */
import type { ScoreValue, ScorerDeclaration, ScorerRef } from "@heniochos/contracts/measurement";
import { declares, passes } from "./declaration.js";
import { DEFAULT_TRIAL_POLICY, type TrialPolicy, type TrialRecord } from "./trial.js";

export interface ScorerAggregate {
  readonly scorer: ScorerRef;
  readonly scored: number;
  readonly notScorable: number;
  readonly errored: number;
  /** Trials whose cause the policy excludes (an operator ending), counted apart. */
  readonly excluded: number;
  /** Scored results of trials whose subject gave no answer: failures, counted explicitly. */
  readonly noAnswer: number;
  /** The scored results; nothing else enters a rate or a mean. */
  readonly denominator: number;
  /** Scored results that pass a gating declaration; null for a non-gating one. */
  readonly passed: number | null;
  /** `passed` over the denominator; null when nothing scored or the scorer does not gate. */
  readonly passRate: number | null;
  /** The mean of scored numeric values; null for another scale or when nothing scored. */
  readonly mean: number | null;
}

interface Tally {
  scorer: ScorerRef;
  scored: number;
  notScorable: number;
  errored: number;
  excluded: number;
  noAnswer: number;
  values: ScoreValue[];
}

/** Each trial's last attempt, in first-seen order. */
function lastAttempts(trials: readonly TrialRecord[]): readonly TrialRecord[] {
  const last = new Map<string, TrialRecord>();
  for (const t of trials) {
    const seen = last.get(t.trial);
    if (!seen || t.attempt > seen.attempt) {
      last.set(t.trial, t);
    }
  }
  return [...last.values()];
}

/** The per-scorer aggregates over `trials`, graded by `policy`, in first-seen scorer order. */
export function aggregate(
  trials: readonly TrialRecord[],
  declarations: readonly ScorerDeclaration[],
  policy: TrialPolicy = DEFAULT_TRIAL_POLICY,
): readonly ScorerAggregate[] {
  const by = new Map<string, Tally>();
  for (const trial of lastAttempts(trials)) {
    const grade = policy[trial.cause].grade;
    for (const r of trial.results) {
      const key = `${r.scorer.id}@${r.scorer.version}`;
      const c: Tally = by.get(key) ?? {
        scorer: r.scorer,
        scored: 0,
        notScorable: 0,
        errored: 0,
        excluded: 0,
        noAnswer: 0,
        values: [],
      };
      by.set(key, c);
      if (grade === "excluded") {
        c.excluded++;
      } else if (grade === "not-scorable" || r.outcome.kind === "not-scorable") {
        c.notScorable++;
      } else if (r.outcome.kind === "errored") {
        c.errored++;
      } else {
        c.scored++;
        c.noAnswer += trial.answered ? 0 : 1;
        c.values.push(r.outcome.raw as ScoreValue);
      }
    }
  }
  return [...by.values()].map(({ values, ...counts }) => {
    const d = declarations.find((x) => declares(x, counts.scorer));
    const passed = d?.gating ? values.filter((v) => passes(d, v)).length : null;
    const numbers = values.flatMap((v) => (v.kind === "number" ? [v.value] : []));
    return {
      ...counts,
      denominator: counts.scored,
      passed,
      passRate: passed === null || counts.scored === 0 ? null : passed / counts.scored,
      mean:
        d?.scale.kind === "numeric" && numbers.length > 0
          ? numbers.reduce((a, b) => a + b, 0) / numbers.length
          : null,
    };
  });
}
