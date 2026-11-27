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
} from "../measurement/vocabulary.js";
import { OUTCOME_KINDS } from "../outcomes.js";
import {
  contentRef,
  digest,
  eventRef,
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
} as const;
