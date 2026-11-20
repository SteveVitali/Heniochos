/**
 * The context part's event bodies (SD-131; T52; K2 §3.6, §6.6 and §7; REQ-KRN-556, REQ-POS-708), each
 * bounded so its kind's `maxBodyBytes` is derived (ADR-105): R1 family 9's `context.edit.recorded` (one
 * C0 edit, `replace` or `refresh_prefix`, the epoch it starts and the handles it binds inline) and
 * `context.message.appended` (a context-originated message, its bytes by reference). Family 9's third
 * kind, `context.compaction.recorded`, is bounded by the compaction ticket (T75; D-T52-1) and
 * registered last. Registered after every other source, so no earlier type's printed form changes.
 * Off the export map (ADR-023).
 */
import { Type } from "typebox";
import { COMPACTION_OPS, COMPACTION_OUTCOMES } from "../harness/vocabulary.js";
import { CompactionReasonSchema, TokenCountSchema } from "./calls.js";
import { HandleKindSchema, contextItemRef, handleBinding } from "./harness.js";
import { identifierPatterns } from "../identifiers.js";
import {
  contentRef,
  digest,
  eventRef,
  id,
  literals,
  object,
  ordinal,
  safeUInt,
} from "./identity.js";

/** `heniochos/immutable-ref@1` with its schema id bounded (256 characters). */
const boundedImmutableRef = () =>
  object({
    schema: object({
      id: Type.String({ pattern: identifierPatterns.schemaId, maxLength: 256 }),
      digest: digest(),
    }),
    digest: digest(),
  });

/** The C0 edit (`heniochos/context-edit@1`'s members), with the refreshed tiers bounded. */
const edit = () =>
  Type.Union([
    object({
      op: Type.Literal("replace"),
      item: contextItemRef(),
      replacement: contentRef(),
      reason: literals(["content_state", "credential_pattern", "redaction"] as const),
    }),
    object({
      op: Type.Literal("refresh_prefix"),
      tiers: Type.Array(literals(["stable", "context"] as const), {
        minItems: 1,
        maxItems: 2,
        uniqueItems: true,
      }),
      binding: boundedImmutableRef(),
      reason: literals(["tool_set_change", "instruction_change"] as const),
    }),
  ]);

/**
 * `context.edit.recorded` (K2 §6.6): the edit, the epoch it starts (one more than the lineage's, rule
 * E5), and the handles it binds, at most 8 (a C0 edit binds none; `omit` and `rewind` are C1).
 */
export const ContextEditRecordedBodySchema = object(
  {
    edit: edit(),
    epoch: Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }),
    handles: Type.Array(handleBinding(), { maxItems: 8 }),
  },
  "heniochos/context/edit-recorded@1",
);
/**
 * `context.message.appended` (K2 §3.6): a context-originated message entering history, by reference:
 * its purpose (K2 §3.6's, `pin` from §5.2, or a `_`-prefixed extension), its role, its bytes as
 * captured content (a `context` segment is never structural, REQ-KRN-504), where it came from (a
 * captured path, a digest or an event) and at most 32 items it names.
 */
export const ContextMessageAppendedBodySchema = object(
  {
    purpose: Type.Union([
      literals([
        "instructions",
        "deployment_facts",
        "skill_loaded",
        "rewind_receipt",
        "pin",
      ] as const),
      Type.Unsafe<`_${string}`>(
        Type.String({ pattern: "^_[a-z][a-z0-9]{0,31}(?:_[a-z0-9]{1,31}){0,3}$" }),
      ),
    ]),
    role: literals(["system", "developer", "user"] as const),
    ref: contentRef(),
    source: object({
      path: Type.Optional(contentRef()),
      digest: Type.Optional(digest()),
      event: Type.Optional(eventRef()),
    }),
    items: Type.Optional(Type.Array(contextItemRef(), { maxItems: 32 })),
  },
  "heniochos/context/message-appended@1",
);

export const contextBodySources = {
  ContextEditRecordedBody: ContextEditRecordedBodySchema,
  ContextMessageAppendedBody: ContextMessageAppendedBodySchema,
} as const;

