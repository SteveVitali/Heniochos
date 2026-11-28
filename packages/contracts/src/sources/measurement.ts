/**
 * The Measurement-plane record of the `Scorer` port (SD-041; ADR-066; spec §4.1; A3 §5.2, K6 §4.1,
 * X1 §9), C0 slice: what a scorer judges. The target is a frozen subject in its own run; a score
 * never marks an old completion verified. Off the export map (ADR-023).
 *
 * T86's measurement records (SD-159; ADR-281; spec §11.2): the scorer declaration every score record
 * references, the score-value union, the source-qualified not-scorable reason, the validator
 * declaration, and the one result record that validators and scorers share over T5's
 * `heniochos/outcome@1`. `heniochos/outcome@1` is unbounded (`raw`, `evidence`), so the
 * `evals.score.recorded` body is its own bounded record over the same fields.
 */
import { type TLiteral, type TObject, type TSchema, type TUnion, Type } from "typebox";
import { identifierPatterns } from "../identifiers.js";
import {
  NOT_SCORABLE_HANDLING,
  NOT_SCORABLE_REASONS,
  SCORE_DIRECTIONS,
  VERIFIER_CONTRACT,
  VERIFIER_KINDS,
} from "../measurement/vocabulary.js";
import { OUTCOME_KINDS } from "../outcomes.js";
import {
  contentRef,
  digest,
  eventRef,
  eventSeq,
  id,
  immutableRef,
  literals,
  object,
  recordRef,
  runRef,
  scope,
} from "./identity.js";
import { OutcomeRecordSchema } from "./outcomes.js";

export const ScoringSubjectSchema = object(
  {
    trial: object({
      scope: scope(),
      trial: id("trial"),
      subject: runRef(),
      scoring: Type.Array(object({ run: runRef(), causedBy: eventRef() })),
    }),
    case: immutableRef(),
    subject: object({ run: runRef(), terminal: eventRef() }),
    evidence: Type.Array(recordRef()),
  },
  "heniochos/scoring-subject@1",
);

/** A scale level, label or category: 1–64 characters. */
const scaleLabel = () => Type.String({ minLength: 1, maxLength: 64 });
/** A named value's name in a mapping. */
const valueName = () => Type.String({ pattern: "^[a-z][a-z0-9_-]{0,63}$" });
/** A schema reference bounded for a ledger body. */
const boundedSchemaRef = () =>
  object({
    id: Type.String({ pattern: identifierPatterns.schemaId, maxLength: 256 }),
    digest: digest(),
  });

/** The scorer a record names: its component kind (`<package>#<export>`) and its version. */
const scorerRef = ($id?: string) =>
  object(
    {
      id: Type.Unsafe<`${string}#${string}`>(
        Type.String({ pattern: identifierPatterns.componentKind, maxLength: 256 }),
      ),
      version: Type.String({ pattern: "^[0-9A-Za-z.+-]{1,64}$" }),
    },
    $id,
  );
export const ScorerRefSchema = scorerRef("heniochos/scorer-ref@1");

/**
 * REQ-EVAL-100: a scorer's scale, its direction and, where it gates, its pass threshold. The
 * threshold is a boolean (binary), a number (numeric), a level (ordinal) or the passing categories
 * (categorical); `evals` checks that it fits the scale.
 */
const scorerDeclaration = ($id?: string) =>
  object(
    {
      scorer: scorerRef(),
      scale: Type.Union([
        object({ kind: Type.Literal("binary") }),
        object({
          kind: Type.Literal("ordinal"),
          levels: Type.Array(scaleLabel(), { minItems: 2, maxItems: 32 }),
        }),
        object({ kind: Type.Literal("numeric"), min: Type.Number(), max: Type.Number() }),
        object({
          kind: Type.Literal("categorical"),
          categories: Type.Array(scaleLabel(), { minItems: 1, maxItems: 32 }),
        }),
      ]),
      direction: literals(SCORE_DIRECTIONS),
      gating: Type.Boolean(),
      threshold: Type.Optional(
        Type.Union([
          Type.Boolean(),
          Type.Number(),
          scaleLabel(),
          Type.Array(scaleLabel(), { minItems: 1, maxItems: 32 }),
        ]),
      ),
    },
    $id,
  );
export const ScorerDeclarationSchema = scorerDeclaration("heniochos/scorer-declaration@1");

/** REQ-EVAL-101: one score value, with an optional reason stored as content. */
const scalar = <K extends string, V extends TSchema>(kind: K, value: V) =>
  object({ kind: Type.Literal(kind), value, reason: Type.Optional(contentRef()) });
const assertion = () => scalar("assertion", Type.Boolean());
const numeric = () => scalar("number", Type.Number());
const label = () => scalar("label", scaleLabel());
export const ScoreScalarSchema = Type.Union([assertion(), numeric(), label()], {
  $id: "heniochos/score-scalar@1",
});
/** The score value: a scalar, or a mapping of named scalars. */
const scoreValue = ($id?: string) =>
  Type.Union(
    [
      assertion(),
      numeric(),
      label(),
      object({
        kind: Type.Literal("mapping"),
        values: Type.Record(valueName(), Type.Union([assertion(), numeric(), label()]), {
          additionalProperties: false,
          minProperties: 1,
          maxProperties: 8,
        }),
      }),
    ],
    $id ? { $id } : {},
  );
