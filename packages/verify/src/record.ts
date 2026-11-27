/**
 * The shared result record and the two control contracts over it (SD-140; ADR-282; REQ-KRN-608,
 * REQ-KRN-609; K6 §4.1). Validators and scorers both emit T86's `ScoreRecord`, which carries
 * exactly one T5 outcome under its scorer's declaration; neither redeclares it. A scorer's contract
 * is its declaration alone: it judges a frozen subject, with no task binding and no handling. A
 * validator adds the pass rule (its gating threshold) and the block, retry or escalate policy for a
 * failure and for a not-scorable result, each of which must agree with the requirement it is bound
 * to, by the requirement's exact oracle identity.
 */
import {
  type Digest,
  type ImmutableRef,
  type OutcomeRecord,
  type Refusal,
  type Result,
  type SchemaRef,
  digest,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { ComponentIdentity } from "@heniochos/contracts/compose";
import {
  NOT_SCORABLE_HANDLING,
  NOT_SCORABLE_REASONS,
  type NotScorableReason,
  type ScoreRecord,
  type ScoreValue,
  type ScorerDeclaration,
  type ValidatorDeclaration,
} from "@heniochos/contracts/measurement";
import type { Requirement } from "./contract.js";

/** The committed schemas a record references (T86's files); a test holds each digest equal to its file. */
export const RECORD_SCHEMAS = Object.freeze({
  declaration: {
    id: "heniochos/scorer-declaration@1",
    digest: "sha256:9839c9fb525b62b7d26e0c7b48e1ead077b5bf8b9f3201015dc27096ce5b0cc1",
  },
  notScorable: {
    id: "heniochos/not-scorable-reason@1",
    digest: "sha256:665f8d028ad7af3f6296a741fee870a4542d2148ad44c4dbdbc6f707dc479cf3",
  },
} as const satisfies Record<string, SchemaRef>);
/** The instrument errors `verify` observes itself (part-local codes; no registered domain). */
export const INSTRUMENT_ERRORS = ["receipt_invalid", "command_killed", "validator_threw"] as const;
export type InstrumentError = (typeof INSTRUMENT_ERRORS)[number];
/** K6:257's reasons, the ones `verify` records, each under its own note's qualifier. */
export type VerifyReason = Extract<NotScorableReason, { readonly qualifier: "K6" }>["value"];

/** A validator's control contract: the oracle it is, its declared pass rule and its two policies. */
export interface ValidatorBinding {
  readonly instance: Requirement["oracle"]["instance"];
  readonly component: ComponentIdentity;
  readonly configDigest: Digest;
  /** The pass rule (a gating declaration with its threshold) and the not-scorable policy. */
  readonly validator: ValidatorDeclaration;
  readonly onFail: Requirement["onFail"];
}

const no = (code: string, reason: string, path: readonly (string | number)[]) =>
  err(refusal(code, reason, path));
const same = (a: unknown, b: unknown) => {
  const [x, y] = [digest(a), digest(b)];
  return x.ok && y.ok && x.value === y.value;
};
type Scale = ScorerDeclaration["scale"];
type Threshold = NonNullable<ScorerDeclaration["threshold"]>;
const level = (scale: Scale, x: unknown): number =>
  typeof x === "number"
    ? x
    : scale.kind === "ordinal" && typeof x === "string"
      ? scale.levels.indexOf(x)
      : Number.NaN;
/** Whether `t` is a threshold of `scale`'s kind and inside it. */
function fits(scale: Scale, t: Threshold): boolean {
  if (scale.kind === "binary") {
    return typeof t === "boolean";
  }
  if (scale.kind === "categorical") {
    const categories: readonly string[] = Array.isArray(t) ? t : [];
    return categories.length > 0 && categories.every((c) => scale.categories.includes(c));
  }
  const v = level(scale, t);
  return scale.kind === "ordinal" ? v >= 0 : Number.isFinite(v) && v >= scale.min && v <= scale.max;
}

/**
 * REQ-KRN-609: admits a validator binding when it declares its pass rule (a gating threshold that
 * fits its scale) and both policies; with `requirement`, when it is that requirement's exact oracle
 * (instance, component and configuration digest) and its policies are the requirement's.
 */
export function checkValidator(
  v: ValidatorBinding,
  requirement?: Requirement,
): Result<ValidatorBinding, Refusal> {
  const d = v.validator?.declaration;
  if (!d?.gating || d.threshold === undefined) {
    return no("pass_rule_missing", "a validator declares its pass rule: a gating threshold", [
      "validator",
      "declaration",
    ]);
  }
  if (!fits(d.scale, d.threshold)) {
    return no("pass_rule_invalid", "the pass threshold is of the scale's kind and inside it", [
      "validator",
      "declaration",
      "threshold",
    ]);
  }
  const handling = NOT_SCORABLE_HANDLING as readonly unknown[];
  if (!handling.includes(v.validator.onNotScorable)) {
    return no("policy_missing", "a validator declares block, retry or escalate for not-scorable", [
      "validator",
      "onNotScorable",
    ]);
  }
  if (!handling.includes(v.onFail)) {
    return no("policy_missing", "a validator declares block, retry or escalate for a failure", [
      "onFail",
    ]);
  }
  if (!requirement) {
    return ok(v);
  }
  const { oracle } = requirement;
  if (
    oracle.instance !== v.instance ||
    oracle.configDigest !== v.configDigest ||
    !same(oracle.component, v.component)
  ) {
    return no("oracle_mismatch", "the validator is the requirement's exact oracle", ["oracle"]);
  }
  if (requirement.onFail !== v.onFail || requirement.onNotScorable !== v.validator.onNotScorable) {
    return no("policy_conflict", "the validator's policies are the requirement's", ["policy"]);
  }
  return ok(v);
}

/** Whether a scored value meets a gating declaration's threshold; a mapping passes when every named value does. */
export function passes(d: ScorerDeclaration, value: ScoreValue): boolean {
  const t = d.threshold;
  if (!d.gating || t === undefined) {
    return false;
  }
  const one = (v: Exclude<ScoreValue, { readonly kind: "mapping" }>): boolean => {
    if (d.scale.kind === "binary" || d.scale.kind === "categorical") {
      return Array.isArray(t)
        ? v.kind === "label" && t.includes(v.value)
        : v.kind === "assertion" && v.value === t;
    }
    const [x, bar] = [level(d.scale, v.value), level(d.scale, t)];
    return d.direction === "higher" ? x >= bar : x <= bar;
  };
  return value.kind === "mapping" ? Object.values(value.values).every(one) : one(value);
}

/** The declaration's content address, which a record carries. */
export const declarationDigest = (d: ScorerDeclaration): Result<Digest, Refusal> => digest(d);

/** The instrument-error schema reference: its id and the digest of its closed code list. */
const instrumentSchema = (): Result<SchemaRef, Refusal> => {
  const d = digest(INSTRUMENT_ERRORS);
  return d.ok ? ok({ id: "heniochos/verify/instrument-error@1", digest: d.value }) : d;
};

/** The three outcomes `verify` records, over T5's `heniochos/outcome@1`. */
export type Observed =
  | { readonly kind: "scored"; readonly value: ScoreValue }
  | {
      readonly kind: "not-scorable";
      readonly reason: VerifyReason;
      readonly cause: Extract<OutcomeRecord, { readonly kind: "not-scorable" }>["cause"];
    }
  | { readonly kind: "errored"; readonly code: InstrumentError };

/**
 * REQ-KRN-608: the one shared record of an observation of `target` under `declaration`, for a
 * validator and a scorer alike: a scored value under the declaration's reference, a not-scorable
 * outcome with its K6 reason beside it, or an errored instrument.
 */
export function shareRecord(
  declaration: ScorerDeclaration,
  target: ImmutableRef,
  observed: Observed,
): Result<ScoreRecord, Refusal> {
  const address = declarationDigest(declaration);
  if (!address.ok) {
    return address;
  }
  const base = { scorer: declaration.scorer, declaration: address.value };
  if (observed.kind === "scored") {
    const scale = { schema: RECORD_SCHEMAS.declaration, digest: address.value };
    return ok({
      ...base,
      outcome: { kind: "scored", target, scale, raw: observed.value, evidence: [] },
    });
  }
  if (observed.kind === "not-scorable") {
    const entry = NOT_SCORABLE_REASONS.find(
      (e) => e.value === observed.reason && e.qualifier === "K6",
    );
    if (!entry) {
      return no("reason_unregistered", "a K6 reason of outcome.not-scorable-reason@1", ["reason"]);
    }
    const reason = { code: observed.reason, schema: RECORD_SCHEMAS.notScorable };
    return ok({
      ...base,
      outcome: { kind: "not-scorable", target, cause: observed.cause, reason },
      notScorable: { value: entry.value, qualifier: entry.qualifier } as NotScorableReason,
    });
  }
  const schema = instrumentSchema();
  return schema.ok
    ? ok({
        ...base,
        outcome: {
          kind: "errored",
          target,
          cause: "instrument",
          reason: { code: observed.code, schema: schema.value },
        },
      })
    : schema;
}
