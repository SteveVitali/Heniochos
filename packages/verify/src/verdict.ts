/**
 * Requirement verdicts and their handling (SD-140; ADR-282; REQ-KRN-609, REQ-KRN-610; K6 §4.1, §4.4).
 * A verdict is `demonstrated`, `refuted` (the one behavioural failure: a scored value the pass rule
 * rejects) or `unproven`, whose detail keeps unsupported, inconclusive, not-scorable, not-run and
 * instrument-error apart from failure and from each other. A signal demonstrates only its tested
 * predicate within admitted coverage: a run whose coverage is unmet records not-scorable
 * `evidence_incomplete`, never a pass, so its verdict stays unproven. The
 * handling is the validator's declared policy: a failure takes `onFail`, every non-behavioural
 * verdict `onNotScorable`, and an unrecoverable one (unsupported, not run, or an irreversible step
 * that may have partly run) blocks whatever the policy says, so no retry repeats an irreversible
 * validation step. An attempt whose outcome is in doubt reaches no verdict at all: it is held (T89).
 */
import {
  type CallOptions,
  type Digest,
  type EventSeq,
  type ImmutableRef,
  type RunRef,
  digest,
  unwrap,
} from "@heniochos/contracts";
import type { ScoreRecord, ScoreValue, ScorerDeclaration } from "@heniochos/contracts/measurement";
import type { AttemptRef, EffectView, TerminalOutcome } from "@heniochos/contracts/run";
import { PART, type Requirement } from "./contract.js";
import { type ValidatorBinding, passes } from "./record.js";

/** K6 §4.1's verdict statuses and the details of an unproven one. */
export const VERDICT_STATUSES = ["demonstrated", "refuted", "unproven"] as const;
export const UNPROVEN_DETAILS = [
  "unsupported",
  "inconclusive",
  "not-scorable",
  "not-run",
  "instrument-error",
] as const;
export type UnprovenDetail = (typeof UNPROVEN_DETAILS)[number];
/** What a verdict does next: the declared policies, plus `pass`. */
export const HANDLINGS = ["pass", "retry", "block", "escalate"] as const;
export type Handling = (typeof HANDLINGS)[number];

/** One requirement's verdict, with the coverage adequacy its demonstration is limited to. */
export type RequirementVerdict =
  | {
      readonly status: "demonstrated";
      readonly requirement: string;
      readonly adequacy: Requirement["coverage"]["adequacy"];
    }
  | { readonly status: "refuted"; readonly requirement: string }
  | {
      readonly status: "unproven";
      readonly requirement: string;
      readonly detail: UnprovenDetail;
      /** The record's reason code, or a code of `verify`'s own for a step that never recorded one. */
      readonly reason: string;
    };

/**
 * REQ-KRN-609, -610: the verdict a record gives `requirement` under the validator's pass rule;
 * without a record, the step did not run, for `notRun`.
 */
export function verdictOf(
  requirement: Requirement,
  declaration: ScorerDeclaration,
  observed: { readonly record: ScoreRecord } | { readonly notRun: string },
): RequirementVerdict {
  const id = requirement.id;
  if ("notRun" in observed) {
    return { status: "unproven", requirement: id, detail: "not-run", reason: observed.notRun };
  }
  const { outcome } = observed.record;
  if (outcome.kind === "errored") {
    const reason = outcome.reason.code;
    return { status: "unproven", requirement: id, detail: "instrument-error", reason };
  }
  if (outcome.kind === "not-scorable") {
    const code = outcome.reason.code;
    const detail = code === "unsupported" || code === "inconclusive" ? code : "not-scorable";
    return { status: "unproven", requirement: id, detail, reason: code };
  }
  return passes(declaration, outcome.raw as ScoreValue)
    ? { status: "demonstrated", requirement: id, adequacy: requirement.coverage.adequacy }
    : { status: "refuted", requirement: id };
}

/** Whether a fresh round could change an unproven verdict: not for an unsupported predicate, a step that did not run, or an irreversible step that may have partly run. */
const recoverable = (v: RequirementVerdict, unrepeatable: boolean): boolean =>
  !unrepeatable &&
  !(v.status === "unproven" && (v.detail === "unsupported" || v.detail === "not-run"));

/** REQ-KRN-609: the declared handling of `verdict`. */
export function handlingOf(
  verdict: RequirementVerdict,
  binding: ValidatorBinding,
  unrepeatable = false,
): Handling {
  if (verdict.status === "demonstrated") {
    return "pass";
  }
  const policy = verdict.status === "refuted" ? binding.onFail : binding.validator.onNotScorable;
  return policy === "block" || recoverable(verdict, unrepeatable) ? policy : "block";
}

/** What a validation judges: the run, its committed head, and the workspace snapshot read before it ran. */
export interface ValidationTarget {
  readonly run: RunRef;
  readonly head: EventSeq;
  readonly snapshot: Digest;
}
/**
 * The reference a validation's record targets: the judged run, head and snapshot, by digest, under
 * a schema reference whose digest is that of its field list (no committed schema; part-local).
 */
export function judged(target: ValidationTarget): ImmutableRef {
  const schema = {
    id: "heniochos/verify/validation-target@1",
    fields: ["run", "head", "snapshot"],
  };
  return {
    schema: { id: schema.id, digest: unwrap(digest(schema.fields), PART) },
    digest: unwrap(digest(target), PART),
  };
}
/** One validation of one requirement that reached a verdict: its verdict and handling, its shared record and its settled effect when it ran. */
export interface JudgedValidation {
  readonly verdict: RequirementVerdict;
  readonly handling: Handling;
  readonly record?: ScoreRecord;
  readonly effect?: EffectView;
  /** The budget ceiling's own exit when the ceiling refused the validation (REQ-SCOPE-311). */
  readonly exhausted?: Extract<TerminalOutcome, { readonly kind: "budget_exhausted" }>;
}
/**
 * An attempt held in doubt (T89; REQ-KRN-619): its effect may have run and no authoritative result
 * says how (a lost response, an unacknowledged cooperative stop), so it keeps its identity, the
 * validator's effect and its durable attempt (`contracts`' `AttemptRef`), and its holds, and no
 * record or verdict is made for it.
 */
export interface HeldValidation {
  readonly held: AttemptRef;
  readonly effect: EffectView;
}
/** One validation: judged, or held until an authoritative result resolves it. */
export type ValidationResult = JudgedValidation | HeldValidation;
/** Whether `result` is held, with no verdict. */
export const isHeld = (result: ValidationResult): result is HeldValidation => "held" in result;
/** A validator as the completion gate runs it: its control contract and one validation of its requirement. */
export interface TaskValidator {
  readonly binding: ValidatorBinding;
  validate(
    requirement: Requirement,
    target: ValidationTarget,
    options?: CallOptions,
  ): Promise<ValidationResult>;
}
