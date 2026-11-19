/**
 * The context part's event bodies (SD-131; T52; K2 §3.6, §6.6 and §7; REQ-KRN-556, REQ-POS-708), each
 * bounded so its kind's `maxBodyBytes` is derived (ADR-105): R1 family 9's `context.edit.recorded` (one
 * C0 edit, `replace` or `refresh_prefix`, the epoch it starts and the handles it binds inline) and
 * `context.message.appended` (a context-originated message, its bytes by reference). Family 9's third
 * kind, `context.compaction.recorded`, is bounded by the compaction ticket (T75; D-T52-1). Registered
 * after every other source, so no earlier type's printed form changes. Off the export map (ADR-023).
 */
import { Type } from "typebox";
import { contextItemRef, handleBinding } from "./harness.js";
import { identifierPatterns } from "../identifiers.js";
import { contentRef, digest, eventRef, literals, object } from "./identity.js";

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
