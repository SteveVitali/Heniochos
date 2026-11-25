/**
 * The engine protocol's records (SD-141; T77; spec §9.6 REQ-DX-200, -204, -208, -250, REQ-POS-316; U4
 * §3.3–§3.5): the JSON-RPC 2.0 request and response the bindings exchange, the closed set of stream
 * frames, and a mutation's four result classes; and each C0 method's params and result schemas, which
 * `contracts/engine`'s registry declares once and every generated artifact serialises. Params are by
 * name only, and a mutating method's carry its client-chosen `operationId`. Off the export map (ADR-023).
 */
import { type TSchema, Type } from "typebox";
import { APPROVAL_SCOPES } from "../authority/vocabulary.js";
import {
  ENGINE_ERROR_CODES,
  ENGINE_PROTOCOL,
  FRAME_TYPES,
  MUTATION_CLASSES,
  RESYNC_REASONS,
} from "../engine/vocabulary.js";
import { EventEnvelopeSchema } from "./envelope.js";
import { principalInput } from "./harness.js";
import {
  contentRef,
  digest,
  head,
  id,
  literals,
  object,
  recordRef,
  runRef,
  safeUInt,
} from "./identity.js";
import { OperationReceiptSchema, operationRef } from "./run.js";

const text = (maxLength = 256) => Type.String({ minLength: 1, maxLength });
/** T2's `Refusal`, nested without its id; the generated types print it by name (ADR-056). */
const refusal = () =>
  object({
    kind: Type.Literal("refused"),
    code: Type.String({ pattern: "^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$" }),
    reason: Type.String(),
    path: Type.Optional(Type.Array(Type.Union([Type.String(), Type.Integer({ minimum: 0 })]))),
  });
const rpcId = () => Type.Union([Type.String({ minLength: 1, maxLength: 128 }), Type.Integer()]);
const revision = () => Type.String({ pattern: "^1\\.(0|[1-9][0-9]*)$" });
const cursor = () => object({ run: runRef(), seq: safeUInt() });
const subscription = () => id("subscription");
const frame = <T extends (typeof FRAME_TYPES)[number], P extends Record<string, TSchema>>(
  type: T,
  members: P,
) => object({ type: Type.Literal(type), subscription: subscription(), ...members });

/** A JSON-RPC 2.0 request: `jsonrpc` tolerated when absent, params by name only, never a batch. */
export const EngineRequestSchema = object(
  {
    jsonrpc: Type.Optional(Type.Literal("2.0")),
    id: rpcId(),
    method: text(128),
    params: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
  },
  "heniochos/engine/request@1",
);
/** A protocol error: its JSON-RPC code and `data.code`; for a mutating method, the result class it is and the not-accepted flag. */
const errorObject = () =>
  object({
    code: Type.Integer(),
    message: text(),
    data: object({
      code: literals(ENGINE_ERROR_CODES),
      class: Type.Optional(Type.Literal(MUTATION_CLASSES[1])),
      accepted: Type.Optional(Type.Literal(false)),
      refusal: Type.Optional(refusal()),
    }),
  });
export const EngineResponseSchema = Type.Union(
  [
    object({ jsonrpc: Type.Literal("2.0"), id: rpcId(), result: Type.Unknown() }),
    object({
      jsonrpc: Type.Literal("2.0"),
      id: Type.Union([rpcId(), Type.Null()]),
      error: errorObject(),
    }),
  ],
  { $id: "heniochos/engine/response@1" },
);
/** The closed frame set (REQ-DX-208): an `event` frame is committed, a `delta` names the cursor it follows. */
export const EngineFrameSchema = Type.Union(
  [
    frame(FRAME_TYPES[0], { cursor: cursor(), event: EventEnvelopeSchema }),
    frame(FRAME_TYPES[1], { after: cursor(), delta: Type.Unknown() }),
    frame(FRAME_TYPES[2], { cursor: cursor() }),
    frame(FRAME_TYPES[3], {
      reason: literals(RESYNC_REASONS),
      resumeFrom: Type.Optional(cursor()),
    }),
    frame(FRAME_TYPES[4], {}),
    frame(FRAME_TYPES[5], { resumeFrom: cursor() }),
    frame(FRAME_TYPES[6], {}),
    frame(FRAME_TYPES[7], { reason: text() }),
  ],
  { $id: "heniochos/engine/frame@1" },
);
/**
 * A boundary-crossing mutation's one result class (REQ-POS-316): success with its receipt, refused
 * before any mutation (not accepted), unavailable (not accepted), or outcome-unknown, which no client
 * or engine retries automatically.
 */
export const EngineMutationResultSchema = Type.Union(
  [
    object({ class: Type.Literal(MUTATION_CLASSES[0]), receipt: OperationReceiptSchema }),
    object({
      class: Type.Literal(MUTATION_CLASSES[1]),
      accepted: Type.Literal(false),
      operation: Type.Optional(operationRef()),
      refusal: refusal(),
    }),
    object({
      class: Type.Literal(MUTATION_CLASSES[2]),
      accepted: Type.Literal(false),
      refusal: refusal(),
    }),
    object({
      class: Type.Literal(MUTATION_CLASSES[3]),
      operation: operationRef(),
      refusal: refusal(),
    }),
  ],
  { $id: "heniochos/engine/mutation-result@1" },
);

