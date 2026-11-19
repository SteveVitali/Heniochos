/**
 * The `ModelClient` seam (SD-039; ADR-063; spec §4.1, §6.1; K4 §3.3–§3.4, X1 §8 and ruling XR-15,
 * U1 §3.5), C0 slice, declared over the generated types of the records it carries. `model`
 * implements it (T44). A request option controls one model call (`ModelCallOptions`); the common
 * cancellation options control the method's execution (`CommonCallOptions`): the two never merge.
 * Capabilities are facts from a catalogue, a probe or a declaration, never guessed from a vendor
 * or dialect name; an unknown fact stays `unknown`.
 */
import type { CallOptions, CommonCallOptions } from "../cancellation.js";
import type {
  ArtifactRef,
  CallEstimate,
  ComponentIdentity,
  ContentRef,
  CostRecord,
  Digest,
  ModelCapabilities,
  ModelError,
  ModelRef,
  ModelRequest,
  ReasoningBlock,
  Refusal,
  StopReason,
  UsageRecord,
} from "../generated/types.js";
import type { JsonObject, JsonValue } from "../json.js";
import type { Result } from "../result.js";
import type { ContentInput, ContentResult } from "../run/content.js";
import type { EventStream } from "../streams.js";

/**
 * A credential as a model call receives it (SD-086; ADR-168; REQ-KRN-316; S4 §3.5, §3.8): only ever a
 * handle, resolved at dispatch, never a value inside a request, an event, a record, an artifact or
 * an error body. `brokered` is the composition default: the call goes to the broker route at
 * `baseUrl` with the run-capability placeholders in `headers`, and the broker injects the key.
 * `direct` is the named weaker mode for a standalone adopter: `source` yields the secret's bytes at
 * dispatch, in the adopter's own process. A handle holds no secret value itself.
 */
export type CredentialHandle =
  | {
      readonly kind: "brokered";
      readonly route: string;
      readonly baseUrl: string;
      readonly headers: Readonly<Record<string, string>>;
    }
  | { readonly kind: "direct"; readonly mode: "standalone"; readonly source: DirectSecret };
/** The credential mode every call records (`model.call.requested.credentialMode`; REQ-SEC-440). */
export type CredentialMode = CredentialHandle["kind"];
/** A `direct` handle's source: the secret's bytes at dispatch, or a typed refusal. The bytes are used once and never kept. */
export interface DirectSecret {
  resolve(options?: CallOptions): Promise<Uint8Array | Refusal>;
}

/**
 * What a model call stores and reads back through the run's content store (SD-085; ADR-167; T33's content
 * model, ADR-142, ADR-143): the request body sent as `request-manifest@1` segments, captured content
 * such as a reasoning block's continuation data or a redacted error body, and a stored item read
 * back for a replay. The `ledger` part's run content writer and reader implement it.
 */
export interface CallContent {
  request(
    segments: readonly Uint8Array[],
    options?: CallOptions,
  ): Promise<Result<{ readonly ref: ArtifactRef }, Refusal>>;
  capture(
    input: ContentInput,
    options?: CallOptions,
  ): Promise<Result<{ readonly ref: ArtifactRef }, Refusal>>;
  content(ref: ArtifactRef, options?: CallOptions): Promise<ContentResult>;
}

/**
 * The per-call options of one model call. Credentials enter only as an injected handle at dispatch
 * (`CredentialHandle`, D-T12-3); they are never part of a request, an event or a record. A call with
 * no handle sends no credential (a local endpoint, a fake).
 */
export interface ModelCallOptions {
  /** What the call records of the request it sent: the body's digest, with or without the stored body; `raw` stream parts are debug only, never durable. */
  readonly capture: { readonly requestBody: "digest+artifact" | "digest"; readonly raw: boolean };
  readonly credentials?: CredentialHandle;
}

/**
 * K4's closed 13-kind event union. Every stream ends with exactly one terminal event (`finish`,
 * `error` or `aborted`) carrying usage and cost; partial usage is kept on abort. `raw` appears only
 * with `capture.raw` and is never ledgered. `model`'s client yields `start` before it dispatches, so
 * a loop commits `model.call.requested` from it first, and reports the response model on `finish`
 * (ADR-167).
 */
export type ModelEvent =
  | {
      readonly type: "start";
      readonly model: ModelRef;
      readonly responseModel?: string;
      readonly dialect: string;
      readonly adapter: ComponentIdentity;
      /** The sent body's digest, and what the adapter added beyond the declared request (K4 F9; normally nothing). */
      readonly request: {
        readonly digest: Digest;
        readonly ref?: ContentRef;
        readonly injected: readonly { readonly kind: string; readonly digest: Digest }[];
      };
      readonly usage?: UsageRecord;
      readonly warnings: readonly { readonly code: string; readonly detail?: JsonObject }[];
    }
  | { readonly type: "text_delta"; readonly block: number; readonly delta: string }
  | {
      readonly type: "text_end";
      readonly block: number;
      readonly citations?: readonly JsonObject[];
    }
  | { readonly type: "reasoning_delta"; readonly block: number; readonly delta: string }
  | { readonly type: "reasoning_end"; readonly block: number; readonly reasoning: ReasoningBlock }
  | {
      readonly type: "tool_input_delta";
      readonly call: string;
      readonly name: string;
      readonly delta: string;
    }
  | {
      readonly type: "tool_call";
      readonly call: string;
      readonly name: string;
      readonly argumentsJson: string;
      readonly parsed: JsonObject | { readonly malformed: string };
    }
  | {
      readonly type: "provider_tool";
      readonly call: string;
      readonly name: string;
      readonly input: JsonValue;
      readonly result?: JsonValue | ContentRef;
    }
  | {
      readonly type: "warning";
      readonly warning: { readonly code: string; readonly detail?: JsonObject };
    }
  | { readonly type: "raw"; readonly value: JsonValue }
  | {
      readonly type: "finish";
      readonly stop: StopReason;
      readonly rawStop: string | undefined;
      /** The model the provider reported answering, as sent. */
      readonly responseModel?: string;
      readonly stopDetail?: JsonObject;
      readonly usage: UsageRecord;
      readonly cost: CostRecord;
      readonly reasoningBlocks: number;
      readonly toolCalls: number;
    }
  | {
      readonly type: "error";
      readonly error: ModelError;
      readonly usage?: UsageRecord;
      readonly cost?: CostRecord;
    }
  | {
      readonly type: "aborted";
      readonly by: "signal" | "timeout";
      readonly usage: UsageRecord;
      readonly cost: CostRecord;
    };

/** The seam every loop calls: capability facts, a pure pre-dispatch estimate, and one normalized stream per call. */
export interface ModelClient {
  /** The model's facts, or a typed refusal when none are known; never a guess. */
  capabilities(model: ModelRef, options?: CommonCallOptions): Promise<ModelCapabilities | Refusal>;
  /** Pure: the input-token estimate and the cost bound the guard checks before dispatch. */
  estimate(request: ModelRequest): CallEstimate;
  stream(
    request: ModelRequest,
    call: ModelCallOptions,
    options?: CommonCallOptions,
  ): EventStream<ModelEvent>;
}
