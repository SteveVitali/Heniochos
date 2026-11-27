/**
 * The completion gate (SD-140; ADR-282; REQ-KRN-612, -613, -617, REQ-SCOPE-311; K6 §4.2, §4.4):
 * `verify`'s implementation of `contracts`' `CompletionGate`, answering each finish candidate with
 * a decision as a value. A candidate is never a completion: the required predicate runs on the
 * workspace snapshot read before it, and only a demonstration on a snapshot that did not move
 * meanwhile is an `allow`, with a token over the run, the contract's identity, the candidate's head
 * and that snapshot. `admit` refuses the token once the head or the snapshot has moved. Rounds are
 * finite (`maxRounds` counts the initial round): exhaustion blocks `verification_failed` or
 * `verification_unavailable`, never an allow, and a block is final. A verifier the budget ceiling
 * removed ends with the ceiling's own exit. The candidate's result is never repaired (K3 FO-10).
 * Each decision carries its drafts (T87a): the round's requirement verdict and one task verdict, which
 * the caller commits before it acts. With the run's head reader bound, an allow's token binds the
 * head read once the round's validation records have committed, not the candidate's, since the
 * validation's own effect records move the run's head (T87a ruling 2, amending ADR-282 decision 7).
 *
 * T89 (REQ-KRN-616, -619, -630; ADR-285) makes the gate's spending finite and durable, and its doubt
 * explicit:
 * - Rounds, attempts and the verification deadline stop at their limits with a final block, and none
 *   is replenished: with the run's history bound, each is read back from the record before every
 *   decision (`foldAttempts`), so a restart continues the count, and an `allow` whose admission was
 *   refused (a veto) spends its round like any other.
 * - An attempt in doubt is held: the decision is an `escalate` with no feedback and no drafts, the
 *   attempt keeps its effect's identity, and no new attempt or budget admission is made for it. Only
 *   an authoritative resolution ends the hold: `not_applied` (or `compensated`) frees a fresh attempt
 *   in the same round, and `applied` or `unresolved` is the round's verdict, not-scorable
 *   `evidence_missing`, after which the step is not repeated.
 * - While a subject effect waits for its principal's approval, nothing is validated and nothing is
 *   allowed: a validator's outcome never stands in for the principal's answer.
 */
import {
  type CallOptions,
  type Clock,
  type Digest,
  type EventSeq,
  type Refusal,
  RefusedError,
  type Result,
  type RunRef,
  digest,
  err,
  ok,
  refusal,
  requireSeams,
  systemClock,
  unwrap,
} from "@heniochos/contracts";
import type {
  CompletionDecision,
  CompletionGate,
  CompletionToken,
  FinishCandidate,
  TaskContract,
} from "@heniochos/contracts/harness";
import type { VerifyTaskVerdictBody } from "@heniochos/contracts/measurement";
import type { EventDraft } from "@heniochos/contracts/run";
import {
  type AttemptLimits,
  VERIFICATION_LIMITS,
  type VerificationHistory,
  type VerificationState,
  foldAttempts,
  inDoubt,
} from "./attempts.js";
import { type BoundTaskContract, PART, bindTaskContract } from "./contract.js";
import { requirementVerdictDraft, taskVerdictDraft } from "./drafts.js";
import { type ValidatorBinding, checkValidator, shareRecord } from "./record.js";
import {
  type JudgedValidation,
  type TaskValidator,
  type ValidationResult,
  type ValidationTarget,
  handlingOf,
  isHeld,
  judged,
  verdictOf,
} from "./verdict.js";

