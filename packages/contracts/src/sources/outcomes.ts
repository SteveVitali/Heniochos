/**
 * Typed outcomes (SD-028; ADR-035). `heniochos/outcome@1` (`OutcomeRecord`, X1's name; D.1 rules a
 * bare `Outcome` a namespaced homonym) is the one outcome vocabulary that
 * in-loop validators and offline scorers share (REQ-ARCH-117; X1:515–519, K6 §4.1): exactly one of
 * `scored`, `not-scorable` (missing data, with its cause and reason) or `errored` (the instrument
 * failed). A failure is a scored value its pass rule rejects, or an errored instrument; not-scorable
 * is neither, and no branch carries another's members. `heniochos/run-outcome@1` is the closed set
 * REQ-ARCH-122 lists, never a generic error; T13's `run.terminal@1` is typed over it. The reason
 * domains (`outcome.not-scorable-reason@1` among them) are registry data, used by T86.
 */
import { Type } from "typebox";
import { RUN_OUTCOMES } from "../outcomes.js";
import { contentRef, immutableRef, literals, object, recordRef, schemaRef } from "./identity.js";

export const RunOutcomeSchema = Type.Union(literals(RUN_OUTCOMES).anyOf, {
  $id: "heniochos/run-outcome@1",
});

/** X1:40: a code within a registered reason schema, with an optional reference to encrypted details. */
export const reason = ($id?: string) =>
  object(
    {
      code: Type.String({ minLength: 1, maxLength: 256 }),
      schema: schemaRef(),
      detailsRef: Type.Optional(contentRef()),
    },
    $id,
  );
export const ReasonSchema = reason("heniochos/reason@1");

/** X1:516 `OutcomeCause`. */
const OUTCOME_CAUSES = ["task", "policy", "instrument", "infrastructure", "unknown"] as const;

export const OutcomeRecordSchema = Type.Union(
  [
    object({
      kind: Type.Literal("scored"),
      target: immutableRef(),
      scale: immutableRef(),
      raw: Type.Unknown(),
      evidence: Type.Array(recordRef()),
    }),
    object({
      kind: Type.Literal("not-scorable"),
      target: immutableRef(),
      cause: literals(OUTCOME_CAUSES),
      reason: reason(),
    }),
    object({
      kind: Type.Literal("errored"),
      target: immutableRef(),
      cause: literals(["instrument", "infrastructure", "unknown"] as const),
      reason: reason(),
    }),
  ],
  { $id: "heniochos/outcome@1" },
);

export const outcomeSources = {
  RunOutcome: RunOutcomeSchema,
  Reason: ReasonSchema,
  OutcomeRecord: OutcomeRecordSchema,
} as const;
