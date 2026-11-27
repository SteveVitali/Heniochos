/**
 * Finite, durable verification attempts (T89; REQ-KRN-616, REQ-KRN-619; K6 §4.3, §4.4). A gate's
 * counters are facts of the run, not of the process: `foldAttempts` reads them back from the run's
 * committed records through the injected history reader, so a restart or a repeated veto never
 * replenishes them.
 * - A round is judged when its `verify.task.verdict` carries a requirement verdict (T87a's drafts).
 * - An attempt is one validation effect, counted from the run's effect gate's own
 *   `effects.effect.intended` record for the test-command tool, which is durable before the command
 *   is dispatched (T37's CG-1 and CG-2). `verify` re-mints no receipt of its own (K6 §4.5), so the
 *   registry's `verify.attempt.requested` and `.finished` stay unstated at C0.
 * - The verification deadline is absolute: the first attempt's commit time plus the gate's limit.
 * - The open attempt is the latest validation effect with no verdict after it, with its marker,
 *   settle and resolution: an attempt in doubt until a resolution says how it ended.
 * - A subject effect with an approval request and no marker or settle is pending its principal.
 */
import type { CallOptions, RunRef } from "@heniochos/contracts";
import type { VerifyTaskVerdictBody } from "@heniochos/contracts/measurement";
import type {
  AttemptRef,
  EffectDispatchedBody,
  EffectIntendedBody,
  EffectOutcome,
  EffectResolvedBody,
  EffectSettledBody,
  LedgerReader,
} from "@heniochos/contracts/run";
import { VERDICT_KINDS } from "./drafts.js";
import { TEST_COMMAND_TOOL } from "./test-command.js";
import type { RequirementVerdict } from "./verdict.js";

/** The kinds the fold reads: the gate's task verdicts, and the effect and approval records of the run's effect gate. */
export const ATTEMPT_KINDS = Object.freeze([
  VERDICT_KINDS.task,
  "effects.effect.intended",
  "effects.effect.dispatched",
  "effects.effect.settled",
  "effects.effect.resolved",
  "authority.approval.requested",
] as const);
/**
 * K6 §4.4's C0 bounds on one gate: at most 64 attempts per required predicate (the contract's
 * `maxRounds` bound) and 180 s of verification wall time, a deadline counted from the first attempt.
 */
export const VERIFICATION_LIMITS = Object.freeze({ attempts: 64, deadlineMs: 180_000 });
/** A gate's own bounds, each at most its `VERIFICATION_LIMITS` value: attempts default to the contract's `maxRounds`. */
export interface AttemptLimits {
  readonly attempts?: number;
  readonly deadlineMs?: number;
}
/** The run's committed facts, as the gate reads them back. */
export type VerificationHistory = Pick<LedgerReader, "events">;

/** The latest validation attempt with no verdict after it, as far as its effect's records go: its effect, and its durable attempt (0 before its marker commits). */
export interface OpenAttempt {
  readonly effect: AttemptRef["effect"];
  readonly attempt: number;
  readonly settled?: EffectOutcome;
  readonly resolution?: EffectResolvedBody["resolution"];
}
/** What a gate has spent and what is outstanding, from the record (`durable`) or from its own process. */
export interface VerificationState {
  readonly durable: boolean;
  /** Rounds judged: each a task verdict over a requirement verdict. */
  readonly rounds: number;
  /** Validation effects begun, each one attempt and one budget admission. */
  readonly attempts: number;
  /** When the first attempt began, in ms since the epoch: the deadline's anchor. */
  readonly started?: number;
  /** The status of the last judged round's verdict. */
  readonly last?: RequirementVerdict["status"];
  readonly open?: OpenAttempt;
  /** The subject's effects whose approval is pending, by ordinal. */
  readonly pending: readonly number[];
}

interface Fold {
  validation: boolean;
  approval: boolean;
  attempt: number;
  settled?: EffectOutcome;
  resolution?: EffectResolvedBody["resolution"];
}

/** Whether an open attempt is still in doubt: no resolution, and no settle that says how it ended. */
export function inDoubt(open: OpenAttempt): boolean {
  const s = open.settled;
  return (
    open.resolution === undefined &&
    (s === undefined || s.kind === "unknown" || (s.kind === "timeout" && !s.acknowledged))
  );
}

/** REQ-KRN-616, -619: a gate's counters and its open and pending effects, folded from `run`'s committed records. */
export async function foldAttempts(
  history: VerificationHistory,
  run: RunRef,
  options: CallOptions = {},
): Promise<VerificationState> {
  const effects = new Map<number, Fold>();
  let rounds = 0;
  let attempts = 0;
  let started: number | undefined;
  let last: RequirementVerdict["status"] | undefined;
  let open: number | undefined;
  for await (const e of history.events(run, { ...options, kinds: ATTEMPT_KINDS })) {
    const n = e.scope.effect;
    if (e.kind === VERDICT_KINDS.task) {
      const [verdict] = (e.payload as VerifyTaskVerdictBody).verdicts;
      if (verdict) {
        rounds += 1;
        last = verdict.status;
        open = undefined;
      }
      continue;
    }
    if (n === undefined) {
      continue;
    }
    const r = effects.get(n) ?? { validation: false, approval: false, attempt: 0 };
    effects.set(n, r);
    if (e.kind === "effects.effect.intended") {
      r.validation = (e.payload as EffectIntendedBody).tool?.id === TEST_COMMAND_TOOL;
      if (r.validation) {
        attempts += 1;
        started ??= Date.parse(e.at);
        open = n;
      }
    } else if (e.kind === "authority.approval.requested") {
      r.approval = true;
    } else if (e.kind === "effects.effect.dispatched") {
      r.attempt = Math.max(r.attempt, (e.payload as EffectDispatchedBody).attempt);
    } else if (e.kind === "effects.effect.settled") {
      r.settled = (e.payload as EffectSettledBody).outcome;
    } else {
      r.resolution = (e.payload as EffectResolvedBody).resolution;
    }
  }
  const o = open === undefined ? undefined : (effects.get(open) as Fold);
  const pending = [...effects]
    .filter(([, r]) => !r.validation && r.approval && r.attempt === 0 && !r.settled)
    .map(([n]) => n);
  return {
    durable: true,
    rounds,
    attempts,
    ...(started === undefined || Number.isNaN(started) ? {} : { started }),
    ...(last ? { last } : {}),
    ...(o && open !== undefined
      ? {
          open: {
            effect: { run, ordinal: open as AttemptRef["effect"]["ordinal"] },
            attempt: o.attempt,
            ...(o.settled ? { settled: o.settled } : {}),
            ...(o.resolution ? { resolution: o.resolution } : {}),
          },
        }
      : {}),
    pending,
  };
}
