# ADR-147: The Anthropic dialect tables over backend-neutral raw facts

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T35
- **Requirement ids:** REQ-KRN-301, REQ-KRN-302, REQ-KRN-304, REQ-KRN-305 (its C0 clauses; Amendment 1 A-18), REQ-KRN-320 (shared decision SD-081; consumers T44, T45)
- **Spec:** §6.1 (the `model` part; C0 dialect Anthropic Messages); K4 §3.4–§3.5 and §3.9 (K4:403–507, :560–566), F3, F4, F8 (K4:72–150) and the spike sheet they cite (`docs/design/K4_artifacts/spike-adapter-probe.md` §6); K2:280 (an official-document quote with its fetch stamp); `leg-amendments-r1.csv`:17

## Context

K4 F3 found that both candidate libraries' stop normalization is lossy and that only the raw value is reliable. F4 found that every library path fills unknown usage with zero, and F8 that a status alone misclassifies errors. So `model` maps from what the provider sent, and every backend (T44's wire recorder, T45's AI SDK backend) must hand it the same raw input. The operator's provenance rule for this ticket binds the data: a table holds only values a recorded source states, never a value from memory or a fetched page.

## Decision

- **The raw-facts input.** `RawCallFacts` is what one call's provider sent: the raw stop value, the raw usage object, the reported response model and routed upstream, what the stream produced, the failure (`http` with status, provider type, `retry-after`, gateway metadata and the redacted body reference, or `transport`, `timeout` or `aborted`) and any reported cost. A backend fills it from raw passthrough, never from its own normalized values.
- **`DialectTable`.** Each dialect has stop, gated-stop, error-type, status and usage-field tables, and `DIALECT_TABLES` lists the dialects C0 maps. `dialectTable` refuses any other with `dialect_unsupported`.
- **The Anthropic Messages entries, each with its source in a comment:**
  - Stops: `end_turn`, `tool_use`, `max_tokens`, `refusal`, `sensitive` → `content_filter`, `pause_turn` → `paused` and `model_context_window_exceeded` → `context_window_exceeded` (K4:433–440; K4:74, :79; spike sheet :118, :122, :134).
  - `compaction` → `compaction` is gated: it maps only when the caller enabled provider compaction, and is `unknown` otherwise (K4:441, :975).
  - Error types: `not_found_error` → `not_found` and `authentication_error` → `auth` (K4:142, :452). Statuses: 429 → `rate_limited` (K4:464) and 529 → `overloaded` (`leg-amendments-r1.csv`:17).
  - Usage fields: `input_tokens`, which excludes cache reads and writes (K4:293, :503), `cache_read_input_tokens` and `cache_creation_input_tokens` (K4:92), and `output_tokens` and `iterations` (K2:280). No field's absence means zero (K4:504).
- **Gaps routed to unknown.** No recorded source states Anthropic's raw `stop_sequence` (K4:436 names only the canonical value), so a raw `stop_sequence` maps to `unknown` until a live leg observes it. The same holds for any other error type or status, the cache-write TTL breakdown fields and the price modifiers in raw usage. D-T35-2 owes the live observation.
- **`mapStopReason`** keeps the raw value beside the mapped one, always. An absent, unlisted or gated-off value is `unknown`, never `end_turn`. Lookups use own properties only, so `constructor` or `toString` is unknown too.
- **`classifyError`** reads the gateway code, then the provider type, then the status. The status decides only when the answer carries neither a type nor a code, so a typed 429 the tables do not list is `unknown`, never retried as a rate limit (K4:464). `retryable` is true only for `DEFAULT_RETRYABLE_CLASSES`, and `retryAfterMs` comes from delta-seconds, or from an HTTP date against an injected `now`. Gateway codes come from an injected `GatewayErrorTable`, because gateways are C1 (REQ-KRN-321); the fixtures use a fictitious one.
- **`usageFromRaw`** builds the one `UsageRecord` through T34's `observeCount` and `normalizeInput`.
  - The inclusive input total is `derived` when the wire count left a cache class out.
  - A reported zero in `input_tokens` or `output_tokens` is `unknown/suspect_zero` when the call produced text, reasoning or a tool call, or stopped on `max_tokens`.
  - Cache writes are attributed to the request's one TTL class, as `derived`, or to `unknown` when its directives name none or several.
  - Iterations that the top-level counts exclude leave both totals `unknown/unresolved`.
  - The reasoning subset stays `missing`, because it is the later slice (A-18).
- **`cacheMarkers`** returns exactly the request's directives. With none there are none, and the wire rendering is the backend's.

## Consequences

- T44 and T45 fill `RawCallFacts` and call these functions, so the mapping is one table, held by the kit's `ANTHROPIC_USAGE_VECTORS`.
- Until a leg observes it, a stop-sequence stop reads `unknown`, so K1 handles it as `failed/internal` (K4:458 row 5). This is conservative, and visible on LV-10 and LV-01.
- `output_tokens` cites a design note outside this contract's Load list (K2, quoting the official compaction document with its fetch stamp). The run ledger records that reading.

## Alternatives considered

- **Fill the table from general knowledge of the Anthropic API.** The operator's rule forbids it, and an unverified entry is the lossy-normalization failure of F3.
- **Classify by status first.** F8 and K4:464 show that a status-first classifier retries quota exhaustion as a rate limit.
- **A status rule for every 4xx and 5xx.** No recorded source states them for Anthropic, so they stay `unknown`.

## Revisit trigger

A live leg (LV-10 or LV-01) records a raw stop value, error type, status or usage field that the tables lack. Other triggers: T44's wire recorder captures a stop-sequence stop; a second dialect lands (C1); or provider compaction becomes a C0 setting.
