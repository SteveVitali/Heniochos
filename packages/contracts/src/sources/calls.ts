/**
 * Call outcomes, assembly records, final output, concurrency classification and stop kinds
 * (SD-178, SD-179, SD-180; ADR-073 to ADR-075; spec §9.1, REQ-KRN-414, -415, -418, -504, -505, -508;
 * K3 §4.4–§4.7, §6.7 and §9.3, K2 §3.4 and §4.2), C0 slice. Exactly one `CallOutcome` per proposed
 * call; the `AssemblyRecord` rides on `model.call.requested`. Types only: `tools`, `context` and
 * `kernel` produce and read them (T66, T68, T69, T51). Off the export map (ADR-023).
 */
import { type TSchema, Type } from "typebox";
import {
  CALL_REJECTIONS,
  COMPACTION_REASONS,
  CONTENT_SOURCES,
  STOP_KINDS,
  STRUCTURAL_SOURCES,
  TIERS,
  TOOL_ERROR_CLASSES,
} from "../harness/vocabulary.js";
import { componentIdentity } from "./compose.js";
import { FlowIntegritySchema, labeledRef } from "./flow.js";
import {
  contentDigest,
  contentRef,
  digest,
  eventRef,
  id,
  immutableRef,
  literals,
  object,
  recordRef,
  safeUInt,
} from "./identity.js";

const label = () => Type.String({ minLength: 1, maxLength: 256, pattern: "^\\S+$" });
const route = () => literals(["native", "submit"] as const);
const argError = ($id?: string) =>
  object(
    {
      pointer: Type.String({ pattern: "^(?:/[^/]*)*$", maxLength: 1024 }),
      expected: label(),
      received: label(),
    },
    $id,
  );
/** One argument error: a JSON pointer with the expected and received kinds (REQ-KRN-414). */
export const ArgErrorSchema = argError("heniochos/arg-error@1");
/** At most five argument errors; never a generic retry string. */
const argErrors = () => Type.Array(argError(), { maxItems: 5 });
const METHODS = ["provider_count", "local_tokenizer", "heuristic", "reported_plus_delta"] as const;
const count = ($id?: string) => object({ value: safeUInt(), method: literals(METHODS) }, $id);
/** A token count with the method that produced it (K4's `Count`). */
export const TokenCountSchema = count("heniochos/token-count@1");

export const CallRejectionSchema = Type.Union(literals(CALL_REJECTIONS).anyOf, {
  $id: "heniochos/call-rejection@1",
});
export const ToolErrorClassSchema = Type.Union(literals(TOOL_ERROR_CLASSES).anyOf, {
  $id: "heniochos/tool-error-class@1",
});
export const StopKindSchema = Type.Union(literals(STOP_KINDS).anyOf, {
  $id: "heniochos/stop-kind@1",
});
const stop = () => Type.Union(StopKindSchema.anyOf);
const tool = () => id("tool");
/**
 * K3's closed outcome of one proposed call. A rejection never reached a decision or an executor; a
 * tool's result and error text are captured content, its result labelled. `tool` keys the
 * identical-error guard.
 */
export const CallOutcomeSchema = Type.Union(
  [
    object({
      kind: Type.Literal("rejected"),
      tool: Type.Optional(tool()),
      rejection: Type.Union(CallRejectionSchema.anyOf),
      errors: argErrors(),
    }),
    object({ kind: Type.Literal("denied"), tool: tool(), decision: recordRef() }),
    object({ kind: Type.Literal("ok"), tool: tool(), result: labeledRef() }),
    object({
      kind: Type.Literal("tool_error"),
      tool: tool(),
      errorClass: Type.Union(ToolErrorClassSchema.anyOf),
      message: contentRef(),
      result: Type.Optional(labeledRef()),
    }),
    object({
      kind: Type.Literal("timeout"),
      tool: tool(),
      stop: stop(),
      acknowledged: Type.Boolean(),
    }),
    object({ kind: Type.Literal("cancelled"), tool: tool(), stop: stop() }),
    object({ kind: Type.Literal("unknown"), tool: tool() }),
  ],
  { $id: "heniochos/call-outcome@1" },
);
/** K3 §4.6's classification, never model-visible: an absent or failing classifier means `exclusive`. */
export const CallConcurrencySchema = object(
  {
    mode: literals(["shared", "exclusive"] as const),
    keys: Type.Optional(
      Type.Array(
        Type.String({
          pattern: "^(?:\\*(?:-read)?|(?:fs|proc|mcp|browser):\\S.*)$",
          maxLength: 4096,
        }),
      ),
    ),
  },
  "heniochos/call-concurrency@1",
);
/**
 * A declared final output's typing (K3 §9.3), by native structured output or `submit`: well-typed is
 * not accepted, which stays the validators'. A truncated output is never repaired or valid.
 */
export const FinalOutputSchema = Type.Union(
  [
    object({
      kind: Type.Literal("valid"),
      route: route(),
      result: contentRef(),
      repairs: Type.Array(label()),
      strict: literals(["enforced", "downgraded", "unrepresentable"] as const),
    }),
    object({
      kind: Type.Literal("invalid"),
      route: route(),
      rejection: literals(["unparseable", "invalid_arguments"] as const),
      errors: argErrors(),
      repairs: Type.Array(label()),
    }),
    object({ kind: Type.Literal("truncated"), route: route() }),
  ],
  { $id: "heniochos/final-output@1" },
);

