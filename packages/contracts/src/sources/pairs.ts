/**
 * REQ-ARCH-218's legitimate homonyms (X1 XR-19; spec D.1's repeated-name rulings), C0 slice: each
 * name is two namespaced schemas, never one merged schema, because the same word names a different
 * entity or algebra in each part. Content is limited to what the owning notes state: a closed sum
 * where they give one, otherwise an identity record that the owning part extends at its slice.
 */
import { Type } from "typebox";
import { ID_PATTERN, contentDigest, id, literals, object, ordinal, recordRef, runRef, scope } from "./identity.js";

/** `code.CodeCell`: a code-mode cell, identified by its run and the effect ordinal of the call that hosts it (X1:553). */
export const CodeCellSchema = object({ run: runRef(), effect: ordinal() }, "heniochos/code/code-cell@1");
/** `experiments.ExperimentCell`: one point in an experiment's factor space, naming exact factor levels (X1 §9). */
export const ExperimentCellSchema = object(
  { scope: scope(), cell: id("experiment-cell"), levels: Type.Record(Type.String({ pattern: ID_PATTERN }), Type.String({ pattern: ID_PATTERN }), { additionalProperties: false }) },
  "heniochos/experiments/experiment-cell@1",
);

/** `documents.JsonValue`: any JSON value; its TypeScript type is the recursive `JsonValue` declared beside `checkIJson`. */
export const JsonValueSchema = Type.Unknown({ $id: "heniochos/documents/json-value@1", description: "Any JSON value; a record crossing a boundary is also I-JSON (checkIJson)." });
const evidence = () => Type.Array(recordRef());
/** `accounting.Quantity`: an exact decimal quantity whose absence is stated, never zero (X1 §6). */
export const QuantitySchema = Type.Union(
  [
    object({ state: Type.Literal("known"), value: Type.String({ pattern: "^(?:0|[1-9][0-9]*)$" }), basis: literals(["measured", "reported", "derived", "estimated"] as const), evidence: evidence() }),
    object({ state: Type.Literal("missing"), reason: literals(["not_reported", "not_captured", "scope_gap"] as const), evidence: evidence() }),
    object({ state: Type.Literal("unknown"), reason: literals(["suspect_zero", "inconsistent", "aborted", "unresolved", "unsupported"] as const), evidence: evidence() }),
  ],
  { $id: "heniochos/accounting/quantity@1" },
);

/** `coordination.MutationOutcome` (X1:586). */
export const MutationOutcomeSchema = Type.Union(literals(["accepted", "conflict", "refused", "unknown"] as const).anyOf, { $id: "heniochos/coordination/mutation-outcome@1" });
/** `testkit.EvidenceOutcome`: one evidence cell's outcome (L7 §3). */
export const EvidenceOutcomeSchema = Type.Union(literals(["passed", "failed", "not-run"] as const).anyOf, { $id: "heniochos/testkit/evidence-outcome@1" });

/** `coordination.BeliefClaim`: an untrusted asserted claim on a topic, by its keyed statement digest (W4 §4). */
export const BeliefClaimSchema = object({ id: id("belief-claim"), topic: id("topic"), statementDigest: contentDigest() }, "heniochos/coordination/belief-claim@1");
/** `improvement.PromotionClaim`: what a promotion proposal claims (I1 §4). */
export const PromotionClaimSchema = Type.Union(literals(["improve", "fix", "cost", "neutral", "removal"] as const).anyOf, { $id: "heniochos/improvement/promotion-claim@1" });

export const pairSources = {
  CodeCell: CodeCellSchema,
  ExperimentCell: ExperimentCellSchema,
  Quantity: QuantitySchema,
  MutationOutcome: MutationOutcomeSchema,
  EvidenceOutcome: EvidenceOutcomeSchema,
  BeliefClaim: BeliefClaimSchema,
  PromotionClaim: PromotionClaimSchema,
} as const;

/** The pairs REQ-ARCH-218 names, by schema id: each pair is two schemas, never one. */
export const namespacedPairs = [
  ["heniochos/code/code-cell@1", "heniochos/experiments/experiment-cell@1"],
  ["heniochos/documents/json-value@1", "heniochos/accounting/quantity@1"],
  ["heniochos/coordination/mutation-outcome@1", "heniochos/testkit/evidence-outcome@1"],
  ["heniochos/coordination/belief-claim@1", "heniochos/improvement/promotion-claim@1"],
] as const;
