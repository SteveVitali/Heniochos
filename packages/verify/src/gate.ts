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
 */
import {
  type CallOptions,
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
import { type BoundTaskContract, PART, bindTaskContract } from "./contract.js";
import { requirementVerdictDraft, taskVerdictDraft } from "./drafts.js";
import { type ValidatorBinding, checkValidator, shareRecord } from "./record.js";
import {
  type TaskValidator,
  type ValidationResult,
  type ValidationTarget,
  handlingOf,
  judged,
  verdictOf,
} from "./verdict.js";

export interface CompletionGateConfig {
  /** The run's task contract, bound once at construction. */
  readonly task: TaskContract;
}
export interface CompletionGateDeps {
  /** The run whose finishes this gate decides. */
  readonly run: RunRef;
  /** One validator per required requirement, each its exact oracle. */
  readonly validators: readonly TaskValidator[];
  /** The workspace's current sealed snapshot, as a digest. */
  readonly snapshot: (options?: CallOptions) => Promise<Digest>;
  /** The run's committed head (T87a ruling 2): an allow's token binds it, read after the round's validation; without it, the candidate's head. */
  readonly head?: (options?: CallOptions) => Promise<EventSeq>;
}
/** The gate, with its bound contract and the rounds it has run so far. */
export interface VerifyCompletionGate extends CompletionGate {
  readonly task: BoundTaskContract;
  rounds(): number;
}

const key = (v: unknown): string => unwrap(digest(v), PART);
/** Whether two values have one canonical form; a value with none is equal to nothing. */
const same = (a: unknown, b: unknown): boolean => {
  const [x, y] = [digest(a), digest(b)];
  return x.ok && y.ok && x.value === y.value;
};

/**
 * `createCompletionGate`: binds the task contract (`task_invalid` at its first issue's field) and
 * pairs each required requirement with its validator (`validator_missing`, or `checkValidator`'s
 * code for a validator that is not its exact oracle). Each refusal throws `RefusedError`.
 */
export function createCompletionGate(
  config: CompletionGateConfig,
  deps: CompletionGateDeps,
): VerifyCompletionGate {
  requireSeams(PART, deps, ["run", "validators", "snapshot"]);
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
  const pairs = task.required.map((requirement) => {
    const v = deps.validators.find((x) => x.binding?.instance === requirement.oracle.instance);
    if (!v) {
      throw new RefusedError(
        PART,
        refusal("validator_missing", "each required requirement has its validator", [
          "deps",
          "validators",
        ]),
      );
    }
    const checked = checkValidator(v.binding, requirement);
    if (!checked.ok) {
      throw new RefusedError(PART, checked.error);
    }
    return { requirement, validator: v };
  });
  const maxRounds = task.contract.maxRounds;
  const issued = new Set<Digest>();
  let round = 0;
  let final: CompletionDecision | undefined;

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
        readonly result: ValidationResult;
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

  /** One round of the required predicate on `target`, with a moved snapshot read as stale evidence. */
  async function validate(
    pair: (typeof pairs)[number],
    target: ValidationTarget,
    options: CallOptions,
  ): Promise<ValidationResult> {
    const { requirement, validator } = pair;
    const declaration = validator.binding.validator.declaration;
    const instead = (o: Parameters<typeof shareRecord>[2]): ValidationResult => {
      const record = unwrap(shareRecord(declaration, judged(target), o), PART);
      const verdict = verdictOf(requirement, declaration, { record });
      return { verdict, handling: handlingOf(verdict, validator.binding), record };
    };
    let result: ValidationResult;
    try {
      result = await validator.validate(requirement, target, options);
    } catch {
      return instead({ kind: "errored", code: "validator_threw" });
    }
    const now = await deps.snapshot(options);
    const ran = result.record !== undefined;
    return ran && now !== target.snapshot
      ? {
          ...instead({ kind: "not-scorable", reason: "evidence_stale", cause: "task" }),
          ...(result.effect ? { effect: result.effect } : {}),
        }
      : result;
  }

  return {
    task,
    required: task.required.length > 0,
    rounds: () => round,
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
      round += 1;
      const target = {
        run: deps.run,
        head: candidate.head,
        snapshot: await deps.snapshot(options),
      };
      const result = await validate(pair, target, options);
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