// ---- Assembly (SD-179; K2 §3.4) ----

export const CompactionReasonSchema = Type.Union(literals(COMPACTION_REASONS).anyOf, {
  $id: "heniochos/compaction-reason@1",
});
/**
 * K1's `model_step.need` as a C0 directive carries it: the full transcript, a fresh prompt, or K2's
 * own summariser request. A directive's `metadata_only` is C1, with code mode (K2 §3.4).
 */
export const contextNeed = ($id?: string) =>
  Type.Union(
    [
      object({ view: Type.Literal("full") }),
      object({ view: Type.Literal("fresh"), prompt: contentRef() }),
      object({
        view: Type.Literal("summarize"),
        span: object({ from: eventRef(), through: eventRef() }),
      }),
    ],
    $id ? { $id } : {},
  );
/** The need a C0 step directive carries (`Directive`, `ledger.step.opened@1`). */
export const StepNeedSchema = contextNeed("heniochos/step-need@1");
/**
 * K2's `ContextNeed` (REQ-KRN-510): the directive's views and `metadata_only`, the stable and
 * context tiers with a descriptor of history spans and handles whose previews are at most
 * `previewBytes`.
 */
export const ContextNeedSchema = Type.Union(
  [
    ...contextNeed().anyOf,
    object({
      view: Type.Literal("metadata_only"),
      previewBytes: Type.Integer({ minimum: 0, maximum: 4096 }),
    }),
  ],
  { $id: "heniochos/context-need@1" },
);
const VIEWS = ["full", "fresh", "metadata_only", "summarize"] as const;
const segment = <S extends TSchema, C extends TSchema>(source: S, cls: C) =>
  object({
    tier: literals(TIERS),
    source,
    ref: Type.Union([eventRef(), immutableRef()]),
    class: cls,
    trust: Type.Union(FlowIntegritySchema.anyOf),
    role: literals(["system", "developer", "user", "assistant", "tool", "tools"] as const),
    chunk: Type.Union([digest(), contentDigest()]),
    tokens: count(),
  });
/** One request segment's provenance (REQ-KRN-504): only a `plan` or `framework` segment can be structural. */
export const AssemblySegmentSchema = Type.Union(
  [
    segment(literals(STRUCTURAL_SOURCES), literals(["structural", "content"] as const)),
    segment(literals(CONTENT_SOURCES), literals(["content"] as const)),
  ],
  {
    $id: "heniochos/assembly-segment@1",
  },
);
const range = ($id?: string) =>
  object({ first: safeUInt(), chunks: safeUInt(), tokens: count() }, $id);
/** One tier's chunk range in the request record, and its tokens. */
export const TierRangeSchema = range("heniochos/tier-range@1");
/**
 * K2's assembly record: the epoch, each tier's chunk range and tokens, the candidate cache
 * boundaries at the stable, context and history ends with the lookback guard, tokens by source,
 * notices, prefix reuse, the window and the estimate with its method and error bound (REQ-KRN-505, -508).
 */
export const AssemblyRecordSchema = object(
  {
    assembler: componentIdentity(),
    need: literals(VIEWS),
    epoch: safeUInt(),
    tiers: object({ stable: range(), context: range(), history: range(), volatile: range() }),
    boundaries: object({
      stable: safeUInt(),
      context: safeUInt(),
      history: safeUInt(),
      lookbackGuard: Type.Optional(safeUInt()),
    }),
    bySource: Type.Record(
      Type.String({ pattern: `^(?:${[...STRUCTURAL_SOURCES, ...CONTENT_SOURCES].join("|")})$` }),
      count(),
      { additionalProperties: false },
    ),
    notices: Type.Array(object({ provider: id("component-instance"), key: label() })),
    prefixReuse: Type.Optional(
      object({ from: eventRef(), chunks: safeUInt(), renderMismatch: Type.Boolean() }),
    ),
    window: object({
      tokens: safeUInt(),
      provenance: literals(["capability", "fallback", "declared"] as const),
    }),
    estimate: object({
      inputTokens: safeUInt(),
      method: literals(METHODS),
      errorBound: safeUInt(),
    }),
  },
  "heniochos/assembly-record@1",
);

export const callSources = {
  CallRejection: CallRejectionSchema,
  ToolErrorClass: ToolErrorClassSchema,
  StopKind: StopKindSchema,
  ArgError: ArgErrorSchema,
  CallOutcome: CallOutcomeSchema,
  CallConcurrency: CallConcurrencySchema,
  FinalOutput: FinalOutputSchema,
  CompactionReason: CompactionReasonSchema,
  StepNeed: StepNeedSchema,
  ContextNeed: ContextNeedSchema,
  TokenCount: TokenCountSchema,
  AssemblySegment: AssemblySegmentSchema,
  TierRange: TierRangeSchema,
  AssemblyRecord: AssemblyRecordSchema,
} as const;
