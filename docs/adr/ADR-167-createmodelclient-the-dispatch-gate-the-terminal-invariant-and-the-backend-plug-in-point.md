# ADR-167: `createModelClient`, the dispatch gate, the terminal invariant and the backend plug-in point

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T44
- **Requirement ids:** REQ-KRN-300, REQ-KRN-309, REQ-KRN-311, REQ-KRN-312 (shared decision SD-085; consumers T45, T51, T76, T92, T94)
- **Spec:** §6.1 (REQ-KRN-300, -309, -311, -312; K4:996, :1005, :1007, :1008); K4 §3.3 (`createModelClient`, `CallOptions`), §3.4 (the union), §3.12 (one call's states), §3.14 (failures), §3.15; S4 §3.8; ADR-063, ADR-142, ADR-143, ADR-147–150

## Context

SD-085 is this ticket's: `createModelClient`, the terminal-event invariant, `AdapterIdentity` and the backend plug-in point. T12 declared the seam (ADR-063) and T35 the tables, usage, pricing and builders (ADR-147–150). The sources leave several things open:
- K4 §3.12 records `model.call.requested` with the request digest before the `start` event, and K4 §3.4 puts the response model and Anthropic's `message_start` usage on `start`. A loop cannot have the digest of the bytes sent before the adapter renders them, and an HTTP error before the stream has no `start` at all, so the digest of an error call would be lost.
- REQ-KRN-312 asks for the digest of the body actually sent and a complete list of what the adapter added. For a backend that renders inside a third-party SDK (T45), only the transport sees the bytes.
- No recorded source names Anthropic's block-stop or message-stop stream events (ADR-170), so block completeness cannot be read from them.
- A `UsageRecord` needs its observation, charge and run identities, which only the loop has.

## Decision

- **Construction** (`createModelClient(config, deps)`, factory conventions). `config` holds the endpoint (id, class, base URL, product), the backend, and the run's bound price table and capability records. `deps` holds the transport `fetch`, `identify` and the optional `content` port, plus the ambient clock. A missing seam, a backend with no implementation digest, a dialect C0 does not map, an invalid knob registration, a base URL that is not a URL or an inconsistent price table throws `RefusedError`. **The transport is always injected**: the client never reaches an ambient `fetch` (K4 makes it optional; REQ-KRN-200).
- **The backend plug-in point** (`ModelBackend`). A backend states its `identity` (`AdapterIdentity`: kind, version and the required implementation digest), its dialect, the request headers it sends besides the credential slot, the slot, and its knobs (ADR-169). `check` refuses what it cannot carry before anything is rendered. `open` renders one attempt, calls the gate it is handed once, and yields `BackendPart`s, which are raw facts only: message, block, deltas, the message-level stop, a failure, a pre-dispatch refusal, raw payloads. `declare` lists content it adds beyond the request; `warn` reports a setting not applied.
- **The dispatch gate.** The backend's `fetch` is the client's gate. On the first call it checks the destination's origin (the endpoint or a brokered route), strips any credential-slot value the backend set, refuses any header the backend did not declare, takes `sha256:` of the exact body bytes and **holds** them. A second call is refused (`attempt_exceeded`; REQ-KRN-303's single attempt). The client then captures the body through `content.request` when the policy is `digest+artifact` (the `request-manifest@1` writer of ADR-143; one segment at C0), and yields `start` with the digest, the reference and the declared additions. **Nothing is sent until the consumer pulls again**, so a loop commits `model.call.requested` from `start` before dispatch. Only then does the gate resolve the credential into its slot (ADR-168) and call the transport. A consumer that stops after `start` sends nothing.
- **Normalization.** Text, reasoning and tool-input deltas stream as they arrive. **Every open block closes at the message-level stop**, in index order: `text_end`, `reasoning_end` (its continuation captured through `content.capture` and referenced, REQ-KRN-310), or `tool_call` with the exact argument string and `parseToolArguments`' object or typed `malformed` value. A cut or aborted stream therefore never emits a partial tool call, and a length-truncated call is emitted with its exact string beside a `max_tokens` stop (REQ-KRN-311). A block the dialect does not map warns `block_unmapped`.
- **Exactly one terminal**, chosen in order: a backend protocol violation (`part_after_stop`, `delta_without_block`, `backend_threw`, `late_declaration`) is `error/unknown`; an abort before the stop is `aborted` (`by: timeout` when the reason is a `TimeoutError`); a gate refusal is `error` (`auth` for an unavailable credential, `unknown` otherwise); a provider failure is `classifyError`'s class, with its error text redacted of the direct secret and captured; no stop is `error/transport` (`stream_cut`); otherwise `finish` with the mapped stop, the raw stop, the stop detail and **the response model** (added to `finish`; `start` precedes the response). A transport failure after the stop changes nothing and warns `failure_after_stop`. A pre-dispatch refusal (an undeclared knob, the backend's `check`, `content_missing`, `credentials_missing`) is `error/invalid_request` after a warning naming its code.
- **Accounting on every terminal.** `identify(request)` gives the observation, charge, run and enforcement records; usage is `usageFromRaw` over the merged raw usage (message, then stop), with the raw usage captured when a store is present; cost is `priceCall` against the bound table (an empty one without a table, so `unpriced`, never zero). **An interrupted stream keeps every count it was sent, and its running output count becomes `unknown/aborted`**, listed in `coverage.missing`; a `usage_incomplete` warning precedes the terminal. A budget charges the reservation estimate for any field that is not known (REQ-KRN-309; T43's guard does exactly that).
- **The invariant as a function.** `checkEventStream(events)` refuses an event outside the 13 kinds, zero or more than one terminal, a terminal not last, and a terminal without usage and cost. `MODEL_EVENT_TYPES` and `TERMINAL_EVENT_TYPES` name the sets.
- **`capabilities`** answers only from the bound records (`capabilities_unknown` otherwise), and **`estimate`** is T35's against the bound table.
- **`CallContent`** (`contracts/model`) is the port the client stores and reads content through: `request(segments)`, `capture(input)` and `content(ref)`. The `ledger` part's run content writer and reader implement it.

## Consequences

- `contracts` 0.25.0: `finish.responseModel`, `CallContent`, and the credential types of ADR-168; every peer range, `CONTRACTS_MAJOR` and the reference-part fixture move. `model` 0.3.0.
- The loop (T51) commits `model.call.requested` from `start`, supplies `identify` naming that committed record, and composes `content` from the ledger's writer and reader (D-T44-8). `start.responseModel` and `start.usage` stay unset by this client.
- Blocks close late, at the stop, so `text_end` and tool calls arrive at the end of the message. A live leg's recording can add the provider's block-stop event to the wire tables (D-T44-2), after which a block can close earlier.
- One request body is one content segment at C0, so successive requests do not share chunks yet.

## Alternatives considered

- **`start` after the response opens (K4 §3.12 as drawn).** The digest of an HTTP-error call would be lost, and the loop could not commit the request before dispatch.
- **A separate pure `render` on the seam.** It changes T12's three-method `ModelClient`, and an SDK backend cannot render apart from its own fetch.
- **Closing a block at the next block's start.** No recorded source states that Anthropic blocks never interleave.
- **Optional `fetch` falling back to the global one.** An ambient transport is how a test reaches a provider.

## Revisit trigger

- A live recording names the block-stop and message-stop events (D-T44-2), or a backend needs per-segment request chunks.
- T51 or T94 cannot supply `identify` before a terminal, or needs `start` to carry the response model.
- A second dialect's backend needs a part kind the union of `BackendPart` lacks.