export const ScoreValueSchema = scoreValue("heniochos/score-value@1");

type ReasonMember<R> = R extends {
  readonly value: infer V extends string;
  readonly qualifier: infer Q extends string;
}
  ? TObject<{ value: TLiteral<V>; qualifier: TLiteral<Q> }>
  : never;
type ReasonMembers<T extends readonly unknown[]> = { -readonly [K in keyof T]: ReasonMember<T[K]> };
/** REQ-EVAL-103: a value of `outcome.not-scorable-reason@1`, with the note that declares it. */
const notScorableReason = ($id?: string) =>
  Type.Union(
    NOT_SCORABLE_REASONS.map((r) =>
      object({ value: Type.Literal(r.value), qualifier: Type.Literal(r.qualifier) }),
    ),
    $id ? { $id } : {},
  ) as unknown as TUnion<ReasonMembers<typeof NOT_SCORABLE_REASONS>>;
export const NotScorableReasonSchema = notScorableReason("heniochos/not-scorable-reason@1");

/** REQ-EVAL-106: a validator's pass rule (its gating declaration) and its not-scorable handling. */
export const ValidatorDeclarationSchema = object(
  { declaration: scorerDeclaration(), onNotScorable: literals(NOT_SCORABLE_HANDLING) },
  "heniochos/validator-declaration@1",
);

/**
 * REQ-EVAL-100, -102, -106: the one result record of validators and scorers. It names its scorer
 * and the declaration's digest, carries exactly one T5 outcome, and a not-scorable outcome's
 * qualified reason beside it.
 */
export const ScoreRecordSchema = object(
  {
    scorer: scorerRef(),
    declaration: digest(),
    outcome: Type.Union(OutcomeRecordSchema.anyOf),
    notScorable: Type.Optional(notScorableReason()),
  },
  "heniochos/score-record@1",
);

/** The not-scorable member's cause domain of T5's outcome record. */
const outcomeCause = (): TSchema =>
  (OutcomeRecordSchema.anyOf[1] as unknown as { properties: { cause: TSchema } }).properties.cause;
/**
 * `evals.score.recorded` (E3:484, "E1's record"; SD-159): the score record, bounded. `value` holds
 * the rewards and `scale` the declaration reference of a scored outcome; `notScorable` and `error`
 * hold the reasons and `details` their encrypted details, so the only `reason` members are the
 * values' content slots.
 */
export const EvalsScoreRecordedSchema = object(
  {
    target: eventRef(),
    scorer: scorerRef(),
    declaration: digest(),
    outcome: literals(OUTCOME_KINDS),
    value: Type.Optional(scoreValue()),
    scale: Type.Optional(object({ schema: boundedSchemaRef(), digest: digest() })),
    cause: Type.Optional(outcomeCause()),
    notScorable: Type.Optional(notScorableReason()),
    error: Type.Optional(
      object({ code: Type.String({ minLength: 1, maxLength: 256 }), schema: boundedSchemaRef() }),
    ),
    details: Type.Optional(contentRef()),
    evidence: Type.Array(recordRef(), { maxItems: 8 }),
  },
  "heniochos/evals/score-recorded@1",
);

/**
 * `evals.verifier.started` (E3:484; SD-161, SD-162; T91): a scoring run's first event after its
 * header. It names the judged subject's terminal event (also the header's cause), the trial and the
 * scoring attempt, the run class, the scorer and its declaration, the verifier contract with its
 * validated instrument tuple, and the verifier's own placement (`mode`, `placement`, its profile's
 * digest, `network`). Staged subject artifacts are named by their index in the declared list and their
 * digest, because a path is content (T53's targets by index).
 */
export const EvalsVerifierStartedSchema = object(
  {
    subject: eventRef(),
    trial: id("trial"),
    attempt: Type.Integer({ minimum: 1, maximum: 64 }),
    runClass: Type.Literal("scoring"),
    scorer: scorerRef(),
    declaration: digest(),
    verifier: object({
      contract: Type.Literal(VERIFIER_CONTRACT),
      kind: literals(VERIFIER_KINDS),
      instrument: digest(),
    }),
    mode: Type.Literal("separate"),
    placement: id("placement"),
    profile: digest(),
    network: Type.Literal("none"),
    artifacts: Type.Array(
      object({ index: Type.Integer({ minimum: 0, maximum: 31 }), digest: digest() }),
      { maxItems: 32 },
    ),
  },
  "heniochos/evals/verifier-started@1",
);