export interface CompletionGateConfig {
  /** The run's task contract, bound once at construction. */
  readonly task: TaskContract;
  /** The gate's own bounds (T89), each within `VERIFICATION_LIMITS`. */
  readonly limits?: AttemptLimits;
}
export interface CompletionGateDeps {
  /** The run whose finishes this gate decides. */
  readonly run: RunRef;
  /**
   * The required requirement's validator, its exact oracle (T89: one seam, not a list a gate searches,
   * since C0 admits one required predicate; multi-predicate admission is C1). An unverified contract
   * needs none.
   */
  readonly validator?: TaskValidator;
  /** The workspace's current sealed snapshot, as a digest. */
  readonly snapshot: (options?: CallOptions) => Promise<Digest>;
  /** The run's committed head (T87a ruling 2): an allow's token binds it, read after the round's validation; without it, the candidate's head. */
  readonly head?: (options?: CallOptions) => Promise<EventSeq>;
  /**
   * The run's committed facts (T89; REQ-KRN-616, -619): with them, every counter, the open attempt
   * and the pending approvals are read back from the record before each decision. Without them the
   * gate's counters live in its own process: ephemeral, and not resumed after a restart.
   */
  readonly history?: VerificationHistory;
  /** The clock the verification deadline is read on (default: the host's). */
  readonly clock?: Clock;
}
/** Which bound stopped the gate (T89). */
export type GateLimit = "rounds" | "attempts" | "deadline";
/** The gate, with its bound contract, its bounds and what it has spent. */
export interface VerifyCompletionGate extends CompletionGate {
  readonly task: BoundTaskContract;
  /** The resolved bounds: the contract's rounds, the attempts and the deadline. */
  readonly limits: {
    readonly rounds: number;
    readonly attempts: number;
    readonly deadlineMs: number;
  };
  /** Rounds judged in this process. */
  rounds(): number;
  /** What the gate has spent and what is outstanding (T89): from the record with history bound, else from this process. */
  state(options?: CallOptions): Promise<VerificationState>;
  /** The bound that stopped it, once one has. */
  stopped(): GateLimit | undefined;
}

const key = (v: unknown): string => unwrap(digest(v), PART);
/** Whether two values have one canonical form; a value with none is equal to nothing. */
const same = (a: unknown, b: unknown): boolean => {
  const [x, y] = [digest(a), digest(b)];
  return x.ok && y.ok && x.value === y.value;
};
const within = (v: unknown, max: number): boolean =>
  Number.isSafeInteger(v) && (v as number) >= 1 && (v as number) <= max;
/** A decision that waits: no feedback, no verdict, nothing to commit; the run stays open. */
const HOLD: CompletionDecision = Object.freeze({ kind: "escalate", feedback: [], drafts: [] });

/**
 * `createCompletionGate`: binds the task contract (`task_invalid` at its first issue's field) and
 * pairs the required requirement with its validator (`validator_missing`, or `checkValidator`'s
 * code for a validator that is not its exact oracle). A bound outside `VERIFICATION_LIMITS` refuses
 * `config_invalid` at its key. Each refusal throws `RefusedError`.
 */
