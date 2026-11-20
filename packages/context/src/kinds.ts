/**
 * R1 family 9 in the `context` part (SD-131; ADR-194; K2 §7; REQ-KRN-556, REQ-POS-708): the three kinds
 * the part writes, each durable with `replay` retention, adding no kind of its own; the committed body
 * schema of each kind it builds at C0; and the part's refusal codes, snake_case, with the reason-code
 * schema a typed handle resolution names.
 */
import { type Refusal, type SchemaRef, digest, refusal } from "@heniochos/contracts";

export const PART = "context";
/** R1 family 9: the only kinds the context part writes (REQ-KRN-556). Each decides the transcript, so each keeps `replay` retention. */
export const CONTEXT_KINDS = Object.freeze([
  "context.message.appended",
  "context.compaction.recorded",
  "context.edit.recorded",
] as const);
export type ContextKind = (typeof CONTEXT_KINDS)[number];

const schema = (id: string, hex: string): SchemaRef =>
  Object.freeze({ id, digest: `sha256:${hex}` }) as SchemaRef;
/** The committed body schema of each kind the part builds at C0, by digest (a test holds each equal to its committed file). */
export const CONTEXT_SCHEMAS = Object.freeze({
  "context.compaction.recorded": schema(
    "heniochos/context/compaction-recorded@1",
    "bf93ba3be67b2cd8085e87fb9994781ab6eac1a812fa5275dc1e37b1b7dc8ce0",
  ),
  "context.edit.recorded": schema(
    "heniochos/context/edit-recorded@1",
    "6b1ba5807553e5e12218d552d1128023aea3da5d559465d47812bad13b9ac59c",
  ),
  "context.message.appended": schema(
    "heniochos/context/message-appended@1",
    "d068ef1eed7770b9c3f9aa604f7287829b9e56c887c1f3a334fac9f7daca5c91",
  ),
});

/** The part's refusal codes and what each refuses. `feature_unavailable` and `content_missing` reuse other parts' codes. */
export const CONTEXT_REFUSALS = Object.freeze({
  handle_malformed: "the text is not `<kind>:<n>` with a positive ordinal",
  handle_positional: "a position (a message, step, turn or bare index) never addresses an artifact",
  handle_kind_unregistered: "the handle's kind is not registered to an owning part",
  handle_unbound: "the handle has no committed binding in the run's lineage",
  handle_ordinal_invalid: "a new binding's ordinal is not one more than its kind's lineage maximum",
  handle_binding_invalid:
    "a content handle binds its committed blob; a live `proc` handle binds none",
  edit_target_unknown: "a replace names an exact item of the transcript",
  edit_not_on_boundary:
    "an edit lands on a step boundary, never between a model call and its result",
  content_missing: "a referenced blob has no committed bytes, so assembly is refused",
  content_corrupt: "a referenced blob fails its authentication or digest, so assembly is refused",
  content_unavailable: "the content read was refused (for example, the keystore is unavailable)",
  content_ref_invalid: "a placeholder is captured content, referenced by a keyed content reference",
  feature_unavailable:
    "a later slice: rewind and omit, fork lineage folding, extension-kind bindings, reading `in` and `proc` handles, the C1 compaction reasons and operations; or a view outside `ContextNeed`",
  edits_pending:
    "a history item renders as a placeholder whose edit is not committed: commit `prepareHistory`'s edits first",
  prefix_unstable:
    "within an epoch a request's non-volatile chunks extend the last request's; any other change needs a recorded compaction or edit",
  surface_unbound: "no recorded tool surface is the one the stable tier renders",
  tool_change_unrecorded:
    "a tool-set change this dialect cannot render append-only needs a recorded `refresh_prefix` edit first",
  span_unknown: "a `summarize` view's span covers no live history item",
  static_budget_exceeded:
    "a static tier's tokens exceed its declared budget, so admission is refused (REQ-KRN-508)",
  request_unreadable:
    "a recorded request's assembly or request-body chunks do not read back as the segments name them",
  window_unresolved:
    "compaction is bound, but the request's model states no window and no fallback window is declared",
  compaction_reason_invalid:
    "an explicit `compact` directive's reason is a non-threshold member of `CompactionReason`; threshold compaction is the driver's and overflow is the reactive path's",
  plan_invalid:
    "a strategy's plan covers the oldest live span and keeps a tail that starts on a user or assistant item, never splitting a tool call from its result",
  summary_unrecorded:
    "a summary is the response of a completed `compaction`-purpose call already in the lineage",
  summary_off_template:
    "an off-template summariser reply gets its repair nudge before the record; once the nudges are spent the compaction falls back to eviction",
  seam_missing: "a required seam is not supplied at construction",
  state_block_missing:
    "an applied compaction with the state carrier on has no code-rendered state block: no strategy or port omits it",
  state_overflow_unbound:
    "an overflowing state class names a handle that the record does not bind after the span's (INV-K2-2)",
  compaction_unbound:
    "an applied compaction's covered span is not bound to the record's first `hist` handle (INV-K2-2)",
});
export type ContextRefusalCode = keyof typeof CONTEXT_REFUSALS;
/** The schema of the reason codes a typed resolution names (`heniochos/context/reason-codes@1`). */
export const CONTEXT_REASONS: SchemaRef = Object.freeze({
  id: "heniochos/context/reason-codes@1",
  digest: (
    digest([
      ...Object.keys(CONTEXT_REFUSALS),
      "resumed",
      "sandbox_session_ended",
      "erased",
      "redacted",
      "expired",
    ]) as { readonly value: SchemaRef["digest"] }
  ).value,
}) as SchemaRef;
export const refuse = (
  code: ContextRefusalCode,
  reason: string,
  path?: readonly (string | number)[],
): Refusal => refusal(code, reason, path);
