/**
 * The engine protocol's closed vocabularies (SD-141; spec §9.6 REQ-DX-200, -208, -244, -250, REQ-POS-316;
 * Appendix D.2 `engine.rpc-error@1` and the approval feature; U4 §3.3–§3.5). Data only, with no TypeBox
 * import: the method registry, the error table, the frame types and the four result classes are each
 * spelled once here or in `registry.ts`, and every generated artifact is derived from them.
 */

/** The one engine protocol (REQ-DX-200) and its current revision. */
export const ENGINE_PROTOCOL = "heniochos/engine@1";
export const ENGINE_REVISION = "1.0";

/**
 * `engine.rpc-error@1` (Appendix D.2; U4 §3.5): each protocol error's stable `data.code`, its JSON-RPC
 * code, what it means and whether a client may retry. Run-level refusals are typed values, never errors.
 */
export const ENGINE_ERRORS = Object.freeze([
  { code: "engine/parse", rpc: -32700, meaning: "the message is not JSON", retry: "no" },
  {
    code: "engine/invalid_request",
    rpc: -32600,
    meaning: "the message is not a JSON-RPC 2.0 request object",
    retry: "no",
  },
  {
    code: "engine/method_not_found",
    rpc: -32601,
    meaning: "the method is not an exact registered method",
    retry: "no",
  },
  {
    code: "engine/invalid_params",
    rpc: -32602,
    meaning: "the params are not the method's, by name",
    retry: "no",
  },
  {
    code: "engine/protocol_unsupported",
    rpc: -32010,
    meaning: "no overlap of protocol revisions",
    retry: "after downgrade",
  },
  {
    code: "engine/not_authenticated",
    rpc: -32011,
    meaning: "no or invalid credential",
    retry: "after re-authentication",
  },
  {
    code: "engine/forbidden",
    rpc: -32012,
    meaning: "the principal action was denied",
    retry: "no",
  },
  {
    code: "engine/not_found",
    rpc: -32013,
    meaning: "the reference is unknown to this principal (no existence oracle)",
    retry: "no",
  },
  {
    code: "engine/conflict",
    rpc: -32014,
    meaning: "a compare-and-set was lost",
    retry: "after re-read",
  },
  {
    code: "engine/overloaded",
    rpc: -32015,
    meaning: "an admission or queue limit, or a handler fault",
    retry: "yes",
  },
  {
    code: "engine/payload_too_large",
    rpc: -32016,
    meaning: "the message is above a declared limit",
    retry: "with a content upload",
  },
  {
    code: "engine/feature_unavailable",
    rpc: -32017,
    meaning: "the method or field needs a feature this engine does not serve",
    retry: "no",
  },
] as const);
export type EngineErrorCode = (typeof ENGINE_ERRORS)[number]["code"];
const codesOf = <T extends readonly { readonly code: string }[]>(table: T) =>
  Object.freeze(table.map((e) => e.code)) as unknown as {
    readonly [K in keyof T]: T[K] extends { readonly code: infer C } ? C : never;
  };
/** The error codes alone, in table order. */
export const ENGINE_ERROR_CODES = codesOf(ENGINE_ERRORS);

/** The protocol's feature tags: exact registered features only (Appendix D.2's approval feature). */
export const ENGINE_FEATURES = Object.freeze(["approvals/continuation@4"] as const);

/** The closed set of stream frame types (REQ-DX-208) and the four resync reasons (U4 §5). */
export const FRAME_TYPES = Object.freeze([
  "event",
  "delta",
  "replay_complete",
  "resync",
  "slow",
  "evicted",
  "heartbeat",
  "end",
] as const);
export const RESYNC_REASONS = Object.freeze([
  "store_changed",
  "history_unavailable",
  "replay_budget_exceeded",
  "projection_rebuilt",
] as const);

/** The four result classes of a boundary-crossing mutation (REQ-POS-316). */
export const MUTATION_CLASSES = Object.freeze([
  "success",
  "refused-before-mutation",
  "unavailable",
  "outcome-unknown",
] as const);

/** The two discovery methods that declare no principal action (REQ-DX-244). */
export const EXEMPT_METHODS = Object.freeze(["session/hello", "server/discover"] as const);
