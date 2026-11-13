/**
 * The `ModelClient` seam (SD-039; ADR-063; spec §4.1, §6.1; K4 §3.3–§3.4, X1 §8 and ruling XR-15,
 * U1 §3.5), C0 slice, declared over the generated types of the records it carries. `model`
 * implements it (T44). A request option controls one model call (`ModelCallOptions`); the common
 * cancellation options control the method's execution (`CommonCallOptions`): the two never merge.
 * Capabilities are facts from a catalogue, a probe or a declaration, never guessed from a vendor
 * or dialect name; an unknown fact stays `unknown`.
 */
import type { CommonCallOptions } from "../cancellation.js";
import type { CallEstimate, ComponentIdentity, ContentRef, CostRecord, Digest, ModelCapabilities, ModelError, ModelRef, ModelRequest, ReasoningBlock, Refusal, StopReason, UsageRecord } from "../generated/types.js";
import type { JsonObject, JsonValue } from "../json.js";
import type { EventStream } from "../streams.js";

/**
 * The per-call options of one model call. Credentials enter only as an injected handle at dispatch
 * (T44's `CredentialHandle`, D-T12-3); they are never part of a request, an event or a record.
 */
export interface ModelCallOptions {
  /** What the call records of the request it sent: the body's digest, with or without the stored body; `raw` stream parts are debug only, never durable. */
  readonly capture: { readonly requestBody: "digest+artifact" | "digest"; readonly raw: boolean };
}

/**
 * K4's closed 13-kind event union. Every stream ends with exactly one terminal event (`finish`,
 * `error` or `aborted`) carrying usage and cost; partial usage is kept on abort. `raw` appears only
 * with `capture.raw` and is never ledgered.
 */
export type ModelEvent =
  | {
      readonly type: "start";
      readonly model: ModelRef;
      readonly responseModel?: string;
      readonly dialect: string;
      readonly adapter: ComponentIdentity;
      /** The sent body's digest, and what the adapter added beyond the declared request (K4 F9; normally nothing). */
      readonly request: { readonly digest: Digest; readonly ref?: ContentRef; readonly injected: readonly { readonly kind: string; readonly digest: Digest }[] };
      readonly usage?: UsageRecord;
      readonly warnings: readonly { readonly code: string; readonly detail?: JsonObject }[];
    }
  | { readonly type: "text_delta"; readonly block: number; readonly delta: string }
  | { readonly type: "text_end"; readonly block: number; readonly citations?: readonly JsonObject[] }
  | { readonly type: "reasoning_delta"; readonly block: number; readonly delta: string }
  | { readonly type: "reasoning_end"; readonly block: number; readonly reasoning: ReasoningBlock }
  | { readonly type: "tool_input_delta"; readonly call: string; readonly name: string; readonly delta: string }
  | { readonly type: "tool_call"; readonly call: string; readonly name: string; readonly argumentsJson: string; readonly parsed: JsonObject | { readonly malformed: string } }
  | { readonly type: "provider_tool"; readonly call: string; readonly name: string; readonly input: JsonValue; readonly result?: JsonValue | ContentRef }
  | { readonly type: "warning"; readonly warning: { readonly code: string; readonly detail?: JsonObject } }
  | { readonly type: "raw"; readonly value: JsonValue }
  | {
      readonly type: "finish";
      readonly stop: StopReason;
      readonly rawStop: string | undefined;
      readonly stopDetail?: JsonObject;
      readonly usage: UsageRecord;
      readonly cost: CostRecord;
      readonly reasoningBlocks: number;
      readonly toolCalls: number;
    }
  | { readonly type: "error"; readonly error: ModelError; readonly usage?: UsageRecord; readonly cost?: CostRecord }
  | { readonly type: "aborted"; readonly by: "signal" | "timeout"; readonly usage: UsageRecord; readonly cost: CostRecord };

/** The seam every loop calls: capability facts, a pure pre-dispatch estimate, and one normalized stream per call. */
export interface ModelClient {
  /** The model's facts, or a typed refusal when none are known; never a guess. */
  capabilities(model: ModelRef, options?: CommonCallOptions): Promise<ModelCapabilities | Refusal>;
  /** Pure: the input-token estimate and the cost bound the guard checks before dispatch. */
  estimate(request: ModelRequest): CallEstimate;
  stream(request: ModelRequest, call: ModelCallOptions, options?: CommonCallOptions): EventStream<ModelEvent>;
}
