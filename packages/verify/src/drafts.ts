/**
 * The verdict drafts (T87a; SD-140; ADR-282 decision 2; K6 §4.5): `verify`'s builders of its two
 * stated kinds. The gate's decisions carry their output in `drafts`, and the caller that holds the
 * run's writer commits them before it acts, so a verdict is actionable only once durable; the kernel
 * builds no `verify.*` body. `verify.requirement.verdict` holds one validator's verdict with the
 * shared record it rests on, bounded, so the record's T5 outcome is rebuilt from the committed fact
 * alone; `verify.task.verdict` holds the gate's whole decision, its token on `allow` only.
 */
import type { Digest, EventSeq, SchemaRef } from "@heniochos/contracts";
import type { CompletionToken } from "@heniochos/contracts/harness";
import type {
  ScoreRecord,
  ScoreValue,
  VerifyRequirementVerdictBody,
  VerifyTaskVerdictBody,
} from "@heniochos/contracts/measurement";
import type { EventDraft } from "@heniochos/contracts/run";
import type { ValidatorBinding } from "./record.js";
import type { RequirementVerdict, ValidationTarget } from "./verdict.js";

/** The two kinds `verify` states at C0. */
export const VERDICT_KINDS = Object.freeze({
  requirement: "verify.requirement.verdict",
  task: "verify.task.verdict",
} as const);
/** The committed body schemas the drafts name; a test holds each digest equal to its file. */
export const VERDICT_SCHEMAS = Object.freeze({
  requirement: {
    id: "heniochos/verify/requirement-verdict@1",
    digest: "sha256:3cf0ebce6e8f362f683115b8288bbf38d5fdd544908a8937103ec8875b951e0a",
  },
  task: {
    id: "heniochos/verify/task-verdict@1",
    digest: "sha256:aed583afdf4bcda72de840a8ddd6dfadd993ac86633c2d7e94ffa2e0a9418ab6",
  },
} as const satisfies Record<string, SchemaRef>);

type BoundedRecord = NonNullable<VerifyRequirementVerdictBody["record"]>;
/** A shared record in the body's bounded form: a scored value, or a reason's code, schema and details by reference. */
function bounded(record: ScoreRecord): BoundedRecord {
  const head = { scorer: record.scorer, declaration: record.declaration };
  const o = record.outcome;
  if (o.kind === "scored") {
    return {
      ...head,
      outcome: "scored",
      target: o.target,
      scale: o.scale,
      value: o.raw as ScoreValue,
      evidence: [...o.evidence],
    };
  }
  const { detailsRef, ...error } = o.reason;
  return {
    ...head,
    outcome: o.kind,
    target: o.target,
    cause: o.cause,
    error,
    ...(record.notScorable ? { notScorable: record.notScorable } : {}),
    ...(detailsRef ? { details: detailsRef } : {}),
    evidence: [],
  };
}

/** `verify.requirement.verdict`: `validator`'s verdict on its requirement, with the record it rests on (none when the step did not run). */
export function requirementVerdictDraft(
  validator: ValidatorBinding["instance"],
  verdict: RequirementVerdict,
  record?: ScoreRecord,
): EventDraft {
  const payload: VerifyRequirementVerdictBody = {
    validator,
    requirement: verdict.requirement,
    status: verdict.status,
    ...(verdict.status === "demonstrated" ? { adequacy: verdict.adequacy } : {}),
    ...(verdict.status === "unproven" ? { detail: verdict.detail, code: verdict.reason } : {}),
    ...(record ? { record: bounded(record) } : {}),
  };
  return { kind: VERDICT_KINDS.requirement, schema: VERDICT_SCHEMAS.requirement, payload };
}

/** What one task verdict states: the contract, the judged target, the round's verdicts, the decision, its fence and token. */
export interface TaskVerdict {
  readonly task: Digest;
  /** The judged run, the candidate's head and the snapshot; absent for a candidate the gate could not judge. */
  readonly target?: ValidationTarget;
  readonly verdicts: readonly {
    readonly validator: ValidatorBinding["instance"];
    readonly verdict: RequirementVerdict;
  }[];
  readonly decision: VerifyTaskVerdictBody["decision"];
  /** The head the decision binds: an allow's token head, else the target's. */
  readonly fence?: EventSeq;
  readonly token?: CompletionToken;
}
/** `verify.task.verdict`: the gate's decision on one candidate; a token is recorded on `allow` only. */
export function taskVerdictDraft(v: TaskVerdict): EventDraft {
  const allowed = v.decision.kind === "allow" && v.token !== undefined;
  const payload: VerifyTaskVerdictBody = {
    task: v.task,
    ...(v.target ? { target: v.target } : {}),
    verdicts: v.verdicts.map(({ validator, verdict }) => ({
      validator,
      requirement: verdict.requirement,
      status: verdict.status,
    })),
    decision: v.decision,
    ...(v.fence === undefined ? {} : { fence: v.fence }),
    ...(allowed ? { token: v.token } : {}),
  };
  return { kind: VERDICT_KINDS.task, schema: VERDICT_SCHEMAS.task, payload };
}
