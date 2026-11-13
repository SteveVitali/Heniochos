/**
 * The payload bodies of the kinds the kind-table input states (`tooling/registry/kind-fields.json`;
 * D-T5-4; ADR-105), C0 slices. Each is bounded, because the generator derives its kind's
 * `maxBodyBytes` from the committed schema and refuses an unbounded one. Captured content is never a
 * body member: a content slot holds a `ContentRef` (REQ-RUN-223). Owners extend these under the same
 * ids while the package is unreleased (ADR-026's rule): the run header's links are T23's (added), the
 * model call's other fields T44's. The OTel mapping's fields (REQ-OBS-118; T1:951, T1 G4) are registered
 * sources a producer composes: non-content request parameters, the endpoint's host and port, the
 * first-chunk timing, and K3's `otelType` per tool. Off the export map (ADR-023).
 */
import { Type } from "typebox";
import { eventCorrelation } from "./envelope.js";
import { contentRef, eventSeq, id, literals, object, ordinal, safeUInt } from "./identity.js";
import { ModelRefSchema, StopReasonSchema, UsagePurposeSchema } from "./model.js";

const label = () => Type.String({ minLength: 1, maxLength: 256, pattern: "^\\S+$" });

/** The non-content request parameters (T1 G4: `params`); a stop sequence is counted, never recorded. */
export const ModelCallParamsSchema = object(
  {
    maxTokens: Type.Optional(safeUInt()),
    temperature: Type.Optional(Type.Number({ minimum: 0, maximum: 2 })),
    topP: Type.Optional(Type.Number({ minimum: 0, maximum: 1 })),
    stopSequences: Type.Optional(safeUInt()),
    reasoningLevel: Type.Optional(label()),
    stream: Type.Boolean(),
  },
  "heniochos/model/call-params@1",
);
/** The endpoint the call went to (`server.address`, `server.port`). */
export const ModelEndpointSchema = object(
  { host: Type.String({ minLength: 1, maxLength: 253, pattern: "^[A-Za-z0-9.:[\\]-]+$" }), port: Type.Integer({ minimum: 1, maximum: 65535 }) },
  "heniochos/model/endpoint@1",
);
/** Time to the first streamed chunk, in milliseconds; `unknown` when no chunk was timed, never zero. */
export const ModelCallTimingSchema = object({ firstChunkMs: Type.Union([safeUInt(), Type.Literal("unknown")]) }, "heniochos/model/call-timing@1");
/** K3's `ObservabilitySpec.otelType` per tool (`gen_ai.tool.type`). */
export const ToolObservabilitySchema = object({ otelType: literals(["function", "extension", "datastore"] as const) }, "heniochos/tools/observability@1");

/**
 * `ledger.run.created` (R2 §3.5 header, seq 1): the spec version the run was created under
 * (REQ-RUN-104) and the header links (T23, SD-058): a child's parent, a fork's source run and
 * exclusive source position (REQ-RUN-201: the fork holds the source's events before `before`), and
 * the run a rollover continues. Each linked run is in the same store scope.
 */
export const RunCreatedBodySchema = object(
  {
    specVersion: Type.String({ pattern: "^heniochos/ledger@[1-9][0-9]*$", maxLength: 32 }),
    conversation: id("conversation"),
    principal: Type.Union([id("principal"), Type.Literal("unknown")]),
    participantClass: literals(["native", "hosted"] as const),
    correlate: Type.Optional(eventCorrelation()),
    parent: Type.Optional(object({ run: id("run") })),
    forkOf: Type.Optional(object({ run: id("run"), before: eventSeq() })),
    continues: Type.Optional(object({ run: id("run") })),
  },
  "heniochos/ledger/run-created@1",
);
/** `ledger.run.started` (R2 §3.5 header, last): the run was admitted, under the writer fence it starts with. */
export const RunStartedBodySchema = object({ fence: Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }) }, "heniochos/ledger/run-started@1");
/** `model.call.requested`: the request by reference (its `request` content slot) and the mapping's fields. */
export const ModelCallRequestedBodySchema = object(
  {
    call: ordinal(),
    purpose: Type.Union(UsagePurposeSchema.anyOf),
    model: Type.Object(ModelRefSchema.properties, { additionalProperties: false }),
    params: Type.Object(ModelCallParamsSchema.properties, { additionalProperties: false }),
    endpoint: Type.Object(ModelEndpointSchema.properties, { additionalProperties: false }),
    request: contentRef(),
  },
  "heniochos/model/call-requested@1",
);
/** `model.call.completed`: the response by reference (its `response` content slot), the stop reason and the first-chunk timing. */
export const ModelCallCompletedBodySchema = object(
  {
    call: ordinal(),
    stop: Type.Union(StopReasonSchema.anyOf),
    timing: Type.Object(ModelCallTimingSchema.properties, { additionalProperties: false }),
    response: contentRef(),
  },
  "heniochos/model/call-completed@1",
);

export const bodySources = {
  ModelCallParams: ModelCallParamsSchema,
  ModelEndpoint: ModelEndpointSchema,
  ModelCallTiming: ModelCallTimingSchema,
  ToolObservability: ToolObservabilitySchema,
  RunCreatedBody: RunCreatedBodySchema,
  RunStartedBody: RunStartedBodySchema,
  ModelCallRequestedBody: ModelCallRequestedBodySchema,
  ModelCallCompletedBody: ModelCallCompletedBodySchema,
} as const;