/** A ledger-bounded artifact reference: a bounded schema reference and a digest. */
const boundedRef = () => object({ schema: boundedSchemaRef(), digest: digest() });
/** A task contract's requirement id (T12's form). */
const requirementId = () => Type.String({ pattern: "^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$" });
/** A validator: its oracle's component instance. */
const validatorInstance = () => id("component-instance");
/** X1:516's `OutcomeCause`, outcome@1's not-scorable member's domain, typed as its members. */
const verdictCause = () =>
  literals(["task", "policy", "instrument", "infrastructure", "unknown"] as const);
/** K6:229–233's verdict statuses, `verify`'s `RequirementVerdict`. */
const verdictStatus = () => literals(["demonstrated", "refuted", "unproven"] as const);

/**
 * `verify.requirement.verdict` (K6 §4.1, §4.5; X1r1's row, its placeholder body replaced; SD-140;
 * T87a): one validator's verdict on one requirement, with the shared record it rests on, bounded as
 * `evals.score.recorded` bounds it, so a consumer rebuilds the record's T5 outcome from the committed
 * fact alone. `code` is an unproven verdict's reason code; `record.error` a non-scored outcome's reason
 * code and its schema, and `record.details` its encrypted details; a scored value's reason is content.
 * There is no record when the validation step did not run.
 */
export const VerifyRequirementVerdictBodySchema = object(
  {
    validator: validatorInstance(),
    requirement: requirementId(),
    status: verdictStatus(),
    adequacy: Type.Optional(
      literals(["bounded-fixture", "reviewed-invariant", "formal", "unassessed"] as const),
    ),
    detail: Type.Optional(
      literals([
        "unsupported",
        "inconclusive",
        "not-scorable",
        "not-run",
        "instrument-error",
      ] as const),
    ),
    code: Type.Optional(Type.String({ minLength: 1, maxLength: 256 })),
    record: Type.Optional(
      object({
        scorer: scorerRef(),
        declaration: digest(),
        outcome: literals(OUTCOME_KINDS),
        target: boundedRef(),
        scale: Type.Optional(boundedRef()),
        value: Type.Optional(scoreValue()),
        cause: Type.Optional(verdictCause()),
        error: Type.Optional(
          object({
            code: Type.String({ minLength: 1, maxLength: 256 }),
            schema: boundedSchemaRef(),
          }),
        ),
        notScorable: Type.Optional(notScorableReason()),
        details: Type.Optional(contentRef()),
        evidence: Type.Array(recordRef(), { maxItems: 8 }),
      }),
    ),
  },
  "heniochos/verify/requirement-verdict@1",
);
/**
 * `verify.task.verdict` (K6 §4.2, §4.5; X1r1's row, its placeholder body replaced; SD-140; T87a): the
 * gate's whole decision on one finish candidate. `target` is the judged run, the candidate's head and
 * the workspace snapshot; `verdicts` the round's verdict manifest (K6:341's ≤32 validators); `decision`
 * the decision's kind, a block's reason as `blocked`, and a retry's round of `rounds`; `fence` the
 * head the decision binds (an allow's token head, after the gate's own validation records; T87a
 * ruling 2); and `token` the completion token, on `allow` only.
 */
export const VerifyTaskVerdictBodySchema = object(
  {
    task: digest(),
    target: Type.Optional(object({ run: runRef(), head: eventSeq(), snapshot: digest() })),
    verdicts: Type.Array(
      object({
        validator: validatorInstance(),
        requirement: requirementId(),
        status: verdictStatus(),
      }),
      { maxItems: 32 },
    ),
    decision: object({
      kind: literals(["allow", "retry", "escalate", "block", "exhausted"] as const),
      blocked: Type.Optional(
        literals(["verification_failed", "verification_unavailable"] as const),
      ),
      round: Type.Optional(Type.Integer({ minimum: 1, maximum: 64 })),
      rounds: Type.Optional(Type.Integer({ minimum: 1, maximum: 64 })),
    }),
    fence: Type.Optional(eventSeq()),
    token: Type.Optional(
      object({
        run: runRef(),
        task: digest(),
        head: eventSeq(),
        snapshot: digest(),
        digest: digest(),
      }),
    ),
  },
  "heniochos/verify/task-verdict@1",
);

/** `verify`'s two verdict bodies (T87a), stated in the kind table with producer `verify`. */
export const verdictBodySources = {
  VerifyRequirementVerdictBody: VerifyRequirementVerdictBodySchema,
  VerifyTaskVerdictBody: VerifyTaskVerdictBodySchema,
} as const;

export const measurementSources = {
  ScoringSubject: ScoringSubjectSchema,
  ScorerRef: ScorerRefSchema,
  ScorerDeclaration: ScorerDeclarationSchema,
  ScoreScalar: ScoreScalarSchema,
  ScoreValue: ScoreValueSchema,
  NotScorableReason: NotScorableReasonSchema,
  ValidatorDeclaration: ValidatorDeclarationSchema,
  ScoreRecord: ScoreRecordSchema,
  EvalsScoreRecorded: EvalsScoreRecordedSchema,
  EvalsVerifierStarted: EvalsVerifierStartedSchema,
} as const;
