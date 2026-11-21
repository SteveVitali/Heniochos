/**
 * The engine method registry (SD-141; spec §9.6's C0 method inventory; REQ-DX-200, -244, -250, REQ-ARCH-221;
 * U4 §3.4): each method declared once, with its principal action, whether it mutates, its params and
 * result schemas, its presentation rule, its errors, its HTTP route and its tier. It is the only
 * declaration of the protocol's methods: the router, the client, the bundle, the OpenAPI document,
 * the reference documentation and the transcript skeleton are all derived from it.
 *
 * A method other than the two discovery methods that declares no principal action does not compile
 * (`defineMethod`'s type), and the generated-artifact check refuses one too. Only an exact registered
 * name admits: a namespace, a wildcard or a pattern registers nothing (Appendix D.2).
 */
import type { PRINCIPAL_ACTIONS } from "../authority/vocabulary.js";
import type { JsonSchema } from "../json.js";
import { ENGINE_METHOD_SCHEMAS } from "../sources/engine.js";
import type { EXEMPT_METHODS, EngineErrorCode } from "./vocabulary.js";

/** A principal action, spelled exactly (`principal-action@X1`). */
export type EngineAction = (typeof PRINCIPAL_ACTIONS)[number];
type Wire = keyof typeof ENGINE_METHOD_SCHEMAS;
type Exempt = (typeof EXEMPT_METHODS)[number];
/** The HTTP route a later wire binding serves a method on (C1), or none beyond `POST /v1/rpc`. */
export type MethodRoute =
  { readonly method: "GET" | "POST"; readonly path: `/v1/${string}` } | "rpc-only";
/** Metadata by default; content only on an explicit, recipient-authorized request naming the flag param (REQ-ARCH-230). */
export type PresentationRule = "metadata" | { readonly explicit: string };

/** One registered method (U4 §3.4's `MethodSpec`). */
export interface MethodSpec {
  /** The wire name, `<resource>/<verb>`. */
  readonly name: string;
  /** The in-process client name, `<resource>.<verb>`. */
  readonly client: string;
  readonly summary: string;
  /** The principal action the router asks `authority` for; `none` only for the two discovery methods. */
  readonly action: EngineAction | "none";
  /** A mutating method's params carry its `operationId`, and its result is one of the four result classes. */
  readonly mutating: boolean;
  /** A subscription method's notifications are `stream/frame` frames of the closed set. */
  readonly stream: boolean;
  readonly params: JsonSchema;
  readonly result: JsonSchema;
  readonly presented?: JsonSchema;
  readonly presentation: PresentationRule;
  readonly errors: readonly EngineErrorCode[];
  readonly http: MethodRoute;
  readonly since: `1.${number}`;
  readonly stability: "stable" | "experimental";
  /** The method's tier in process; every wire binding is C1. */
  readonly tier: "C0" | "C1" | "C2";
}
type MethodInput<N extends Wire> = Omit<
  MethodSpec,
  "name" | "client" | "action" | "params" | "result" | "presented" | "errors" | "since"
> & {
  readonly action: N extends Exempt ? "none" : EngineAction;
  readonly errors?: readonly EngineErrorCode[];
};

/** The errors every method may answer; a method adds its own. */
export const COMMON_ERRORS: readonly EngineErrorCode[] = Object.freeze([
  "engine/invalid_request",
  "engine/method_not_found",
  "engine/invalid_params",
  "engine/not_authenticated",
  "engine/forbidden",
  "engine/overloaded",
  "engine/feature_unavailable",
]);

/** Declares one method; its schemas are the registry's TypeBox source, serialised as JSON Schema 2020-12. */
export function defineMethod<N extends Wire>(name: N, input: MethodInput<N>): MethodSpec {
  const schemas: { params: unknown; result: unknown; presented?: unknown } =
    ENGINE_METHOD_SCHEMAS[name];
  return Object.freeze({
    name,
    client: name.replace("/", "."),
    summary: input.summary,
    action: input.action,
    mutating: input.mutating,
    stream: input.stream,
    params: schemas.params as JsonSchema,
    result: schemas.result as JsonSchema,
    ...(schemas.presented ? { presented: schemas.presented as JsonSchema } : {}),
    presentation: input.presentation,
    errors: Object.freeze([...COMMON_ERRORS, ...(input.errors ?? [])]),
    http: input.http,
    since: "1.0",
    stability: input.stability,
    tier: input.tier,
  });
}

const read = {
  mutating: false,
  stream: false,
  presentation: "metadata",
  stability: "stable",
} as const;
const write = { ...read, mutating: true } as const;
const watch = { ...read, stream: true } as const;
const C0 = "C0" as const;
const RUN_ERRORS: readonly EngineErrorCode[] = ["engine/not_found"];

