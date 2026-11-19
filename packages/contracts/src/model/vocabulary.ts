/**
 * The closed model-plane vocabularies (SD-039; ADR-063; K4 §3.4, U1 §3.5), each spelled once and
 * read by the schema sources. Their members equal the registered `model.stop@1` and
 * `model.error@1` domains (Appendix D.2); `_`-prefixed extensions are never members.
 */

/** `heniochos/stop@1` (K4:403–465): the normalized stop reasons. `unknown` is never success. */
export const STOP_REASONS = [
  "end_turn",
  "tool_use",
  "max_tokens",
  "stop_sequence",
  "refusal",
  "content_filter",
  "paused",
  "context_window_exceeded",
  "compaction",
  "error",
  "unknown",
] as const;

/** `heniochos/model-error@1` (K4:445–449): the 14 error classes, each driving a different action. */
export const MODEL_ERROR_CLASSES = [
  "auth",
  "permission",
  "not_found",
  "invalid_request",
  "context_overflow",
  "quota_exhausted",
  "rate_limited",
  "overloaded",
  "provider_error",
  "timeout",
  "transport",
  "aborted",
  "content_policy",
  "unknown",
] as const;

/** The classes whose default `retryable` is true (K4:445; X1's rule: under a finite current bound only). */
export const DEFAULT_RETRYABLE_CLASSES = [
  "rate_limited",
  "overloaded",
  "provider_error",
  "timeout",
  "transport",
] as const satisfies readonly (typeof MODEL_ERROR_CLASSES)[number][];

/**
 * `heniochos/usage-purpose@1` (X1 §6; T3 §3.2 and §3.3 rule 5, which adds `tool`): the closed purpose
 * domain every model call's usage carries. REQ-OBS-304 governs REQ-POS-1113 here (SR-11): `review` and
 * `curation` are not purposes; `main` is the main turn.
 */
export const USAGE_PURPOSES = [
  "main",
  "plan",
  "validation",
  "subcall",
  "compaction",
  "retry",
  "judge",
  "tool",
] as const;

/** K4's endpoint classes (K4:363): a provider's own API, a gateway in front of providers, or a local runtime. */
export const ENDPOINT_CLASSES = ["provider", "gateway", "local"] as const;

/** K4's dialects (K4:364). C0 builds the Anthropic Messages dialect only; `gemini` is C1 and unmeasured. */
export const MODEL_DIALECTS = [
  "anthropic-messages",
  "openai-responses",
  "openai-chat",
  "gemini",
] as const;
