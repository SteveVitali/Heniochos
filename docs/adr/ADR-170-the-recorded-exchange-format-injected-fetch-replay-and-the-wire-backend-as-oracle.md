# ADR-170: The recorded-exchange format, injected-fetch replay, and the wire backend as oracle

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T44
- **Requirement ids:** REQ-KRN-314, REQ-PLAT-412, REQ-KRN-310 (shared decision SD-088; consumers T45, T98, T101, T104, T105, T106)
- **Spec:** §6.1 (REQ-KRN-314, K4:1012; REQ-KRN-310, K4:1006); §4.4 (REQ-PLAT-412, L7:806); K4 §3.8, §7, F11; package graph row `model` ("wire backend behind the model/wire subpath (fetch only)"); the K4 spike's own layer `spikes/K4-adapter-probe/run.mjs`:253–372 and its sheet `docs/design/K4_artifacts/spike-adapter-probe.md`; S4:358, :374, :469, :472; A4:477; ADR-147 (the provenance rule), D-T35-2

## Context

SD-088 is this ticket's: the recorded-exchange fixture format and injected-fetch replay. REQ-KRN-314 makes an own Anthropic Messages wire recorder the test instrument that records conformance fixtures and cross-checks every backend's mapping tables. REQ-PLAT-412 separates transport replay from real runtime-by-dialect evidence. The coordinator's rule for this ticket: no live call, no real credential and no recorded real traffic; fixtures are synthetic and labelled so. The data-provenance rule admits a wire value only when a recorded source states it. The K4 spike's own thin layer ran 391 calls against the provider, and its code records the URL path, the headers and slot, the event framing, the event and delta names, the block types, the request fields it sent, and the error event.

## Decision

- **The format** `heniochos/model/exchange@1`: the dialect; the provenance, `synthetic` (with its basis) or `recorded` (with its recording instant and model); the request's method, path, declared headers and body digest, never its body or a credential header; the response's status, the kept headers (`content-type`, `retry-after`), its body chunks exactly as received, and how it ended (`complete`, `cut`, `stall`). `checkExchange` refuses another format, a missing provenance, a status outside 200–599, a credential header or credential-shaped text. `eventChunks` frames synthetic server-sent events.
- **Replay** (`replayExchanges`) is an in-process `fetch`: one exchange per request, the chunks served one by one, the recorded end applied (a cut fails the body, a stall holds it until the request aborts). It keeps what it received, credential headers by name only, and lists method, path and body-digest mismatches. Nothing reaches a network.
- **The recorder** (`recordExchanges`) wraps a transport and records each exchange as it passes, through a tee, stamped by an injected clock: no credential header (S4:358), no request body, only the kept response headers, credential-shaped text replaced. It is a test instrument; at C0 the tests record over a replay only, and real recordings are the live legs'.
- **The wire backend** (`@heniochos/model/wire`, `createWireBackend`) renders and parses only what `ANTHROPIC_WIRE` holds, each value citing its source by file:line: path `/v1/messages`, headers `anthropic-version: 2023-06-01` and `content-type`, slot `x-api-key` (run.mjs:270; S4:374, :469); events `message_start`, `content_block_start`, `content_block_delta`, `message_delta`, `error` and deltas `text_delta`, `thinking_delta`, `signature_delta`, `input_json_delta` (run.mjs:291–301); blocks `text`, `thinking`, `tool_use`, `tool_result` (run.mjs:323–324, :342, :365); the error envelope (S4:472); `is_error` (A4:477); the request fields `model`, `max_tokens`, `stream`, `system` with the `ephemeral` marker, `messages`, `thinking` off or adaptive with summarized display and `output_config.effort`, `tools` with `input_schema`, `tool_choice` auto (run.mjs:341–344). Requests are canonical JSON (JCS), so the digest of the bytes is the canonical digest. **What no source states is refused before anything is sent** (`checkAnthropicRequest`: stop sequences, output formats, other tool choices, budget or non-summarized reasoning, text-form or deferred tools, other cache directives, media, content-reference tool results, redacted or unreferenced reasoning blocks; D-T44-2). **A stream event or delta no table lists is kept as `raw` only.** The backend declares no knob (ADR-169). Its identity is `@heniochos/model#wire-anthropic-messages` at the package version, with the digest of its identity and tables as its implementation digest.
- **Reasoning, C0 slice** (REQ-KRN-310). A thinking block's signature is the continuation: captured through the content port, referenced from `ReasoningBlock.continuation`, read back for a replayed block and sent byte-identical. A replayed block without its reference, or a `redacted` one, is refused. No round-1 leg enables reasoning output; the row closes at fixture-verified (D-T44-7).
- **The oracle's cross-check** (`tableGaps(exchanges, table, events)`) lists every raw stop, provider error type, status deciding an untyped error, usage field and stream event in a set of exchanges that the dialect table or the wire events do not map. A live leg runs it over its recordings, and each gap becomes a table entry citing its recording (D-T35-2, D-T44-2).
- **Provider kit cases** (`packages/model/test/cases.ts`). `PROVIDER_CASES` are all mode `transport-replay` over synthetic exchanges: one accounted terminal, unknown stop, usage and cost kept unknown, partial usage on a cut, one attempt, complete tool calls only. `recordedEvidence(exchanges)` is the separate `real-provider` case: it runs only over `recorded` exchanges and yields no check over none, so it is not-run, never a pass, in a build context.

## Consequences

- Every fixture in this ticket is synthetic and built from the cited names; no stream event outside them appears in one, so the tests do not exercise the provider's unrecorded events (block stop, message stop, keep-alive).
- The wire backend refuses much of what a real agent loop sends beyond C0's first legs. The live legs record, cross-check and widen the tables with citations.
- A recording made over a replay is labelled `recorded` by the recorder, which cannot see its transport. Binding a recording to its live run is the leg's evidence (SR-03), not the format's.

## Alternatives considered

- **Keeping request bodies in exchanges.** They hold captured content; the digest suffices for replay matching.
- **Filling the provider's other events and fields from general knowledge.** The provenance rule forbids it.
- **A separate `model-wire` package (K4 §3.8 table).** The package graph puts the wire backend behind `model`'s `wire` subpath.

## Revisit trigger

- A live recording (T101, T105) exists: run `tableGaps` over it and amend the tables with citations.
- The OpenAI Responses or Chat Completions recorder (C1) needs format members this one lacks.
- A provider's framing differs from blank-line blocks (for example CRLF).
