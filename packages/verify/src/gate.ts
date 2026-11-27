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
 * Decisions carry no verdict drafts yet: their kinds and their recording are T87a's.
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
import { type BoundTaskContract, PART, bindTaskContract } from "./contract.js";
import { checkValidator, shareRecord } from "./record.js";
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
const decided = { feedback: [], drafts: [] } as const;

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
        return { kind: "block", reason: "verification_unavailable", ...decided };
      }
      const [pair] = pairs;
      if (!pair) {
        const verification = { required: false, status: "not-run" } as const;
        const token = mint(candidate.head, await deps.snapshot(options));
        return { kind: "allow", verification, token, ...decided };
      }
      round += 1;
      const target = {
        run: deps.run,
        head: candidate.head,
        snapshot: await deps.snapshot(options),
      };
      const result = await validate(pair, target, options);
      const feedback = result.record ? [result.record.outcome] : [];
      if (result.exhausted) {
        final = { kind: "exhausted", outcome: result.exhausted, feedback, drafts: [] };
        return final;
      }
      if (result.handling === "pass") {
        const verification = { required: true, status: "passed" } as const;
        const token = mint(candidate.head, target.snapshot);
        return { kind: "allow", verification, token, feedback, drafts: [] };
      }
      if (round < maxRounds && result.handling !== "block") {
        return result.handling === "retry"
          ? { kind: "retry", round, rounds: maxRounds, feedback, drafts: [] }
          : { kind: "escalate", feedback, drafts: [] };
      }
      const failed = result.verdict.status === "refuted";
      final = {
        kind: "block",
        reason: failed ? "verification_failed" : "verification_unavailable",
        feedback,
        drafts: [],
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
