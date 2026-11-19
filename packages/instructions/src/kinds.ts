/**
 * The `instructions` part's ledger kinds, body schemas and refusals (T53; ADR-198; K5 §3.3). It writes
 * five of the six registered `instruction.*` kinds (owner `instructions`), each a bounded body stated
 * through the registry's kind fields. `instruction.refused` stays unstated: refusals are returned typed.
 */
import { type Refusal, type SchemaRef, digest, refusal } from "@heniochos/contracts";
import type {
  InstructionChangeObservedBody,
  InstructionDiscoveredBody,
  InstructionRevealedBody,
  InstructionSelectedBody,
  InstructionSuppressedBody,
} from "@heniochos/contracts/harness";
import type { EventDraft } from "@heniochos/contracts/run";

export const PART = "instructions";
export const INSTRUCTION_KINDS = Object.freeze([
  "instruction.discovered",
  "instruction.selected",
  "instruction.revealed",
  "instruction.change_observed",
  "instruction.suppressed",
] as const);
export type InstructionKind = (typeof INSTRUCTION_KINDS)[number];

const schema = (id: string, hex: string): SchemaRef =>
  Object.freeze({ id, digest: `sha256:${hex}` }) as SchemaRef;
/** The committed body schema of each kind the part writes, and of the set and item records, by digest (a test holds each equal to its committed file). */
export const INSTRUCTION_SCHEMAS = Object.freeze({
  "instruction.discovered": schema(
    "heniochos/instruction/discovered@1",
    "6f94ff5618a93447f6d651b9f49797a5ac89fc3a48c13d97875bd137eea9ec7e",
  ),
  "instruction.selected": schema(
    "heniochos/instruction/selected@1",
    "c6dad0595e6f19f3a10f03bf77e5d316e0044c0d96e6be8a7ea15d5addc8f057",
  ),
  "instruction.revealed": schema(
    "heniochos/instruction/revealed@1",
    "558d8b137c4310b7833c8edc4719da5c5c73d8f5db51cbb4e3e1091e26751bbe",
  ),
  "instruction.change_observed": schema(
    "heniochos/instruction/change-observed@1",
    "9a166981c3dba4585a3500fac825ff801f4360813c87868f242570444c83e182",
  ),
  "instruction.suppressed": schema(
    "heniochos/instruction/suppressed@1",
    "de5775d5d44037188eea733c6e57e28a749c783222197654ee8637160fbb837e",
  ),
  set: schema(
    "heniochos/instruction-set@1",
    "b03c0e84dda23f4ed6422d10138e671d67d9c9ef0d5efbb7b2df0dba0a3017be",
  ),
  item: schema(
    "heniochos/instruction-item@1",
    "00a9bb5c9d8d41483ff71550e42d28941638e98d5a154b921a258241e912a844",
  ),
});
type Bodies = {
  "instruction.discovered": InstructionDiscoveredBody;
  "instruction.selected": InstructionSelectedBody;
  "instruction.revealed": InstructionRevealedBody;
  "instruction.change_observed": InstructionChangeObservedBody;
  "instruction.suppressed": InstructionSuppressedBody;
};
export const draft = <K extends InstructionKind>(kind: K, payload: Bodies[K]): EventDraft =>
  ({ kind, schema: INSTRUCTION_SCHEMAS[kind], payload }) as EventDraft;

/** The part's refusal codes and what each refuses. Five reuse other parts' codes (sandbox, budget, context, effects, kernel). */
export const INSTRUCTION_REFUSALS = Object.freeze({
  path_escape:
    "a path leaves its root: an absolute path, an empty, `.` or `..` segment, or a link whose target is outside the root",
  path_ambiguous:
    "one spelling could name two files: a case or normalization alias, or a link inside the root",
  root_ambiguous:
    "roots repeat an id or overlap, a root is not a directory, or a target names no selected root",
  source_changed: "the file read is not the file selected: it changed between selection and read",
  instruction_scope_unknown:
    "an opaque operation with no bounded scope cannot claim complete rule coverage",
  instruction_not_bound: "only a source the run's set bound and has not suppressed is revealed",
  required_instruction_unavailable:
    "a required source was suppressed, or its bound bytes cannot be read",
  required_over_budget: "required instructions exceed a byte or token cap; nothing is truncated",
  static_asset_over_budget:
    "a static instruction asset counts more tokens than its declared budget",
  bounds_exceeded:
    "a fixed C0 cap (roots, files, depth, entries, targets, principal sources or version bindings) is exceeded",
  token_count_unknown: "a count the check needs is unknown, and a count is never guessed",
  estimate_not_hard: "a hard token limit needs an exact or conservative full-request bound",
  budget_insufficient:
    "the step or call ceiling times the static prefix exceeds the input-token ceiling",
  content_ref_invalid: "captured instruction content is a keyed content reference",
  digest_mismatch: "the stored set does not match the digest the run recorded",
  seam_missing: "a dependency the operation needs was not supplied",
});
export type InstructionRefusalCode = keyof typeof INSTRUCTION_REFUSALS;
/** The reason an optional source is excluded: it does not fit the budget left after the sources before it. */
export const EXCLUSION_REASON = "optional_over_budget";
/** The schema of the reason codes an exclusion names (`heniochos/instructions/reason-codes@1`). */
export const INSTRUCTION_REASONS: SchemaRef = Object.freeze({
  id: "heniochos/instructions/reason-codes@1",
  digest: (
    digest([...Object.keys(INSTRUCTION_REFUSALS), EXCLUSION_REASON]) as {
      readonly value: SchemaRef["digest"];
    }
  ).value,
}) as SchemaRef;
export const refuse = (
  code: InstructionRefusalCode,
  reason: string,
  path?: readonly (string | number)[],
): Refusal => refusal(code, reason, path);