const instance = () => id("component-instance");
const tokens = () => Type.Object(TokenCountSchema.properties, { additionalProperties: false });
/**
 * `context.compaction.recorded` (T75; SD-144; ADR-251; K2 §4.9 and §5.3; REQ-KRN-515, -532, -558,
 * REQ-POS-103): one record per `compact` directive, implicit or explicit, with its closed outcome. An
 * applied compaction is an overlay that opens epoch `epoch`: its covered history is one contiguous,
 * pair-closed span, `from` through `through`, with the pinned items inside it kept verbatim (at most
 * 16), bound to the record's first `hist` handle; its replacement items (summary, receipt and state
 * block) take the span's place. `state` is the state manifest's digest, its line count and the
 * handles its overflow moved to, at most one per class S1–S9 (K2 §5.2 and §5.3), each bound in this
 * record after the span's (`handles`, at most 10; T76, ADR-253). The record also carries the strategy
 * steps (at most 8), the plan-bound summariser role or `none`, the window with its provenance, the
 * tokens before and after with theirs, the resolved thresholds (at most 16) and, for the reactive
 * path, the rejected request. Registered after every other source, so no earlier type's printed
 * form changes.
 */
export const ContextCompactionRecordedBodySchema = object(
  {
    directive: object({
      kind: Type.Literal("compact"),
      reason: Type.Union(CompactionReasonSchema.anyOf),
      implicit: Type.Boolean(),
      target: Type.Optional(
        object({ fractionOfWindow: Type.Number({ exclusiveMinimum: 0, maximum: 1 }) }),
      ),
    }),
    outcome: literals(COMPACTION_OUTCOMES),
    epoch: safeUInt(),
    applied: Type.Array(
      object({ strategy: instance(), op: literals(COMPACTION_OPS), items: safeUInt() }),
      { maxItems: 8 },
    ),
    covered: Type.Union([
      object({
        from: contextItemRef(),
        through: contextItemRef(),
        items: Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }),
        kept: Type.Array(contextItemRef(), { maxItems: 16 }),
      }),
      Type.Null(),
    ]),
    replacement: Type.Array(
      object({
        kind: literals(["summary", "receipt", "state"] as const),
        role: literals(["system", "developer", "user", "assistant"] as const),
        ref: contentRef(),
      }),
      { maxItems: 3 },
    ),
    handles: Type.Array(handleBinding(), { maxItems: 10 }),
    state: Type.Union([
      object({
        manifestDigest: digest(),
        lines: safeUInt(),
        overflow: Type.Array(
          object({ kind: Type.Union(HandleKindSchema.anyOf), ordinal: ordinal() }),
          { maxItems: 9 },
        ),
      }),
      Type.Null(),
    ]),
    stateCarrier: literals(["immediate", "deferred", "none"] as const),
    summary: Type.Optional(
      object({
        call: eventRef(),
        spanDigest: digest(),
        template: Type.Optional(boundedImmutableRef()),
        tokens: tokens(),
        attempts: Type.Integer({ minimum: 1, maximum: 8 }),
        fallback: Type.Optional(Type.Literal("evict")),
      }),
    ),
    model: Type.Union([
      Type.Literal("none"),
      object({ role: Type.String({ minLength: 1, maxLength: 64, pattern: "^\\S+$" }) }),
    ]),
    tokens: object({
      before: tokens(),
      after: tokens(),
      target: safeUInt(),
      window: safeUInt(),
      windowProvenance: literals(["capability", "fallback", "declared"] as const),
    }),
    trigger: object({
      firedBy: Type.Optional(instance()),
      resolved: Type.Record(Type.String({ pattern: "^[a-z][a-zA-Z0-9]{0,63}$" }), Type.Number(), {
        additionalProperties: false,
        maxProperties: 16,
      }),
    }),
    rejected: Type.Optional(
      object({
        inputTokens: safeUInt(),
        error: literals(["context_overflow", "context_window_exceeded"] as const),
        attempt: ordinal(),
      }),
    ),
    failure: Type.Optional(
      object({
        errorClass: Type.Literal("compaction_limit"),
        limit: literals(["max_compactions_per_turn", "thrash"] as const),
      }),
    ),
  },
  "heniochos/context/compaction-recorded@1",
);
export const compactionBodySources = {
  ContextCompactionRecordedBody: ContextCompactionRecordedBodySchema,
} as const;