const op = () => ({ operationId: id("operation") });
const run = () => ({ run: runRef() });
const limit = () => Type.Optional(Type.Integer({ minimum: 1, maximum: 1024 }));
const subscribed = () => object({ subscription: subscription() });
const mutation = () => EngineMutationResultSchema;
const CONTENT_STATES = ["available", "erased", "redacted", "expired", "missing", "denied"] as const;
/** A `denied` read names the recorded decision that denied it (REQ-DX-213). */
const contentRead = () => ({
  ref: contentRef(),
  state: literals(CONTENT_STATES),
  decision: Type.Optional(recordRef()),
});

/** Each C0 method's params and result, by wire name; `presented` is the result an explicit, recipient-authorized request may carry. */
export const ENGINE_METHOD_SCHEMAS = {
  "session/hello": {
    params: object({
      protocol: Type.Optional(object({ min: revision(), max: revision() })),
      features: Type.Optional(Type.Array(text(), { maxItems: 32 })),
    }),
    result: object({
      protocol: object({ id: Type.Literal(ENGINE_PROTOCOL), revision: revision() }),
      features: Type.Array(text()),
    }),
  },
  "server/discover": {
    params: object({}),
    result: object({
      protocol: object({
        id: Type.Literal(ENGINE_PROTOCOL),
        current: revision(),
        supported: Type.Array(revision()),
      }),
      features: Type.Array(text()),
      methods: Type.Array(text(128)),
    }),
  },
  "runs/start": {
    params: object({
      ...op(),
      definition: Type.Union([
        object({ digest: digest() }),
        object({ tag: text() }),
        object({ inline: Type.Record(Type.String(), Type.Unknown()) }),
      ]),
      task: Type.Optional(principalInput()),
    }),
    result: mutation(),
  },
  "runs/send": {
    params: object({
      ...op(),
      ...run(),
      input: principalInput(),
      whenBusy: Type.Optional(literals(["steer", "follow_up"] as const)),
    }),
    result: mutation(),
  },
  "runs/cancel": { params: object({ ...op(), ...run(), reason: text(1024) }), result: mutation() },
  "runs/close": { params: object({ ...op(), ...run() }), result: mutation() },
  "runs/get": { params: object(run()), result: object({ ...run(), head: head() }) },
  "runs/list": {
    params: object({ after: Type.Optional(safeUInt()), limit: limit() }),
    result: object({ runs: Type.Array(runRef()) }),
  },
  "runs/events": {
    params: object({ ...run(), after: Type.Optional(safeUInt()), limit: limit() }),
    result: object({ events: Type.Array(EventEnvelopeSchema) }),
  },
  "runs/subscribe": {
    params: object({
      runs: Type.Array(runRef(), { minItems: 1, maxItems: 64 }),
      from: Type.Optional(Type.Array(cursor(), { maxItems: 64 })),
    }),
    result: subscribed(),
  },
  "runs/watch": { params: object({}), result: subscribed() },
  "runs/resume": {
    params: object({ ...op(), ...run(), expectedHead: head() }),
    result: mutation(),
  },
  "runs/unpark": {
    params: object({ ...op(), ...run(), expectedHead: head(), reason: text(1024) }),
    result: mutation(),
  },
  "runs/receipts": {
    params: object({ limit: limit() }),
    result: object({ receipts: Type.Array(OperationReceiptSchema), horizon: safeUInt() }),
  },
  "approvals/list": {
    params: object({ run: Type.Optional(runRef()) }),
    result: object({ approvals: Type.Array(Type.Record(Type.String(), Type.Unknown())) }),
  },
  "approvals/watch": { params: object({}), result: subscribed() },
  "approvals/answer": {
    params: object({
      ...op(),
      approval: id("approval"),
      binding: digest(),
      answer: literals(["approve", "deny"] as const),
      scope: Type.Optional(literals(APPROVAL_SCOPES)),
    }),
    result: mutation(),
  },
  "content/read": {
    params: object({ ref: contentRef(), present: Type.Optional(Type.Literal(true)) }),
    result: object(contentRead()),
    presented: object({ ...contentRead(), data: Type.String({ contentEncoding: "base64" }) }),
  },
  "content/export": {
    params: object({
      ...op(),
      selection: Type.Array(contentRef(), { minItems: 1, maxItems: 256 }),
      destination: text(1024),
      plaintext: Type.Optional(Type.Boolean()),
    }),
    result: mutation(),
  },
} as const;

export const engineSources = {
  EngineRequest: EngineRequestSchema,
  EngineResponse: EngineResponseSchema,
  EngineFrame: EngineFrameSchema,
  EngineMutationResult: EngineMutationResultSchema,
};
