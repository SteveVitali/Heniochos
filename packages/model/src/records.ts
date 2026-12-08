/**
 * The `model.call.*` payload builders (SD-084; ADR-150; REQ-KRN-317, -319, -331; K4 §3.12, §8). `model`
 * is the sole writer of model attempts: the loop (or T41's resumer, for a reconstructed failure)
 * appends what these build. Only R1 family 4 kinds and family 16 deltas exist, so an abort is
 * `model.call.failed` with class `aborted` and a pause is `model.call.completed` with stop `paused`.
 * A terminal record carries its usage and cost records by structural reference: the builder returns
 * their canonical bytes for the content store beside the draft, so the body stays bounded. Every
 * usage and cost record carries the call's purpose, and the two must agree.
 */
import {
  type ContentRef,
  type Refusal,
  type Result,
  canonicalize,
  digest,
  err,
  ok,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import type { ComponentIdentity } from "@heniochos/contracts/compose";
import {
  type CallEstimate,
  type CallMetadata,
  type CostRecord,
  type CredentialMode,
  type ModelCallTiming,
  type ModelError,
  type ModelEvent,
  type ModelRequest,
  type UsageRecord,
  checkPurpose,
} from "@heniochos/contracts/model";
import type {
  ContentInput,
  EffectClass,
  EventDraft,
  StructuralRef,
} from "@heniochos/contracts/run";
import type { CapabilityCheck } from "./capabilities.js";
import type { MappedStop, ModelDialect } from "./dialects.js";

/** The committed body schemas of the four `model.call.*` kinds, by id and the digest of the committed file; a test holds each equal to `packages/contracts/schemas/model/`. */
export const MODEL_EVENT_SCHEMAS = Object.freeze({
  "model.call.requested": {
    id: "heniochos/model/call-requested@1",
    digest: "sha256:382b985e20671a86c709266d81eb05eea1838c060bb8f6246ca72e3b7c5b8501",
  },
  "model.call.completed": {
    id: "heniochos/model/call-completed@1",
    digest: "sha256:cc68490584000fd6cab4d972221eac353986c65afb9ceebf4ca6193ef6f52754",
  },
  "model.call.failed": {
    id: "heniochos/model/call-failed@1",
    digest: "sha256:63cab41e6e3772fea67b65a67eea38be7ae009889fde612d571cc9cfd14aeeeb",
  },
  "model.call.delta": {
    id: "heniochos/model/call-delta@1",
    digest: "sha256:63cf1f65dac2d33e32f567cf3d6c2ea7577e87c76588e50ae03dcd34df3aef41",
  },
} as const);
export type ModelKind = keyof typeof MODEL_EVENT_SCHEMAS;

/** A structural artifact to store before the draft is appended: its reference, as the body names it, and its bytes. */
export interface StructuralArtifact {
  readonly ref: StructuralRef;
  readonly input: ContentInput;
}
/** A terminal draft and the structural artifacts its body references. */
export interface TerminalRecord {
  readonly draft: EventDraft;
  readonly artifacts: readonly StructuralArtifact[];
}

/** A record's canonical bytes as a structural artifact: plain `sha256:` over the bytes, as the content store addresses them. */
export function structuralArtifact(value: unknown): Result<StructuralArtifact, Refusal> {
  const text = canonicalize(value);
  if (!text.ok) {
    return text;
  }
  const bytes = new TextEncoder().encode(text.value);
  return ok({
    ref: {
      digest: unwrap(digest(value), "model"),
      digestDomain: "structural@1",
      byteLength: bytes.length,
    } as StructuralRef,
    input: { bytes, mediaType: "application/json", class: "structural" },
  });
}

const draft = (kind: ModelKind, payload: object, step?: number): EventDraft =>
  ({
    kind,
    schema: MODEL_EVENT_SCHEMAS[kind],
    ...(step !== undefined ? { scope: { step } } : {}),
    payload,
  }) as unknown as EventDraft;
const purposeOf = (r: UsageRecord | CostRecord): unknown =>
  r.attribution.kind === "attempt"
    ? r.attribution.purpose
    : r.attribution.kind === "aggregate"
      ? "aggregate"
      : undefined;
const bounded = (s: string | undefined, max: number) =>
  s === undefined || (s.length >= 1 && s.length <= max && !/\s/u.test(s));

/** The usage and cost of one attempt, checked to carry the same known purpose (REQ-KRN-331), as artifacts. */
function accounting(
  usage: UsageRecord | undefined,
  cost: CostRecord | undefined,
): Result<{ usage?: StructuralArtifact; cost?: StructuralArtifact }, Refusal> {
  if (usage) {
    const p = purposeOf(usage);
    if (p !== "aggregate") {
      const checked = checkPurpose(p);
      if (!checked.ok) {
        return checked;
      }
    }
    if (cost && purposeOf(cost) !== p) {
      return err(
        refusal("purpose_mismatch", "a call's cost carries its usage's purpose", [
          "cost",
          "attribution",
          "purpose",
        ]),
      );
    }
  } else if (cost) {
    return err(
      refusal("usage_missing", "a cost record is recorded with the usage it prices", ["cost"]),
    );
  }
  const u = usage ? structuralArtifact(usage) : undefined;
  const c = cost ? structuralArtifact(cost) : undefined;
  if (u && !u.ok) {
    return u;
  }
  if (c && !c.ok) {
    return c;
  }
  return ok({ ...(u ? { usage: u.value } : {}), ...(c ? { cost: c.value } : {}) });
}

/** What the loop knows when it commits a request, before dispatch. */
export interface RequestedInput {
  readonly request: Pick<ModelRequest, "call" | "attempt" | "purpose" | "model">;
  /** T34's `callMetadata`: the bounded request parameters and the endpoint's host and port. */
  readonly metadata: Pick<CallMetadata, "params" | "endpoint">;
  readonly route: {
    readonly endpointClass: "provider" | "gateway" | "local";
    readonly product?: string;
    readonly dialect: ModelDialect;
  };
  /** The adapter's identity; its implementation digest is required (REQ-KRN-317). */
  readonly adapter: ComponentIdentity;
  readonly estimate: CallEstimate;
  /** `checkRequest`'s strict mode: requested and applied. */
  readonly strict: CapabilityCheck["strict"];
  /** The request body as sent, captured through the content store. */
  readonly requestRef: ContentRef;
  /** The highest class among the provider-executed tools the request enables; absent when it enables none (REQ-ARCH-918, REQ-RUN-318). */
  readonly effectCeiling?: EffectClass;
  /** The mode of the credential handle the call is dispatched with (S4 §3.8; ADR-168); absent when it carries none. */
  readonly credentialMode?: CredentialMode;
  readonly step?: number;
}

/** `model.call.requested` (REQ-KRN-317): the model reference, endpoint class, product, dialect, adapter identity and digest, estimate and strict mode, the effect ceiling of its provider-executed tools, and the credential mode. */
export function requestedDraft(input: RequestedInput): Result<EventDraft, Refusal> {
  const purpose = checkPurpose(input.request.purpose);
  if (!purpose.ok) {
    return purpose;
  }
  const { kind, version, implDigest } = input.adapter;
  if (implDigest === undefined) {
    return err(
      refusal("adapter_digest_missing", "every call records its adapter's implementation digest", [
        "adapter",
        "implDigest",
      ]),
    );
  }
  if (!bounded(input.route.product, 64)) {
    return err(refusal("metadata_out_of_bound", "the product is a bounded label", ["product"]));
  }
  return ok(
    draft(
      "model.call.requested",
      {
        call: input.request.call,
        attempt: input.request.attempt,
        purpose: purpose.value,
        model: input.request.model,
        endpointClass: input.route.endpointClass,
        ...(input.route.product !== undefined ? { product: input.route.product } : {}),
        dialect: input.route.dialect,
        adapter: { kind, version, implDigest },
        params: input.metadata.params,
        endpoint: input.metadata.endpoint,
        estimate: input.estimate,
        strict: input.strict,
        request: input.requestRef,
        ...(input.effectCeiling !== undefined ? { effectCeiling: input.effectCeiling } : {}),
        ...(input.credentialMode !== undefined ? { credentialMode: input.credentialMode } : {}),
      },
      input.step,
    ),
  );
}

/**
 * The committed revision-2 body schema of `model.call.requested`, by id and the digest of the committed
 * file (a test holds it equal); `MODEL_EVENT_SCHEMAS` keeps revision 1.
 */
const REQUESTED_WITH_ASSEMBLY_SCHEMA = Object.freeze({
  id: "heniochos/model/call-requested@2",
  digest: "sha256:5b315e6fb3155b47868e991686dcd29877c1b80d8bf7b7ecc0000850ba7a6bc0",
} as const);

/**
 * `model.call.requested` at revision 2 (SD-133; REQ-POS-204; ADR-355): `requestedDraft`'s record, under
 * its checks unchanged, with `requestRef` the request's chunk manifest and `assembly` its stored
 * assembly, so the request reads back from the ledger alone.
 */
export function requestedAssemblyDraft(
  input: RequestedInput,
  assembly: StructuralRef,
): Result<EventDraft, Refusal> {
  const d = requestedDraft(input);
  if (!d.ok) {
    return d;
  }
  const payload = { ...(d.value.payload as object), assembly };
  return ok({
    ...d.value,
    schema: REQUESTED_WITH_ASSEMBLY_SCHEMA,
    payload,
  } as unknown as EventDraft);
}

/** What a completed (or paused) call returned. */
export interface CompletedInput {
  readonly call: number;
  readonly attempt: number;
  /** The mapped stop with its raw value (`mapStopReason`). */
  readonly stop: MappedStop;
  /** The model the provider reported answering, and the upstream a gateway reported routing to. */
  readonly responseModel?: string;
  readonly routedUpstream?: string;
  readonly usage: UsageRecord;
  readonly cost: CostRecord;
  readonly reasoningBlocks: number;
  readonly toolCalls: number;
  readonly timing: ModelCallTiming;
  readonly responseRef: ContentRef;
  readonly step?: number;
}

/** `model.call.completed`: the stop and its raw value, the response model and routed upstream as reported, and the usage and cost records. */
export function completedDraft(input: CompletedInput): Result<TerminalRecord, Refusal> {
  if (!bounded(input.stop.raw, 128)) {
    return err(
      refusal("metadata_out_of_bound", "a raw stop value is a bounded label", ["rawStop"]),
    );
  }
  if (!bounded(input.responseModel, 256) || !bounded(input.routedUpstream, 256)) {
    return err(
      refusal(
        "metadata_out_of_bound",
        "the response model and routed upstream are bounded labels",
        ["responseModel"],
      ),
    );
  }
  const acc = accounting(input.usage, input.cost);
  if (!acc.ok) {
    return acc;
  }
  const { usage, cost } = acc.value as { usage: StructuralArtifact; cost: StructuralArtifact };
  const payload = {
    call: input.call,
    attempt: input.attempt,
    stop: input.stop.stop,
    ...(input.stop.raw !== undefined ? { rawStop: input.stop.raw } : {}),
    ...(input.responseModel !== undefined ? { responseModel: input.responseModel } : {}),
    ...(input.routedUpstream !== undefined ? { routedUpstream: input.routedUpstream } : {}),
    usage: usage.ref,
    cost: cost.ref,
    reasoningBlocks: input.reasoningBlocks,
    toolCalls: input.toolCalls,
    timing: input.timing,
    response: input.responseRef,
  };
  return ok({
    draft: draft("model.call.completed", payload, input.step),
    artifacts: [usage, cost],
  });
}

/** What a failed, aborted or reconstructed call left. */
export interface FailedInput {
  readonly call: number;
  readonly attempt: number;
  readonly error: ModelError;
  /** Partial usage and cost: every field the provider sent before the failure (REQ-KRN-309 is T44's). */
  readonly usage?: UsageRecord;
  readonly cost?: CostRecord;
  /** A resumer's reconstruction of a call a driver stop cut off (T41, SD-079). */
  readonly reconstructed?: "driver_stop";
  /** A reconstruction of a request whose effect ceiling is above `observe`: the provider may have executed its tools (REQ-RUN-403). */
  readonly providerEffects?: "may_have_run";
  readonly step?: number;
}

/** `model.call.failed`: the classified error and the partial accounting; an abort is this kind with class `aborted` (REQ-KRN-319). */
export function failedDraft(input: FailedInput): Result<TerminalRecord, Refusal> {
  if (input.reconstructed !== undefined && input.error.class !== "aborted") {
    return err(
      refusal("reconstruction_invalid", "a reconstructed call is closed as aborted", [
        "error",
        "class",
      ]),
    );
  }
  if (input.providerEffects !== undefined && input.reconstructed === undefined) {
    return err(
      refusal(
        "reconstruction_invalid",
        "only a reconstruction says the provider may have run its tools",
        ["providerEffects"],
      ),
    );
  }
  const acc = accounting(input.usage, input.cost);
  if (!acc.ok) {
    return acc;
  }
  const payload = {
    call: input.call,
    attempt: input.attempt,
    error: input.error,
    ...(acc.value.usage ? { usage: acc.value.usage.ref } : {}),
    ...(acc.value.cost ? { cost: acc.value.cost.ref } : {}),
    ...(input.reconstructed ? { reconstructed: { reason: input.reconstructed } } : {}),
    ...(input.providerEffects ? { providerEffects: input.providerEffects } : {}),
  };
  return ok({
    draft: draft("model.call.failed", payload, input.step),
    artifacts: [acc.value.usage, acc.value.cost].filter(
      (a): a is StructuralArtifact => a !== undefined,
    ),
  });
}

/** A stored response's parts: `ModelRequest`'s message vocabulary. */
type ResponsePart = ModelRequest["messages"][number]["content"][number];
/**
 * A completed call's stored response (K4 §8, the response by reference; ADR-310), built from that
 * attempt's normalized events: the assistant turn in `ModelRequest`'s message parts, in block order.
 * Each text block is one text part, each reasoning block keeps its continuation reference, and each tool
 * call keeps the provider's call id, its name and its arguments as sent. A text block the stream never
 * ended follows the ended ones. `context`'s `requestParts` renders it as that turn.
 */
export function responseOf(events: readonly ModelEvent[]): {
  readonly v: "heniochos/model/response@1";
  readonly role: "assistant";
  readonly content: readonly ResponsePart[];
} {
  const texts = new Map<number, string>();
  const content: ResponsePart[] = [];
  for (const e of events) {
    if (e.type === "text_delta") {
      texts.set(e.block, (texts.get(e.block) ?? "") + e.delta);
    } else if (e.type === "text_end") {
      content.push({ type: "text", text: texts.get(e.block) ?? "" });
      texts.delete(e.block);
    } else if (e.type === "reasoning_end") {
      content.push({ type: "reasoning", block: e.reasoning });
    } else if (e.type === "tool_call") {
      content.push({
        type: "tool_call",
        call: e.call,
        name: e.name,
        argumentsJson: e.argumentsJson,
      });
    }
  }
  const unended = [...texts.entries()].sort(([a], [b]) => a - b);
  for (const [, text] of unended) {
    content.push({ type: "text", text });
  }
  return { v: "heniochos/model/response@1", role: "assistant", content };
}

/** The error of an aborted call: never retried by default, and never a separate kind. */
export const abortedError = (): ModelError => ({ class: "aborted", retryable: false });

/** One ephemeral `model.call.delta` frame (family 16), after its committed request; published on P-live only, never appended. */
export interface DeltaFrame {
  readonly kind: "model.call.delta";
  readonly schema: (typeof MODEL_EVENT_SCHEMAS)["model.call.delta"];
  readonly payload: {
    readonly call: number;
    readonly after: number;
    readonly part: "text" | "reasoning" | "tool_input";
    readonly block?: number;
    readonly toolCall?: string;
    readonly delta: string;
  };
}
export function deltaFrame(payload: DeltaFrame["payload"]): Result<DeltaFrame, Refusal> {
  if (payload.delta.length > 16_384) {
    return err(
      refusal("metadata_out_of_bound", "a delta frame carries at most 16384 characters; split it", [
        "delta",
      ]),
    );
  }
  return ok({ kind: "model.call.delta", schema: MODEL_EVENT_SCHEMAS["model.call.delta"], payload });
}