/** The finite, enumerable C0 method set (REQ-ARCH-221), in registry order. */
export const ENGINE_METHODS: readonly MethodSpec[] = Object.freeze([
  defineMethod("session/hello", {
    ...read,
    summary: "Negotiate the protocol revision and feature tags.",
    action: "none",
    errors: ["engine/protocol_unsupported"],
    http: "rpc-only",
    tier: C0,
  }),
  defineMethod("server/discover", {
    ...read,
    summary: "The protocol, its revisions, the served feature tags and the method names.",
    action: "none",
    http: { method: "GET", path: "/v1/server" },
    tier: C0,
  }),
  defineMethod("runs/start", {
    ...write,
    summary: "Start a run; the operationId is its idempotency key.",
    action: "run.start",
    errors: ["engine/not_found", "engine/conflict"],
    http: { method: "POST", path: "/v1/runs" },
    tier: C0,
  }),
  defineMethod("runs/send", {
    ...write,
    summary: "Send a principal input to a run, as a steer or a follow-up.",
    action: "run.control",
    errors: RUN_ERRORS,
    http: { method: "POST", path: "/v1/runs/{run}/inputs" },
    tier: C0,
  }),
  defineMethod("runs/cancel", {
    ...write,
    summary: "Initiate a run's stopping and terminality.",
    action: "run.control",
    errors: RUN_ERRORS,
    http: { method: "POST", path: "/v1/runs/{run}/cancel" },
    tier: C0,
  }),
  defineMethod("runs/close", {
    ...write,
    summary: "Close a keep-open run.",
    action: "run.control",
    errors: RUN_ERRORS,
    http: { method: "POST", path: "/v1/runs/{run}/close" },
    tier: C0,
  }),
  defineMethod("runs/get", {
    ...read,
    summary: "A run and its committed head.",
    action: "run.observe",
    errors: RUN_ERRORS,
    http: { method: "GET", path: "/v1/runs/{run}" },
    tier: C0,
  }),
  defineMethod("runs/list", {
    ...read,
    summary: "The runs visible to the principal.",
    action: "run.observe",
    http: { method: "GET", path: "/v1/runs" },
    tier: C0,
  }),
  defineMethod("runs/events", {
    ...read,
    summary: "A run's committed events after a position.",
    action: "run.observe",
    errors: RUN_ERRORS,
    http: { method: "GET", path: "/v1/runs/{run}/events" },
    tier: C0,
  }),
  defineMethod("runs/subscribe", {
    ...watch,
    summary: "Subscribe to runs' committed events, then live frames.",
    action: "run.observe",
    errors: RUN_ERRORS,
    http: { method: "GET", path: "/v1/streams" },
    tier: C0,
  }),
  defineMethod("runs/watch", {
    ...watch,
    summary: "Watch every run visible to the principal, filtered per run.",
    action: "run.observe",
    http: "rpc-only",
    tier: C0,
  }),
  defineMethod("runs/resume", {
    ...write,
    summary: "Resume a suspended run at its expected head.",
    action: "run.control",
    errors: ["engine/not_found", "engine/conflict"],
    http: "rpc-only",
    tier: C0,
  }),
  defineMethod("runs/unpark", {
    ...write,
    summary: "Unpark a parked run at its expected head, with a reason.",
    action: "run.control",
    errors: ["engine/not_found", "engine/conflict"],
    http: "rpc-only",
    tier: C0,
  }),
  defineMethod("runs/receipts", {
    ...read,
    summary: "The principal's operation receipts within the receipt horizon.",
    action: "run.observe",
    http: "rpc-only",
    tier: C0,
  }),
  defineMethod("approvals/list", {
    ...read,
    summary: "The pending approvals, each with its eligible flag.",
    action: "approval.answer",
    http: { method: "GET", path: "/v1/approvals" },
    tier: C0,
  }),
  defineMethod("approvals/watch", {
    ...watch,
    summary: "Approvals pushed to each subscribed client, with its eligible flag.",
    action: "approval.answer",
    http: "rpc-only",
    tier: C0,
  }),
  defineMethod("approvals/answer", {
    ...write,
    summary: "Answer an approval with the binding digest it was shown under.",
    action: "approval.answer",
    errors: ["engine/not_found", "engine/conflict"],
    http: { method: "POST", path: "/v1/approvals/{approval}/answer" },
    tier: C0,
  }),
  defineMethod("content/read", {
    ...read,
    summary: "Read captured content: its state by default, its bytes on an explicit request.",
    action: "content.read",
    presentation: { explicit: "present" },
    errors: ["engine/not_found", "engine/payload_too_large"],
    http: { method: "GET", path: "/v1/runs/{run}/content/{digest}" },
    tier: C0,
  }),
  defineMethod("content/export", {
    ...write,
    summary: "Export a selection, always a recorded decision; plaintext only when explicit.",
    action: "content.export",
    presentation: { explicit: "plaintext" },
    errors: ["engine/not_found"],
    http: { method: "POST", path: "/v1/exports" },
    tier: C0,
  }),
]);

const BY_NAME: ReadonlyMap<string, MethodSpec> = new Map(ENGINE_METHODS.map((m) => [m.name, m]));
/** The exact registered method of that wire name, or undefined: no prefix, namespace or pattern matches. */
export const methodSpec = (name: unknown): MethodSpec | undefined =>
  typeof name === "string" ? BY_NAME.get(name) : undefined;
