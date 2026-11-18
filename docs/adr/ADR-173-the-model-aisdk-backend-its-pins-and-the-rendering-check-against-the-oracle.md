# ADR-173: The model-aisdk backend: its adopted pins, raw-field mapping, and the rendering check against the oracle

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T45
- **Requirement ids:** REQ-KRN-313, REQ-KRN-303, REQ-KRN-312 (consumed), REQ-DX-120, REQ-PLAT-201
- **Spec:** §6.1 (REQ-KRN-313, K4:1011; REQ-KRN-303, K4:999); §2.4 invariant 4; K4 §3.8, §7.1, F6, F7, F9, F12; `package-graph.csv` row `model-aisdk`; ADR-090 (licence classification); ADR-167, ADR-169, ADR-170

## Context

`package-graph.csv` lists four third-party packages for `model-aisdk`: `@ai-sdk/anthropic`, `@ai-sdk/openai`, `@ai-sdk/openai-compatible` and `@openrouter/ai-sdk-provider`, with no versions. C0 is the Anthropic Messages dialect only (§6.1 tiers); the OpenAI dialects, gateways and local endpoints are C1. The coordinator's rule: adopt only what the C0 slice needs, take a version the spec or design notes record, else the newest past the floor, pin it exactly under one provider-spec major, read published facts with `npm view` only. K4's spike measured `@ai-sdk/anthropic@4.0.81` with `@ai-sdk/provider@4.0.28` and `@ai-sdk/provider-utils@5.0.61` (K4 pins; `docs/design/K4_artifacts/spike-adapter-probe.md`:22; SRC-K4-025, SRC-K4-026).

The provider layer, read at the installed pin, renders the request itself, adds `eager_input_streaming` to every tool unless `toolStreaming` is off (K4 F9; `@ai-sdk/anthropic@4.0.81` `dist/index.js`:1534, :3936), merges consecutive same-role turns, sets `user-agent`, `anthropic-version` and `content-type`, reads `ANTHROPIC_BASE_URL` for a default instance when its module loads, and leaves retries to the `ai` core (K4 F7).

## Decision

1. **Adoption.** `@ai-sdk/anthropic` 4.0.81 and `@ai-sdk/provider` 4.0.28, exact, as K4's spike measured them; npm records both as published 2026-10-15 (`lock-times.json`), past the 7-day floor, Apache-2.0 in their manifests, with no install script. `@ai-sdk/provider` is direct because the backend imports its `LanguageModelV4` types and `APICallError`. The lock adds `@ai-sdk/provider-utils` 5.0.61, `zod` 4.6.7 (the provider's peer, resolved by pnpm under the floor), `undici`, `eventsource-parser`, `json-schema` and `@workflow/serde`, each past the floor. `AISDK_ADOPTION` states the pins and the major (`v4`) and enters the backend's implementation digest.
2. **The other three packages are not added.** `@ai-sdk/openai`, `@ai-sdk/openai-compatible` and `@openrouter/ai-sdk-provider` serve the OpenAI Responses, OpenAI-compatible and OpenRouter dialects, which are C1 (§6.1; K4 §3.8). Adding them now would put unexercised third-party code in the runtime closure, each with its own floor read and licence review, for no C0 call. The C1 model ticket adds each with its dialect tables.
3. **`doStream` only, raw fields only.** The backend calls `LanguageModelV4.doStream()` and reads `specificationVersion`; it maps `finishReason.raw` (never `unified`), `usage.raw` (never the normalized counts), the message-start usage and model from the provider metadata (`anthropic.message_start`), raw chunks for `raw` capture and stream-error bodies, and the transport's own status and `retry-after`. Block ends come from the client's message-level stop (ADR-167), not from the layer's `text-end` or `tool-call` parts.
4. **Nothing the oracle would not send.** `check` is the wire backend's (`checkAnthropicRequest`), so both backends accept the same requests. The tool-input streaming flag is switched off. Before the gate sees the request, the backend compares the provider layer's body with the wire tables' rendering of the same request (consecutive same-role turns merged, as the layer groups them) in canonical form, and refuses any difference before dispatch (`request_rendering_diverged`); an equal body is sent in canonical form, so the request digest is the oracle's. The destination is checked the same way.
5. **One attempt.** The layer makes one transport call per `doStream`; a second would be refused at the client's gate (`attempt_exceeded`) and show in the stream. A second provider-spec major is refused before anything is sent (`provider_spec_unsupported`).
6. **No import-time effect.** `@ai-sdk/anthropic` is loaded at the first attempt (`import()`), because its module reads an environment setting and its schema library adds two globals when they load; importing `@heniochos/model-aisdk` does nothing (REQ-DX-120's probe). The backend passes the base URL and a slot placeholder explicitly, so the layer reads no ambient setting for them; the gate strips the placeholder and sets the handle's secret.
7. **Headers and knobs.** The declared headers are the layer's `anthropic-version`, `content-type` and `user-agent` (the layer's own name and version; not a foreign client identity), with the `x-api-key` slot. The backend declares no `providerOptions` knob (ADR-169).
8. **Licences.** T16's classifier holds five runtime artifacts of the closure for a scoped human review: `@ai-sdk/anthropic` and `@ai-sdk/provider` (each ships the short Apache-2.0 notice, not the licence text), `@ai-sdk/provider-utils` (no licence file), `@workflow/serde` (an unrecognised `LICENSE.md`) and `json-schema` 0.4.0 (a modified text, declared `AFL-2.1 OR BSD-3-Clause`). None is denied. A runtime artifact held for review fails `arch-1110.licence-admission`, by T16's design, until the operator commits a `licence-review@1` for it; no build context makes one (ADR-090). They join D-T16-7's list as a new row.

## Consequences

- Both C0 backends send identical bytes for every request the C0 slice accepts, which the kit checks.
- An upgrade of the adopted packages changes the implementation digest and re-runs the kit (ADR-172); a layer that starts rendering differently is refused, not sent.
- Until the five licence reviews are committed, LV-11's `arch-1110` and T16's real-tree licence test are red.

## Alternatives considered

- **The newest version past the floor** (4.0.105 at the read): the design notes record the measured one, and the coordinator's rule takes a recorded version first.
- **All four graph packages now:** see decision 2.
- **Trust the layer's rendering:** it injected a flag by default (F9) and merges turns; an undeclared change to the provider-visible bytes would break REQ-KRN-312.
- **A static import of the provider package:** fails REQ-DX-120's import probe.

## Revisit trigger

The AI SDK ships `LanguageModelV5`, or changes `finishReason.raw`, `usage.raw` or provider-metadata semantics (OBS-K4-006; K4 §7.1 refresh conditions); the layer starts retrying or rendering differently; a C1 ticket adds a dialect; the operator's licence review of any held artifact is anything but allow.