export function createCompletionGate(
  config: CompletionGateConfig,
  deps: CompletionGateDeps,
): VerifyCompletionGate {
  requireSeams(PART, deps, ["run", "snapshot"]);
  const bound = bindTaskContract(config?.task);
  if (!bound.ok) {
    const [first] = bound.error;
    throw new RefusedError(
      PART,
      refusal("task_invalid", first?.message ?? "the task contract is invalid", [
        "config",
        "task",
        ...(first?.path ?? []),
      ]),
    );
  }
  const task = bound.value;
  const maxRounds = task.contract.maxRounds;
  const limits = {
    rounds: maxRounds,
    attempts: config.limits?.attempts ?? maxRounds,
    deadlineMs: config.limits?.deadlineMs ?? VERIFICATION_LIMITS.deadlineMs,
  };
  for (const k of ["attempts", "deadlineMs"] as const) {
    if (!within(limits[k], VERIFICATION_LIMITS[k])) {
      throw new RefusedError(
        PART,
        refusal("config_invalid", `limits.${k} is an integer from 1 to ${VERIFICATION_LIMITS[k]}`, [
          "config",
          "limits",
          k,
        ]),
      );
    }
  }
  const pairs = task.required.map((requirement) => {
    const v = deps.validator;
    if (!v || v.binding?.instance !== requirement.oracle.instance) {
      throw new RefusedError(
        PART,
        refusal("validator_missing", "the required requirement has its validator", [
          "deps",
          "validator",
        ]),
      );
    }
    const checked = checkValidator(v.binding, requirement);
    if (!checked.ok) {
      throw new RefusedError(PART, checked.error);
    }
    return { requirement, validator: v };
  });
  const clock = deps.clock ?? systemClock;
  const issued = new Set<Digest>();
  // This process's own count: the state, when no history is bound.
  let memory: VerificationState = { durable: false, rounds: 0, attempts: 0, pending: [] };
  let final: CompletionDecision | undefined;
  let stop: GateLimit | undefined;

  const state = (options: CallOptions = {}): Promise<VerificationState> =>
    deps.history ? foldAttempts(deps.history, deps.run, options) : Promise.resolve(memory);
  const mint = (head: EventSeq, snapshot: Digest): CompletionToken => {
    const body = { run: deps.run, task: task.identity, head, snapshot };
    const token = { ...body, digest: key(body) as Digest };
    issued.add(token.digest);
    return token;
  };
  /** A decision's drafts: the round's requirement verdict, when one ran, then the task verdict over it. */
  const drafts = (
    decision: VerifyTaskVerdictBody["decision"],
    judged?: {
      readonly target: ValidationTarget;
      readonly ran?: {
        readonly instance: ValidatorBinding["instance"];
        readonly result: JudgedValidation;
      };
      readonly token?: CompletionToken;
    },
  ): readonly EventDraft[] => {
    const ran = judged?.ran;
    const verdicts = ran ? [{ validator: ran.instance, verdict: ran.result.verdict }] : [];
    return [
      ...(ran
        ? [requirementVerdictDraft(ran.instance, ran.result.verdict, ran.result.record)]
        : []),
      taskVerdictDraft({
        task: task.identity,
        verdicts,
        decision,
        ...(judged
          ? { target: judged.target, fence: judged.token?.head ?? judged.target.head }
          : {}),
        ...(judged?.token ? { token: judged.token } : {}),
      }),
    ];
  };
  /** A judged result standing in for a step: its shared record of `o`, its verdict and its handling. */
  const instead = (
    pair: (typeof pairs)[number],
    target: ValidationTarget,
    o: Parameters<typeof shareRecord>[2],
    unrepeatable = false,
  ): JudgedValidation => {
    const { requirement, validator } = pair;
    const declaration = validator.binding.validator.declaration;
    const record = unwrap(shareRecord(declaration, judged(target), o), PART);
    const verdict = verdictOf(requirement, declaration, { record });
    return { verdict, handling: handlingOf(verdict, validator.binding, unrepeatable), record };
  };

  /** One attempt of the required predicate on `target`, with a moved snapshot read as stale evidence. */
  async function validate(
    pair: (typeof pairs)[number],
    target: ValidationTarget,
    options: CallOptions,
  ): Promise<ValidationResult> {
    let result: ValidationResult;
    try {
      result = await pair.validator.validate(pair.requirement, target, options);
    } catch {
      return instead(pair, target, { kind: "errored", code: "validator_threw" });
    }
    if (isHeld(result)) {
      return result;
    }
    const now = await deps.snapshot(options);
    const ran = result.record !== undefined;
    return ran && now !== target.snapshot
      ? {
          ...instead(pair, target, {
            kind: "not-scorable",
            reason: "evidence_stale",
            cause: "task",
          }),
          ...(result.effect ? { effect: result.effect } : {}),
        }
      : result;
  }
  /** The final block a spent bound gives: failed when the last verdict refuted the predicate, else unavailable. */
  const limited = (
    which: GateLimit,
    s: VerificationState,
    target: ValidationTarget,
  ): CompletionDecision => {
    stop = which;
    const reason = s.last === "refuted" ? "verification_failed" : "verification_unavailable";
    final = {
      kind: "block",
      reason,
      feedback: [],
      drafts: drafts({ kind: "block", blocked: reason }, { target }),
    };
    return final;
  };

  return {
    task,
    limits,
    required: task.required.length > 0,
    rounds: () => memory.rounds,
    state,
    stopped: () => stop,
    async beforeFinish(candidate: FinishCandidate, options: CallOptions = {}) {
      if (final) {
        return final;
      }
      if (!same(candidate?.run, deps.run) || !Number.isSafeInteger(candidate?.head)) {
        const reason = "verification_unavailable";
        const unjudged = drafts({ kind: "block", blocked: reason });
        return { kind: "block", reason, feedback: [], drafts: unjudged };
      }
      const [pair] = pairs;
      if (!pair) {
        const verification = { required: false, status: "not-run" } as const;
        const snapshot = await deps.snapshot(options);
        const token = mint(candidate.head, snapshot);
        const target = { run: deps.run, head: candidate.head, snapshot };
        const allowed = drafts({ kind: "allow" }, { target, token });
        return { kind: "allow", verification, token, feedback: [], drafts: allowed };
      }
      const s = await state(options);
      // A principal's pending answer is the principal's alone (REQ-KRN-630): validate nothing, allow nothing.
      if (s.pending.length > 0) {
        return HOLD;
      }
      const target = {
        run: deps.run,
        head: candidate.head,
        snapshot: await deps.snapshot(options),
      };
      const round = s.rounds + 1;
      if (s.open && inDoubt(s.open)) {
        return HOLD;
      }
      let result: JudgedValidation;
      if (s.open && s.open.resolution !== "not_applied" && s.open.resolution !== "compensated") {
        // An authoritative end whose evidence is not in hand: the round's verdict, never re-run.
        const missing = { kind: "not-scorable", reason: "evidence_missing" } as const;
        result = instead(pair, target, { ...missing, cause: "infrastructure" }, true);
      } else {
        // A new round, or a fresh attempt in the open round once its attempt is known not to have run.
        if (!s.open && s.rounds >= limits.rounds) {
          return limited("rounds", s, target);
        }
        if (s.attempts >= limits.attempts) {
          return limited("attempts", s, target);
        }
        const now = clock.now();
        if (s.started !== undefined && now >= s.started + limits.deadlineMs) {
          return limited("deadline", s, target);
        }
        const attempted = await validate(pair, target, options);
        memory = { ...memory, attempts: memory.attempts + 1, started: memory.started ?? now };
        if (isHeld(attempted)) {
          memory = { ...memory, open: attempted.held };
          return HOLD;
        }
        result = attempted;
      }
      const { open: _, ...rest } = memory;
      memory = { ...rest, rounds: memory.rounds + 1, last: result.verdict.status };
      const feedback = result.record ? [result.record.outcome] : [];
      const ran = { instance: pair.validator.binding.instance, result };
      if (result.exhausted) {
        const exhausted = drafts({ kind: "exhausted" }, { target, ran });
        final = { kind: "exhausted", outcome: result.exhausted, feedback, drafts: exhausted };
        return final;
      }
      if (result.handling === "pass") {
        const verification = { required: true, status: "passed" } as const;
        // The head after the round's own validation records (T87a ruling 2), else the candidate's.
        const head = deps.head ? await deps.head(options) : candidate.head;
        const token = mint(head, target.snapshot);
        const allowed = drafts({ kind: "allow" }, { target, ran, token });
        return { kind: "allow", verification, token, feedback, drafts: allowed };
      }
      if (round < maxRounds && result.handling !== "block") {
        return result.handling === "retry"
          ? {
              kind: "retry",
              round,
              rounds: maxRounds,
              feedback,
              drafts: drafts({ kind: "retry", round, rounds: maxRounds }, { target, ran }),
            }
          : { kind: "escalate", feedback, drafts: drafts({ kind: "escalate" }, { target, ran }) };
      }
      const failed = result.verdict.status === "refuted";
      const reason = failed ? "verification_failed" : "verification_unavailable";
      final = {
        kind: "block",
        reason,
        feedback,
        drafts: drafts({ kind: "block", blocked: reason }, { target, ran }),
      };
      return final;
    },
    async admit(
      token: CompletionToken,
      current: { readonly head: EventSeq },
      options: CallOptions = {},
    ): Promise<Result<CompletionToken, Refusal>> {
      const body = {
        run: token?.run,
        task: token?.task,
        head: token?.head,
        snapshot: token?.snapshot,
      };
      const genuine = digest(body);
      if (
        !genuine.ok ||
        genuine.value !== token?.digest ||
        !issued.has(token.digest) ||
        token.task !== task.identity ||
        !same(token.run, deps.run)
      ) {
        return err(refusal("token_invalid", "the token is not one this gate issued", ["token"]));
      }
      if (current?.head !== token.head) {
        return err(refusal("completion_stale", "the run's head moved after the verdict", ["head"]));
      }
      if ((await deps.snapshot(options)) !== token.snapshot) {
        return err(
          refusal("completion_stale", "the workspace changed after the verdict", ["snapshot"]),
        );
      }
      issued.delete(token.digest);
      return ok(token);
    },
  };
}
