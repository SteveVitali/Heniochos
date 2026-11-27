/**
 * The one result record (SD-159; ADR-281; REQ-EVAL-102, REQ-EVAL-103, REQ-EVAL-106; E1:632–636).
 * A `ScoreRecord` names its scorer and the declaration's digest and carries exactly one T5 outcome.
 * A scored outcome's raw value is a score value of the declared scale; a not-scorable outcome's
 * reason is a value of `outcome.not-scorable-reason@1`, kept beside the outcome with its declaring
 * note, under the cause that note declares; an instrument that throws is `errored`, never a pass or
 * a fail. Validators and scorers produce this one record; a validator also declares its pass rule
 * and its not-scorable handling, none of which is a pass.
 */
import {
  type Digest,
  OUTCOME_KINDS,
  type OutcomeRecord,
  type Refusal,
  type Result,
  type SchemaRef,
  admitReason,
  digest,
  err,
  ok,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import {
  NOT_SCORABLE_HANDLING,
  NOT_SCORABLE_REASONS,
  NOT_SCORABLE_REASON_DOMAIN,
  type NotScorableReason,
  type ScoreRecord,
  type ScoreValue,
  type ScorerDeclaration,
  type ValidatorDeclaration,
} from "@heniochos/contracts/measurement";
import { PART, checkDeclaration, checkValue, declarationDigest, declares } from "./declaration.js";

/** The committed schemas the records reference; a test holds each digest equal to its file. */
export const MEASUREMENT_SCHEMAS = {
  declaration: {
    id: "heniochos/scorer-declaration@1",
    digest: "sha256:9839c9fb525b62b7d26e0c7b48e1ead077b5bf8b9f3201015dc27096ce5b0cc1",
  },
  notScorable: {
    id: "heniochos/not-scorable-reason@1",
    digest: "sha256:665f8d028ad7af3f6296a741fee870a4542d2148ad44c4dbdbc6f707dc479cf3",
  },
  scoreRecorded: {
    id: "heniochos/evals/score-recorded@1",
    digest: "sha256:ccc3651d49b003053027d4da913284dfc87ca9a571761ddff28efa80e2873160",
  },
} as const satisfies Record<string, SchemaRef>;

/** The instrument errors `evals` records itself (part-local codes, no registered domain). */
export const INSTRUMENT_ERRORS = ["scorer_threw", "outcome_invalid"] as const;
export type InstrumentError = (typeof INSTRUMENT_ERRORS)[number];
const INSTRUMENT_SCHEMA = "heniochos/evals/instrument-error@1";

/** The members each outcome kind carries (T5's `heniochos/outcome@1`). */
const MEMBERS: Readonly<Record<OutcomeRecord["kind"], readonly string[]>> = {
  scored: ["kind", "target", "scale", "raw", "evidence"],
  "not-scorable": ["kind", "target", "cause", "reason"],
  errored: ["kind", "target", "cause", "reason"],
};
const RECORD = ["scorer", "declaration", "outcome", "notScorable"];
const no = (code: string, reason: string, path: readonly (string | number)[] = []) =>
  err(refusal(code, reason, path));
const isObject = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Why `outcome` is not exactly one T5 outcome, or null: none, an array, or the members of two kinds. */
function outcomeIssue(outcome: unknown): string | null {
  if (!isObject(outcome)) {
    return "a result records exactly one outcome";
  }
  const kind = outcome.kind;
  const members = (OUTCOME_KINDS as readonly unknown[]).includes(kind)
    ? MEMBERS[kind as OutcomeRecord["kind"]]
    : undefined;
  return members &&
    Object.keys(outcome).every((k) => members.includes(k)) &&
    members.every((k) => k in outcome)
    ? null
    : "a result records exactly one outcome, scored, not-scorable or errored, with its kind's members only";
}

/** The registered entry of a not-scorable reason, or null when the domain has none. */
const entryOf = (r: NotScorableReason) =>
  NOT_SCORABLE_REASONS.find((e) => e.value === r.value && e.qualifier === r.qualifier) ?? null;

/**
 * REQ-EVAL-100, -102, -103: admits `record` against `declarations` when it holds exactly one
 * outcome, names a declared scorer whose declaration digest it carries, and its outcome holds:
 * a scored value of the declared scale under that declaration's reference, or a registered
 * not-scorable reason recorded beside the outcome under its note's declared cause.
 */
export function checkScoreRecord(
  record: ScoreRecord,
  declarations: readonly ScorerDeclaration[],
): Result<ScoreRecord, Refusal> {
  const r = record as unknown as Readonly<Record<string, unknown>>;
  const issue = outcomeIssue(r.outcome);
  if (issue) {
    return no("outcome_count", issue, ["outcome"]);
  }
  if (!Object.keys(r).every((k) => RECORD.includes(k))) {
    return no(
      "record_invalid",
      "a score record carries its scorer, declaration, outcome and reason only",
    );
  }
  const declaration = declarations.find((d) => declares(d, record.scorer));
  if (!declaration) {
    return no(
      "declaration_unresolved",
      "a score record references a declared scorer by id and version",
      ["scorer"],
    );
  }
  const address = declarationDigest(declaration);
  if (!address.ok || address.value !== record.declaration) {
    return no("declaration_mismatch", "a score record carries its scorer's declaration digest", [
      "declaration",
    ]);
  }
  const { outcome } = record;
  if (outcome.kind === "scored") {
    if (
      outcome.scale.digest !== record.declaration ||
      outcome.scale.schema.id !== MEASUREMENT_SCHEMAS.declaration.id
    ) {
      return no("scale_mismatch", "a scored outcome's scale is its scorer's declaration", [
        "outcome",
        "scale",
      ]);
    }
    const value = checkValue(declaration, outcome.raw as ScoreValue);
    return !value.ok
      ? err(value.error)
      : record.notScorable
        ? no("reason_unexpected", "only a not-scorable outcome carries a not-scorable reason", [
            "notScorable",
          ])
        : ok(record);
  }
  if (outcome.kind === "errored") {
    return record.notScorable
      ? no("reason_unexpected", "only a not-scorable outcome carries a not-scorable reason", [
          "notScorable",
        ])
      : ok(record);
  }
  const reason = record.notScorable;
  const entry = reason ? entryOf(reason) : null;
  if (
    !reason ||
    !entry ||
    !admitReason(NOT_SCORABLE_REASON_DOMAIN, reason.value, reason.qualifier).ok
  ) {
    return no(
      "reason_unregistered",
      "a not-scorable reason is a value of outcome.not-scorable-reason@1 with its note",
      ["notScorable"],
    );
  }
  if (
    outcome.reason.code !== reason.value ||
    outcome.reason.schema.id !== MEASUREMENT_SCHEMAS.notScorable.id
  ) {
    return no("reason_mismatch", "the outcome's reason is the qualified reason beside it", [
      "outcome",
      "reason",
    ]);
  }
  if ("cause" in entry && outcome.cause !== entry.cause) {
    return no("cause_mismatch", "an E3 reason is recorded under the cause its source declares", [
      "outcome",
      "cause",
    ]);
  }
  return ok(record);
}

/** The not-scorable reason beside `outcome`: its code's one entry, or the entry of the note named. */
export function qualify(
  outcome: OutcomeRecord,
  qualifier?: NotScorableReason["qualifier"],
): NotScorableReason | undefined {
  if (outcome.kind !== "not-scorable") {
    return undefined;
  }
  const entries = NOT_SCORABLE_REASONS.filter(
    (e) =>
      e.value === outcome.reason.code && (qualifier === undefined || e.qualifier === qualifier),
  );
  const [only] = entries;
  return entries.length === 1 && only
    ? ({ value: only.value, qualifier: only.qualifier } as NotScorableReason)
    : undefined;
}

/** An `errored` outcome for an instrument failure `evals` itself observed. */
export function instrumentError(
  target: OutcomeRecord["target"],
  code: InstrumentError,
): OutcomeRecord {
  const schema = { id: INSTRUMENT_SCHEMA, digest: unwrap(digest(INSTRUMENT_ERRORS), PART) };
  return { kind: "errored", target, cause: "instrument", reason: { code, schema } };
}

/** The score record of `outcome` under `declaration` (unchecked; `checkScoreRecord` admits it). */
export function scoreRecord(
  declaration: ScorerDeclaration,
  address: Digest,
  outcome: OutcomeRecord,
  qualifier?: NotScorableReason["qualifier"],
): ScoreRecord {
  const notScorable = qualify(outcome, qualifier);
  return {
    scorer: declaration.scorer,
    declaration: address,
    outcome,
    ...(notScorable ? { notScorable } : {}),
  };
}

/**
 * REQ-EVAL-106: admits a validator's declaration when its pass rule is stated (a gating
 * declaration with its threshold) and its not-scorable handling is block, retry or escalate.
 */
export function checkValidatorDeclaration(
  v: ValidatorDeclaration,
): Result<ValidatorDeclaration, Refusal> {
  if (!(NOT_SCORABLE_HANDLING as readonly unknown[]).includes(v.onNotScorable)) {
    return no(
      "handling_missing",
      "a validator declares block, retry or escalate for not-scorable",
      ["onNotScorable"],
    );
  }
  if (!v.declaration.gating || v.declaration.threshold === undefined) {
    return no("pass_rule_missing", "a validator declares its pass rule: a gating threshold", [
      "declaration",
    ]);
  }
  const d = checkDeclaration(v.declaration);
  return d.ok ? ok(v) : err(d.error);
}
