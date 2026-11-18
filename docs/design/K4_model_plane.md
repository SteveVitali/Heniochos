# K4 — Model plane: adapter choice, harness profiles, caching and accounting

**Stream:** K · **Kind:** design
**Researched:** 2026-10-22
**Author:** K4 worker (wave 3, `synthesize-spec mode=run`, fresh context)
**Ledger rows covered:** K4
**Allocated REQ range:** REQ-KRN-300 … REQ-KRN-399
**Pins:**
- Code read at A2 pins (clones made with `docs/planning/tools/clone-pins.sh`):
  - `vercel/ai@bc1a2e9879ce966d8cabee7eb491de8145e54636` (A2 PIN-021; clone `~/heniochos-audits/vercel__ai`). Package versions at the pin: `ai` 7.0.147, `@ai-sdk/provider` 4.0.31, `@ai-sdk/provider-utils` 5.0.64, `@ai-sdk/anthropic` 4.0.84, `@ai-sdk/openai` 4.0.98, `@ai-sdk/openai-compatible` 3.0.74, `@ai-sdk/gateway` 4.0.120 (each `package.json` at the pin).
  - `earendil-works/pi@22dc6c26f3c530e11b8cc40443ecdce2b3c84116` (A2 PIN-005; clone `~/heniochos-audits/earendil-works__pi`), `packages/ai` (`@earendil-works/pi-ai` 1.3.0 plus 59 commits). Of the pi-ai files cited, `api/anthropic-messages.ts` and `utils/provider-retry.ts` are unchanged since tag `v1.3.0` (`git diff --name-only v1.3.0 HEAD -- packages/ai/src`); `types.ts`, `models.ts`, `api/openai-completions.ts` and `providers/model-schema.ts` changed, and the constructs cited from them were re-found at `v1.3.0` with `git show v1.3.0:<path>` (`calculateCost` at L1206, `Usage` at L451, `StopReason` at L474, `parseChunkUsage` at L1521 with the `|| 0` reasoning fill at L1556, the cost-rate schema at L28–L33), so they are shipped in 1.3.0.
  - `open-telemetry/semantic-conventions-genai@547934afa90a34298441caf80c43b27255c3a292` (A2 PIN-071, `spec-pin`; clone `~/heniochos-audits/open-telemetry__semantic-conventions-genai`), `model/gen-ai/registry.yaml` only.
- Packages exercised by the spike (npm `dist.shasum`, all published at least 7 days before the run): `ai@7.0.142` 7f917d8ff4df503425648fbf852bdef899aa4e91, `@ai-sdk/provider@4.0.28` a4c1ccdc953aa8f18045afc1d0a7fdf2c5ec6876, `@ai-sdk/provider-utils@5.0.61` cc90c5dd8ee60bab946570d1a096d6aaf1fd3c6d, `@ai-sdk/anthropic@4.0.81` c5d0de5d1bee16e1ca9e3741689dfbb269ac7025, `@ai-sdk/openai@4.0.95` 6cc9b8fb68475a99d05428b46263675fc4bb63ea, `@ai-sdk/openai-compatible@3.0.70` f3174f29e0346be4d592d4c36e5e727c0f6f50b7, `@openrouter/ai-sdk-provider@3.1.0` 67afdd5c797e5365633f78085348cf1dac2b501f, `@earendil-works/pi-ai@1.3.0` fe720249f828642bcb66b5b6a0e49c1e5f2f8954. Full environment in the sheet.
- Web sources fetched by this unit (stamps in each finding and in `docs/planning/work/K4/fetch/fetch-log.txt`; those cited have new `SRC-K4-nnn` rows): Anthropic pricing, prompt caching and extended-thinking pages; OpenAI pricing; OpenRouter models, endpoints, usage-accounting, provider-routing, reasoning-tokens and prompt-caching pages; LiteLLM gateway and spend-tracking pages and the PyPI `litellm` record; Portkey AI-gateway page and the npm `@portkey-ai/gateway` record; agentgateway docs index, LLM "About" and "Model costs" pages; Ollama OpenAI- and Anthropic-compatibility pages; llama.cpp server README (default branch, not pinned); vLLM online-serving page; LM Studio OpenAI-compatibility page; models.dev `api.json`.
- Measurement: `docs/design/K4_artifacts/spike-adapter-probe.md` (spike tree `spikes/K4-adapter-probe/`).
- Accepted notes read at the anchors cited (no whole-note reads): A3, K1, K7, P3, P4, P5, P6, P7, P8, P9, P11, P12, R1, E1, L1. Registers: `docs/planning/registers/findings.csv` rows FND-K7-017 … FND-K7-021.
- Program files: `docs/1_meta_plan.md` §4, §5, §8; `docs/research/CONVENTIONS.md`; `docs/planning/DECISIONS.md` Q-1 … Q-15, Q-17, Q-20, Q-24, Q-26, Q-46, Q-47; `docs/OUTLINE_TRACE.md` rows OL-005, OL-034, OL-055, OL-111 … OL-118, OL-126; `docs/0_landscape_and_scope.md` §2 layer table row L1 and §6 build/adapt table.

**Confidence overall:** medium-high for the adapter decision and the record shapes, which rest on code read at the pins and on 391 measured calls (3 providers, 3 or 4 adapter paths, 8 cells); medium for gateways and local runtimes, which rest on official documentation only (no gateway or local runtime was run); low for the value of harness profiles and assumption debt, which no incumbent has tried and no experiment has tested.

---

## 0. Scope, method and how to read this

- **Unit.** K4 designs the two parts of A3's Model plane (`docs/design/A3_ontology_seed.md` §3.1; `A3_artifacts/parts.csv` rows `model` and `profiles`): (1) the **model part**, meaning the `ModelClient` seam, the adapter backends behind it, the normalized model events, the usage and cost records and price records, the closed stop-reason and error-class vocabularies, retry exposure and caching mechanics; (2) the **profiles part**, meaning harness profiles, their schema, their resolution and their assumption-debt records (with I3, which owns the debt lifecycle). It also answers where optional gateways fit and which local runtimes the model plane supports (OL-126).
- **Not K4's.** Budget accounting internals, the meter and the reservation policy (T3; K4 supplies the estimate and the price record), the execution envelope and retry semantics (K1), context assembly and compaction (K2; K4 supplies the model capability record and profile rules that K2 reads), tool argument validation (K3), the event envelope and storage (R2), OTel export (T1), credential mediation (S4), egress policy (S4), hosted participants' own model calls (H1), experiment design for retiring profile rules (E2, I3).
- **Method.** Design synthesis over accepted notes, read at anchors, plus new code reads at three A2 pins (the AI SDK provider layer, pi-ai, the OTel GenAI registry) and one paid spike that compared the candidates on three providers. The spike is the main new evidence: 391 calls (290 in the four analysed runs), with spend of about 0.027 USD of the 10 USD allocation (sheet §9). No subagent was used. Read and fetch stamps are in `docs/planning/work/K4/progress.md` and the fetch log.
- **Vocabulary.** A3's glossary (`docs/design/A3_ontology_seed.md` §7): *run ⊃ turn ⊃ step*; a *model call* is one request to a model endpoint inside a step, and a step may hold several calls through retries. *Harness profile* is A3's term; bare *profile* means it. New terms: **dialect** (the wire protocol an endpoint speaks: Anthropic Messages, OpenAI Responses, OpenAI-compatible Chat Completions, Gemini), **endpoint** (a base URL plus dialect plus operator, for example the Anthropic API, an OpenRouter route or a local Ollama server), **adapter backend** (code that turns the normalized request into a dialect request and the dialect stream into normalized events), **price record** and **capability record** (§3.6, §3.7).
- **Reading order.** §1 answers the five brief questions. §2 holds the evidence findings F1–F19. §3 is the model part with the CONVENTIONS §3 design body. §4 is the profiles part. §5 covers gateways, §6 local and self-hosted runtimes. §7 is the ADR-ready adapter decision. §8 lists the ledger events. §9 records the theses and §10 the tiers. Closing sections follow CONVENTIONS §6.
- **Confidentiality.** No proprietary prior-project material was used or available. Generic lessons (inert knobs, typed refusal over silent degradation, prompt inflation) are supported here by public sources or the measurements.

## 1. Summary

1. **Adapter decision (brief Q1; §7, F2–F13, F19).** Heniochos **owns a thin normalized contract** (the `ModelClient` stream, the closed event, stop-reason and error-class vocabularies, the usage and cost records, price and capability records, profiles) and **adopts the AI SDK provider layer** (`@ai-sdk/provider` `LanguageModelV4` plus selected first-party provider packages, exact-pinned) as the default adapter backend behind it. Heniochos calls `doStream()` directly, never the `ai` core, and maps from the raw fields the provider layer passes through (`finishReason.raw`, `usage.raw`, `providerMetadata`). A small **own wire recorder** for three dialects (Anthropic Messages, OpenAI Responses, OpenAI-compatible Chat Completions) is the conformance oracle and fixture recorder, not a product backend. **pi-ai is not adopted** as a backend: it injects request content and beta features by default, has no unpriced state, zero-fills usage on failure, ships OAuth flows that present another vendor's client identity, and its dependency fan-out breached the 7-day floor at install. Its compatibility matrix and catalogue remain reference material.
   - *What the spike showed.* On the happy path all candidates were at parity on three providers: text, tool calls, reasoning blocks with continuation data, replay of a reasoning-plus-tool turn, cache reads and length stops all worked. The differences are in the margins, and they decide the question: what each candidate does with unknown usage, aborts, errors, cost, retries and injected request content (F3–F12).
2. **Normalized events and records (brief Q2; §3.4, §3.5, §8, F3–F6, F11, F17, F18).** One `ModelEvent` union with 13 kinds (`start`, `text_delta`, `text_end`, `reasoning_delta`, `reasoning_end`, `tool_input_delta`, `tool_call`, `provider_tool`, `warning`, `raw`, and the terminals `finish`, `error`, `aborted`), with exactly one terminal per call. Every call ends with a `UsageRecord` in which **each field is a value or `unknown`** and carries provenance (`reported`, `derived`, `estimated`, `unavailable`) and channel (`provider`, `gateway`, `participant`, `estimator`). Then comes a `CostRecord` that prefers reported cost, keeps the estimate beside it, and is `unpriced` rather than zero when no price record applies. Stop reasons map from the provider's raw value into a closed, versioned set of 11 values, and errors into a closed set of 14 classes, with the raw value always kept. Ledger events use R1 family 4 (`model.call.requested`, `.completed`, `.failed`) and family 16 (`model.call.delta`) with no new kind. The payload additions are what T3, R2, T1 and E1 consume.
3. **Harness profiles (brief Q3; §4, F10, F16).** A profile is a **versioned data document** that compiles to a K7 overlay with a model selector. It may also bind identified `model/request` chain components (cache-breakpoint marking, profile renderers). That answers K7 open question 4: *both*, and the profile digest enters the plan digest either way. Each rule has a closed kind (prompt layout, tool surface, reasoning, caching, context window and compaction thresholds, output limits, sampling, provider quirk) and **must carry an assumption-debt record**: the assumed behaviour, its evidence, when it was recorded, re-check triggers and a removal test. A rule without one is refused at compile time. Precedence, per run and per child run: an explicit profile reference, then the exact model, then the family, then the provider, then the empty default.
4. **Gateways (brief Q4; §5, F14).** Gateways (OpenRouter, LiteLLM, agentgateway, Portkey's gateway) are **endpoints, not adapters**. Heniochos reaches them through the same dialect adapters. It records the gateway, the routed upstream provider and the routing knobs on every call, prefers the gateway's reported cost (provenance `reported`, channel `gateway`), and requires gateway-side retries and fallbacks to be disabled or recorded. No Heniochos part requires a gateway. Gateway budgets and keys never replace Heniochos's reservation guard or ledger. Measured: OpenRouter returns cost on every response. The AI SDK OpenRouter provider and the own layer surface it, the generic OpenAI-compatible path drops it from its normalized record, and pi-ai replaces it with a catalogue estimate that was 1.1 % high when the router chose a differently priced upstream (F5).
5. **Local and self-hosted runtimes (brief Q5, OL-126; §6, F15).** Ollama, llama.cpp's server, vLLM and LM Studio all expose OpenAI-compatible Chat Completions and Responses routes, and Ollama, llama.cpp and vLLM also expose Anthropic Messages routes (docs). The model plane supports them through the **same dialect adapters** as a `local` endpoint class. Each local endpoint gets a capability probe before use, an explicit `free` or operator-declared price (never a missing price read as zero), cache fields mapped from runtime-specific places (llama.cpp `timings.cache_n`), and an offline mode that never fetches catalogues. In-process bindings (for example the AI SDK community llama.cpp provider, which is macOS-only) are C2. No local runtime was run here (OBS-K4-001).
6. **Retry and vocabularies for K1 (K1 open question 5; F7, F8).** The AI SDK provider layer does not retry: retries live in `ai` core (`maxRetries` 2 by default), which Heniochos does not use. pi-ai defaults to no retries. In the spike every adapter made exactly one HTTP attempt per call, including 75 rate-limited calls. K1's single retry policy therefore owns all retries. The model part exposes each candidate's retryable classification mapped to the closed `ModelErrorClass` set, and the price record says `unpriced` explicitly.
7. **Outputs.** 19 findings (F1–F19). REQ-KRN-300 … REQ-KRN-333 (34 ids). Nine observation obligations. 33 proposed sources. Spend: five paid runs (three provider legs, one added reasoning cell, one OpenRouter rerun), about 0.027 USD (sheet §9). No frontier or mid-tier model was needed or run. No operator ruling is required; one ADR candidate goes to X3 (§7).

## 2. Evidence findings

Read window for findings that cite accepted notes or the three pinned repositories (Q-30): 2026-10-22T19:18:12Z–2026-10-22T19:26:19Z (WIP heartbeats), extended to 2026-10-22T19:59:30Z for the later anchor re-reads (the openai-compatible metadata extractor, pi `v1.3.0` checks, the OTel GenAI registry). Measurements carry the stamp of their leg. Web fetches carry their own single-point stamps. Code-level claims about projects that this unit did not read are cited through the accepted note that read them.

### F1 — The three candidate shapes differ in where normalization stops: the AI SDK spec keeps raw fields beside normalized ones, pi-ai normalizes into a message with computed cost, and an own layer keeps everything

**Claim:** The AI SDK provider specification (`LanguageModelV4`) streams typed parts and pairs every normalized field with a raw one (a unified finish reason plus the raw provider reason; normalized usage plus the raw usage object; provider-specific metadata on every part). pi-ai streams events that update one partial `AssistantMessage` whose `Usage` always holds numbers and a computed cost. An own thin layer can keep whatever the provider sends but must re-implement every dialect.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- AI SDK: `vercel/ai@bc1a2e9879ce:packages/provider/src/language-model/v4/language-model-v4.ts#L8-L22` (`specificationVersion: 'v4'`, `provider`, `modelId`) and `vercel/ai@bc1a2e9879ce:packages/provider/src/language-model/v4/language-model-v4.ts#L46-L60` (`doGenerate`, `doStream`); `vercel/ai@bc1a2e9879ce:packages/provider/src/language-model/v4/language-model-v4-stream-part.ts#L15-L54` (text and reasoning start/delta/end parts, each with optional provider metadata), `vercel/ai@bc1a2e9879ce:packages/provider/src/language-model/v4/language-model-v4-stream-part.ts#L55-L89` (tool-input parts, tool-call, tool-result, approval request, custom content, file, reasoning file, source) and `vercel/ai@bc1a2e9879ce:packages/provider/src/language-model/v4/language-model-v4-stream-part.ts#L91-L119` (`stream-start` with warnings, `response-metadata`, `finish` with usage, finish reason and provider metadata, `raw`, `error`); `vercel/ai@bc1a2e9879ce:packages/provider/src/language-model/v4/language-model-v4-finish-reason.ts#L8-L33` (`unified` plus `raw: string | undefined`); `vercel/ai@bc1a2e9879ce:packages/provider/src/language-model/v4/language-model-v4-usage.ts#L6-L30` (`inputTokens {total, noCache, cacheRead, cacheWrite}`, each `number | undefined`) and `vercel/ai@bc1a2e9879ce:packages/provider/src/language-model/v4/language-model-v4-usage.ts#L32-L59` (`outputTokens {total, text, reasoning}` and `raw?: JSONObject`).
- pi-ai: `earendil-works/pi@22dc6c26f3c5:packages/ai/src/types.ts#L806-L823` (`start`, `text_*`, `thinking_*`, `toolcall_*`, `done`, `error`, each carrying the partial message); `earendil-works/pi@22dc6c26f3c5:packages/ai/src/types.ts#L451-L474` (`Usage` with numeric `input`, `output`, `cacheRead`, `cacheWrite`, optional `reasoning`, and a numeric `cost` object; `StopReason = "pending" | "stop" | "length" | "toolUse" | "error" | "aborted" | "deferred"`); `earendil-works/pi@22dc6c26f3c5:packages/ai/src/types.ts#L570-L600` (`rawStopReason?`, `responseModel?`, `diagnostics?`).
- Own layer: the spike's `raw` arm parses three dialects with one SSE reader and about 120 lines of mapping (`spikes/K4-adapter-probe/run.mjs`, how to reproduce only; results in the sheet §6).
**Retrieved:** 2026-10-22T19:21:17Z–2026-10-22T19:26:19Z
**Counter-evidence:** The AI SDK's `raw` fields are optional per provider (`finishReason.raw` is absent for completed OpenAI Responses calls, F3), so "raw is kept" holds only where the provider package fills it.
**Implication for the spec:** Heniochos's normalized record must keep the raw values next to its own (§3.4). A backend that discards raw values cannot be mapped losslessly later.
**Outline delta:** EXTENDS landscape §2 layer L1 ("provider abstraction, streaming, tool-call normalization, routing, cost metering") with the raw-beside-normalized requirement.

### F2 — On the happy path all candidates reached parity on three providers: streaming text, tool calls, reasoning blocks with continuation data, replay of a reasoning-plus-tool turn, cache reads and length stops

**Claim:** On `claude-haiku-5-5`, `gpt-5-nano` and `deepseek/deepseek-v4-flash` (open weights, through OpenRouter), the AI SDK provider layer, pi-ai and the own layer each completed every text, tool, reasoning, cache and length cell. Every tool call parsed: all 18 step-1 `tool` and `reason` cells per provider on Anthropic and OpenAI, and all 24 on OpenRouter (four arms). Every replayed turn was accepted. Every candidate reported cache reads on the second call of every cache pair except one OpenAI own-layer pair.
**Status:** VERIFIED (measured; N = 3 per cell, single provider model per leg)
**Evidence class:** measured-spike
**Evidence:** `docs/design/K4_artifacts/spike-adapter-probe.md` §6 tables (rows "calls ok", "tool call parsed", "replay accepted", "cache: step-2 cacheRead > 0"). Anthropic legs L1 and L1b 2026-10-22T19:36:24Z–19:39:02Z; OpenAI leg L2 2026-10-22T19:39:03Z–19:42:45Z; OpenRouter leg L3b 2026-10-22T19:45:29Z–19:50:03Z.
**Retrieved:** 2026-10-22T19:36:24Z–2026-10-22T19:50:03Z (measurement window)
**Counter-evidence:** Only the cheapest tier per provider was run. Larger models add behaviour these did not show: preserved thinking tied to model and conversation on newer Anthropic models, and longer reasoning items. One OpenAI cache pair missed (2 of 3 own-layer pairs hit), which is provider-side variance, not an adapter defect, because the same request shape hit in the other arms (OBS-K4-009).
**Implication for the spec:** Fidelity on the happy path does not discriminate between the candidates. The decision rests on the margins (F3–F12) and on breadth and maintenance (F12, F13).
**Outline delta:** CONFIRMS landscape §6 "Model access (L1): Adapt".

### F3 — Both libraries' stop-reason normalization is lossy, in different directions; only the raw value is reliable, so Heniochos must map from it into its own closed set

**Claim:** The AI SDK maps Anthropic `refusal` to `content-filter`, `pause_turn` (a server-tool pause that must be resumed) to `stop`, `model_context_window_exceeded` to `length`, and every unknown value to `other`. pi-ai maps `refusal` and `sensitive` to `error` and `pause_turn` to `stop`, and throws on an unknown value. For OpenAI Responses the AI SDK reports no raw reason on a completed call, and pi-ai composes one (`incomplete.max_output_tokens`).
**Status:** VERIFIED (code; the OpenAI raw-reason behaviour also measured)
**Evidence class:** inspected-code; measured-spike
**Evidence:**
- `vercel/ai@bc1a2e9879ce:packages/anthropic/src/map-anthropic-stop-reason.ts#L6-L29`; `vercel/ai@bc1a2e9879ce:packages/openai/src/responses/map-openai-responses-finish-reason.ts#L3-L22` (only `max_output_tokens` and `content_filter` are mapped; everything else becomes `tool-calls` or `other`).
- `earendil-works/pi@22dc6c26f3c5:packages/ai/src/api/anthropic-messages.ts#L1664-L1690` (`refusal` → `error` with the explanation as `errorMessage`; `pause_turn` → `stop`, commented "Stop is good enough -> resubmit"; `sensitive` → `error`; default throws `Unhandled stop reason`). Unchanged since `v1.3.0`.
- Spike sheet §6, OpenAI table, row "text: stop (normalized ← raw)": AI SDK `stop ← absent`, pi `stop ← completed`, own layer `completed`; row "length": AI SDK `length ← max_output_tokens`, pi `length ← incomplete.max_output_tokens`, own layer `incomplete (max_output_tokens)`.
**Retrieved:** code 2026-10-22T19:21:17Z–19:26:19Z; measurement 2026-10-22T19:39:03Z–19:42:45Z
**Counter-evidence:** Neither mapping is wrong for an application that only needs "done or not". K1 needs more: a refusal is `refused/model_refusal` (K1 §6.3 row 4), and an unknown reason must never be read as end of turn (row 5). The AI SDK's `other` and pi's `stop` for `pause_turn` would both end a turn that the provider expected to be resumed.
**Implication for the spec:** The model part owns a closed, versioned `StopReason` vocabulary (§3.4) mapped per dialect from the raw value, keeps the raw value on the record, and maps any unknown raw value to `unknown`, which K1 handles as `failed/internal` (REQ-KRN-301). The mapping tables are fixtures in the conformance kit (REQ-KRN-315).
**Outline delta:** EXTENDS OL-118 (typed refusal over silent degradation) to stop reasons; answers K1 open question 5 (closed vocabularies).

### F4 — Usage fields conflate "zero" with "unknown" in every library path, and one provider reported zero usage for a truncated call; the record must carry per-field provenance

**Claim:** The AI SDK's OpenAI Responses mapping fills missing cache and reasoning counts with 0. Its Anthropic mapping fills missing cache counts with 0. pi-ai's `Usage` has no unknown state, so failed and aborted calls on OpenAI and OpenRouter return all-zero usage and zero cost. The OpenAI-compatible path reports `cacheWrite` as absent where the others report 0. OpenAI itself returned `input_tokens: 0, output_tokens: 0` on `response.incomplete` for a 16-token truncated call, and every candidate passed the zeros through as fact.
**Status:** VERIFIED (code and measurement); whether OpenAI bills those incomplete calls is UNVERIFIED (OBS-K4-004)
**Evidence class:** inspected-code; measured-spike
**Evidence:**
- `vercel/ai@bc1a2e9879ce:packages/openai/src/responses/convert-openai-responses-usage.ts#L24-L52` (`cached_tokens ?? 0`, `reasoning_tokens ?? 0`, `text: outputTokens - reasoningTokens`); `vercel/ai@bc1a2e9879ce:packages/anthropic/src/convert-anthropic-usage.ts#L54-L58` (`cache_creation_input_tokens ?? 0`, `cache_read_input_tokens ?? 0`, reasoning left `undefined` when absent).
- `earendil-works/pi@22dc6c26f3c5:packages/ai/src/types.ts#L451-L472` (numeric fields; `reasoning` "left undefined by providers that don't" report it); `earendil-works/pi@22dc6c26f3c5:packages/ai/src/api/openai-completions.ts#L1527-L1566` (`prompt_tokens || 0`, cache reads defaulting to 0, `reasoning: … || 0`, contrary to the type's own comment; cost from `calculateCost`).
- Spike sheet §6: OpenAI row "length: output tokens reported" = 0 in all three arms, with raw usage `{"input_tokens":0,…,"output_tokens":0}` on `response.incomplete`; row "abort: usage after abort" = `zero-filled` for pi on OpenAI and OpenRouter; OpenRouter row "cache: step-1 … cacheWrite" = `absent` for the OpenAI-compatible path and `0` elsewhere.
**Retrieved:** code 2026-10-22T19:21:17Z–19:26:19Z; measurement 2026-10-22T19:39:03Z–19:50:03Z
**Counter-evidence:** Anthropic sent both cache fields on every measured call, so the AI SDK's `?? 0` lost nothing there in the spike. pi-ai's own comment records that proxies can omit usage fields in `message_delta` (`earendil-works/pi@22dc6c26f3c5:packages/ai/src/api/anthropic-messages.ts#L862-L863`), which is when a default would mislead. The zero-usage `response.incomplete` may be a provider reporting bug rather than a contract, and it may be fixed. Either way a consumer cannot tell.
**Implication for the spec:** Every usage field is `number | 'unknown'` with a provenance per field (REQ-KRN-304). A reported zero that contradicts the call's own content (non-empty reasoning item, a `length` stop) is flagged `suspect` and the guard keeps the reservation estimate rather than releasing it (REQ-KRN-309). Absence is never zero (A3 REQ-ARCH-107; R1 REQ-RUN-110).
**Outline delta:** EXTENDS OL-118 and P8 REQ-POS-1003 (usage provenance) with per-field provenance and the suspect flag.

### F5 — Cost is absent from the AI SDK's normalized usage, computed from a catalogue with no unpriced state in pi-ai, and reported by OpenRouter on every response but dropped or replaced by two of four adapter paths

**Claim:** The AI SDK usage type has no cost. pi-ai computes cost from required numeric catalogue rates, with request-wide tiers and a 2× rate for one-hour cache writes, so a model without rates prices at zero. OpenRouter returns `usage.cost` on every response whether or not it is asked for. The AI SDK OpenRouter provider surfaces it, the generic OpenAI-compatible path keeps it only in raw usage, and pi-ai ignores it and reports its own estimate. When the route sent calls to DeepInfra (input 0.09 USD per million tokens against the catalogue's 0.091), pi's estimate was 1.1 % above the reported cost on the same call.
**Status:** VERIFIED
**Evidence class:** inspected-code; measured-spike; official-docs
**Evidence:**
- `vercel/ai@bc1a2e9879ce:packages/provider/src/language-model/v4/language-model-v4-usage.ts#L6-L30` and `vercel/ai@bc1a2e9879ce:packages/provider/src/language-model/v4/language-model-v4-usage.ts#L32-L59` (no cost field), consistent with P7 F22 ("No cost field was seen in usage").
- `earendil-works/pi@22dc6c26f3c5:packages/ai/src/models.ts#L1220-L1240` (`calculateCost`: tiers, `rates.input * 2 * longWrite`); `earendil-works/pi@22dc6c26f3c5:packages/ai/src/providers/model-schema.ts#L28-L49` (`input`, `output`, `cacheRead`, `cacheWrite` are required `Type.Number`; optional `tiers`).
- https://openrouter.ai/docs/use-cases/usage-accounting (fetched 2026-10-22T19:53:42Z): "OpenRouter automatically returns detailed usage information with every response"; "The usage: { include: true } and stream_options: { include_usage: true } parameters are deprecated and have no effect"; `cost` is "The total amount charged to your account".
- Spike sheet §6, OpenRouter table, row "provider-reported cost surfaced": AI SDK OpenRouter provider yes, OpenAI-compatible no, pi no, own layer yes; pi's request body carried no `usage` field, yet the raw usage it observed contained `cost` (sheet §6 notes). The DeepInfra-routed pi calls in run `openrouter-20261022T194246`: estimate 0.000040768 against reported 0.00004032 USD (tool step 1), 0.000208663 against 0.00020637 (cache step 1). Under the second route (GMICloud, whose rates equal the catalogue's), the 24 pi estimates matched reported cost exactly.
**Retrieved:** code 2026-10-22T19:21:17Z–19:26:19Z; docs 2026-10-22T19:53:42Z; measurement 2026-10-22T19:42:46Z–19:50:03Z
**Counter-evidence:** A catalogue estimate is the only option for providers that report no cost (Anthropic and OpenAI did not, sheet §6), and 1 % is small. But the error has a known cause (routing to a differently priced upstream), so it is systematic.
**Implication for the spec:** Heniochos owns cost (landscape §6 "Own the cost/usage accounting"): price records are data keyed by endpoint and model (§3.6), reported cost wins when present and the estimate is kept beside it, and a model without a price record is `unpriced`, never zero (REQ-KRN-306, REQ-KRN-307; K1 REQ-KRN-114).
**Outline delta:** EXTENDS OL-118 and K1 open question 5 ("the price record must say unpriced explicitly").

### F6 — An aborted stream loses its usage in most paths, so the budget must keep the reservation for interrupted calls

**Claim:** On an abort at the first text delta, the AI SDK Anthropic and OpenAI providers and the OpenAI-compatible provider throw `AbortError` with no usage. The AI SDK OpenRouter provider instead emits a `finish` part with finish reason `error` and empty usage objects. pi-ai returns `stopReason: "aborted"`, with the partial usage it had seen on Anthropic (`message_start` input tokens and a few output tokens) and all zeros on OpenAI and OpenRouter. The own layer threw `AbortError`; its parser had the `message_start` usage but this probe did not keep it.
**Status:** VERIFIED (measured, N = 3 per arm per provider)
**Evidence class:** measured-spike
**Evidence:** Spike sheet §6, rows "abort: outcome surfaced" and "abort: usage after abort" in all three tables.
**Retrieved:** 2026-10-22T19:36:24Z–2026-10-22T19:50:03Z
**Counter-evidence:** Providers still bill the tokens generated before the connection closed. Only a gateway or billing API can show the true figure (OBS-K4-005). K1's `retry_step` recovery (REQ-KRN-118) makes interrupted calls common under steering and cancellation, so the error is not rare.
**Implication for the spec:** An aborted call ends with an `aborted` terminal event that carries whatever usage was seen, each field marked `reported` or `unknown`. The guard then charges the reservation estimate for the unknown part (`estimated`) and never releases it as zero (REQ-KRN-309; K1 §5.5 rule 2). An own dialect adapter can keep `message_start` input usage for Anthropic, so the conformance kit requires every adapter to keep any usage the provider sent before the abort (REQ-KRN-315).
**Outline delta:** EXTENDS OL-118 and K1 F6 (reservation) for interrupted calls.

### F7 — The AI SDK provider layer and pi-ai both leave retries to the caller by default, so K1's single retry policy can own every retry, using the adapters' retryable classification

**Claim:** In the AI SDK, retries live in the `ai` core (`maxRetries` default 2, 2,000 ms initial delay, factor 2, honouring `retry-after` headers), not in the provider layer. `APICallError.isRetryable` is true for HTTP 408, 409, 429 and 5xx. pi-ai sets its SDK clients' `maxRetries: 0` and wraps requests in its own abortable retry, whose default is 0. In the spike every adapter path made exactly one HTTP attempt per call, including 75 calls rejected with 429 by a rate-limited upstream; the AI SDK paths marked them `isRetryable: true`.
**Status:** VERIFIED
**Evidence class:** inspected-code; measured-spike
**Evidence:**
- `vercel/ai@bc1a2e9879ce:packages/ai/src/util/prepare-retries.ts#L10-L25` and `vercel/ai@bc1a2e9879ce:packages/ai/src/util/prepare-retries.ts#L44-L53` (`defaultMaxRetries = 2`); `vercel/ai@bc1a2e9879ce:packages/ai/src/util/retry-with-exponential-backoff.ts#L65-L96` (`initialDelayInMs = 2000`, `backoffFactor = 2`, retry only when `isRetryable`; headers "reasonable (0-60 seconds)"); `vercel/ai@bc1a2e9879ce:packages/provider/src/errors/api-call-error.ts#L28-L32`.
- `earendil-works/pi@22dc6c26f3c5:packages/ai/src/api/anthropic-messages.ts#L641-L665` (`maxRetries: 0` on the SDK request; `retryProviderRequest(… { maxRetries: options?.maxRetries … })`); `earendil-works/pi@22dc6c26f3c5:packages/ai/src/utils/provider-retry.ts#L99-L128` ("Their built-in retry timers ignore the request AbortSignal, so callers must invoke the SDK with `maxRetries: 0`"; `options.maxRetries ?? 0`). Both files unchanged since `v1.3.0`.
- Spike sheet §6, row "max HTTP attempts per call (retries)" = 1 in every arm and leg; run `openrouter-20261022T194246` (75 × HTTP 429 with OpenRouter metadata `provider_error_code: engine_overloaded`, `limit_source: upstream_provider_shared_pool`).
**Retrieved:** code 2026-10-22T19:21:17Z–19:26:19Z; measurement 2026-10-22T19:42:46Z–19:45:29Z
**Counter-evidence:** Provider SDKs used directly (the Anthropic and OpenAI SDKs default to 2 retries, per the pi comment at `earendil-works/pi@22dc6c26f3c5:packages/ai/src/types.ts#L196-L201`) and gateways (F14) retry on their own. A Heniochos adapter built on either must switch that off or record it.
**Implication for the spec:** The model part never retries by default. Its adapters expose `retryable` and `retryAfterMs` on the error event for K1's `RetryPolicy`, and any backend or gateway that retries internally must be switched off, or report each attempt (REQ-KRN-303; K1 REQ-KRN-117; P3 REQ-POS-327).
**Outline delta:** CONFIRMS K1 F7 counter-evidence ("K4 obligation") and answers K1 open question 5 (internal retries exposed and switchable).

### F8 — Error surfaces differ in what they keep: the AI SDK types status and retryability but drops the provider's error type from the message, pi-ai keeps the body only inside a string, and the same condition gets different statuses across endpoints

**Claim:** For an unknown model and an invalid key, the AI SDK returned `AI_APICallError` with `status` and `isRetryable: false`, and its message carried the provider's text but not its error type (`not_found_error`, `authentication_error`). The OpenAI-compatible path reduced OpenRouter's structured 429 to "Provider returned error". pi-ai emitted an `error` event whose `errorMessage` string holds the status and the full body, with no typed status. Anthropic and OpenAI answered an unknown model with 404 and OpenRouter with 400 ("not a valid model ID"). OpenRouter answered an invalid key with 401 "Missing Authentication header".
**Status:** VERIFIED (measured)
**Evidence class:** measured-spike
**Evidence:** Spike sheet §6, rows `err404` and `err401` in all three tables, and the 429 notes for run `openrouter-20261022T194246`.
**Retrieved:** 2026-10-22T19:36:04Z–2026-10-22T19:50:03Z
**Counter-evidence:** The AI SDK error object also carries `responseBody` and `data`, which the probe did not record, so the provider error type is probably recoverable there. The claim is about the message the probe captured.
**Implication for the spec:** `ModelErrorClass` is a closed, versioned set (§3.4) computed from the HTTP status, the provider's error type and any gateway metadata, never from the status alone. The record keeps status, provider error type, gateway metadata and a redacted body reference (REQ-KRN-302).
**Outline delta:** EXTENDS K1 §6.3 rows 6–8 (retryable and non-retryable model errors) with a mapping rule.

### F9 — Adapters inject request content by default: pi-ai adds beta features, a placeholder tool, a mid-conversation effort message and three cache breakpoints, and raises the top-level effort; the AI SDK adds eager tool-input streaming

**Claim:** For the same Anthropic tool request, pi-ai's outgoing body carried three `anthropic-beta` features, an extra deferred placeholder tool `__pi_deferred_placeholder__`, a mid-conversation `system` message setting effort `low` while the top-level effort was `high`, `block_binding` on thinking and `cache_control` on the system block, the last tool and the user message. That added 83 input tokens (510 against 427) and turned every call into a cache write. The AI SDK added `eager_input_streaming: true` to each tool and kept `additionalProperties: false`. The own layer sent what it was given.
**Status:** VERIFIED (measured; code location of the placeholder and betas read at the pin)
**Evidence class:** measured-spike; inspected-code
**Evidence:** Spike sheet §6, "Request bodies" notes (captured by pi's `onPayload` and the AI SDK's `request.body`), and the Anthropic table rows for `tool` and `reason` (pi input 510 and 538 against 427 and 455; pi step-2 `cacheWrite` 587 and 127–145 where the other arms wrote 0). `earendil-works/pi@22dc6c26f3c5:packages/ai/src/api/anthropic-messages.ts#L197-L211` (the three beta constants and the placeholder tool definition).
**Retrieved:** measurement 2026-10-22T19:36:24Z–19:39:02Z; code 2026-10-22T19:58:40Z
**Counter-evidence:** Each injection has a reason, and pi documents some of them: the placeholder keeps Anthropic's tool-change scaffolding in the cached prefix, and its comment says it "is never activated and the model cannot see it" (same lines). The measured input still rose by 83 tokens. pi's defaults may be good ones for its own agent. For Heniochos they are policies inside an adapter: they change the provider-visible prompt and the bill without appearing in the run's definition, so two runs that differ only in adapter would differ in prompt bytes and cost.
**Implication for the spec:** The model part records a canonical digest and an artifact reference of every outgoing request body, plus a declared list of what the adapter added (REQ-KRN-312). An adapter may add nothing that is not a declared knob or profile rule with an effect test (K7 §5.6; OL-114, OL-117). That makes the adapter backend a recorded factor for T3.
**Outline delta:** EXTENDS OL-114 (inert or undeclared knobs) and OL-117 (prompt inflation is measured and bounded) to the model adapter.

### F10 — Caching works through three different mechanisms; usage reports the read and write split faithfully, but who decides to write a cache (and pays the write premium) differed between adapters

**Claim:** Anthropic caches only at explicit breakpoints, with a 1.25× price for 5-minute writes, 2× for 1-hour writes, 0.1× for reads and a model-dependent minimum prefix (512 tokens for Claude Haiku 5.5). OpenAI cached the repeated prefix with no markers in the request (the spike sent only a `prompt_cache_key`). OpenRouter caches automatically for implicit-cache providers and pins later requests to the same upstream ("provider sticky routing"). In the spike every arm reported the read and write split, but pi-ai wrote caches on calls that the other arms did not mark (F9), so its bill differed for the same task.
**Status:** VERIFIED
**Evidence class:** official-docs; measured-spike
**Evidence:**
- https://platform.claude.com/docs/en/about-claude/pricing.md (fetched 2026-10-22T19:27:07Z): Claude Haiku 5.5 (prompts up to 100,000 tokens) base input 0.10, 5m cache writes 0.125, 1h cache writes 0.20, cache hits 0.01, output 0.50 USD per MTok; "5-minute cache write | 1.25x base input price"; "1-hour cache write | 2x base input price". https://platform.claude.com/docs/en/build-with-claude/prompt-caching.md (fetched 2026-10-22T19:27:07Z): minimum "512 tokens for … Claude Haiku 5.5".
- https://openrouter.ai/docs/features/prompt-caching (fetched 2026-10-22T19:53:44Z): "Most providers automatically enable prompt caching, but … some … require you to enable it on a per-message basis"; "OpenRouter uses provider sticky routing to route your subsequent requests to the same provider endpoint after a cached request".
- Spike sheet §6, rows "cache: step-1 in.total / cacheWrite" and "cache: step-2 cacheRead": Anthropic writes 3,077–3,106 then reads 3,077–3,079 in every arm; OpenAI reads 2,176 of 2,242–2,243 (8 of 9 pairs); OpenRouter reads 1,830–1,990 of about 2,290 in every pair, and 13–15 of 17 tokens even on the `text` cell (cross-call prefix reuse).
**Retrieved:** docs 2026-10-22T19:27:07Z and 19:53:44Z; measurement 2026-10-22T19:36:24Z–19:50:03Z
**Counter-evidence:** Default cache writes pay for themselves after one read within the TTL, so pi's default is defensible for a chat agent. It is still a policy hidden in an adapter.
**Implication for the spec:** Caching is a profile rule, not an adapter default (§4.4). Breakpoint marking is a `model/request` chain component with a declared effect test, and the usage record keeps cache reads, cache writes and their TTL class separately so that cost and T3's comparisons see them (REQ-KRN-320).
**Outline delta:** EXTENDS P11's "Prompt Caching" row (11 of 13 patterns; `context` + `model`) with ownership: K2 owns prefix stability (P3 REQ-POS-324), K4 owns breakpoint marking and cache accounting.

### F11 — Reasoning continuity data is provider-specific, opaque and large, and one adapter path silently dropped it; displayed reasoning text and reported reasoning tokens are not reliable proxies for each other

**Claim:** Each provider returns a different continuity token that must be sent back unchanged when a reasoning turn is replayed: an Anthropic thinking `signature` (about 1 KB), an OpenAI reasoning item's `encrypted_content` (2–7 KB, returned only with `store: false` and `include: ["reasoning.encrypted_content"]`), and OpenRouter `reasoning_details`. The AI SDK carries them in provider metadata, pi-ai in `thinkingSignature`, and the OpenAI-compatible path dropped `reasoning_details` (the DeepSeek replay was still accepted). OpenAI returned reasoning summary text on tool calls whose reported `reasoning_tokens` was 0.
**Status:** VERIFIED (measured; code for the AI SDK and pi carriers)
**Evidence class:** measured-spike; inspected-code; official-docs
**Evidence:**
- Spike sheet §6, rows "step-1 reasoning blocks (count; text chars; continuity data)" and "reasoning tokens reported": Anthropic `text|opaque 960–1,020` in all arms; OpenAI `opaque 1,976–6,984`; OpenRouter `openrouter:reasoning_details` (AI SDK), `opaque 133–253` (pi), `none` (OpenAI-compatible); OpenAI `tool` cell step 1 has a 373-character summary with `reasoning_tokens: 0`.
- `vercel/ai@bc1a2e9879ce:packages/anthropic/src/anthropic-language-model.ts#L2095-L2107` (`redacted_thinking` → reasoning part with `redactedData` in provider metadata) and `vercel/ai@bc1a2e9879ce:packages/anthropic/src/anthropic-language-model.ts#L2810-L2826` (`signature_delta` → provider metadata `signature`); `vercel/ai@bc1a2e9879ce:packages/openai/src/responses/openai-responses-language-model.ts#L593-L598` (`reasoning.encrypted_content` added only when `store === false`); `earendil-works/pi@22dc6c26f3c5:packages/ai/src/types.ts#L420-L428` (`thinkingSignature`, `redacted`).
- https://openrouter.ai/docs/use-cases/reasoning-tokens (fetched 2026-10-22T19:53:43Z): "the entire sequence of consecutive reasoning blocks must match the outputs generated by the model during the original request; you cannot rearrange or modify the sequence of these blocks".
**Retrieved:** measurement 2026-10-22T19:38:16Z–19:50:03Z; code 2026-10-22T19:21:17Z–19:26:19Z; docs 2026-10-22T19:53:43Z
**Counter-evidence:** Losing continuity data did not fail the DeepSeek replay, and for some models it changes nothing measurable. On newer Anthropic models the API itself may drop a replayed thinking block that it cannot read, which changes the cached prefix from that point (https://platform.claude.com/docs/en/build-with-claude/prompt-caching.md, fetched 2026-10-22T19:27:07Z: "When the API drops a … Claude Haiku 5.5 thinking block that isn't preserved on that request, the cached prefix changes from that block's position onward"). Model-bound blocks and edited histories were not measured here (OBS-K4-002).
**Implication for the spec:** `ReasoningBlock` keeps text (possibly a summary or empty), a visibility value and the continuation data by artifact reference, and the model part guarantees byte-identical replay of continuation data (REQ-KRN-310). Reasoning-token counts carry their own provenance and are never inferred from text length. An adapter path that cannot carry continuation data declares `reasoningContinuity: 'none'` in its capability record, and a profile that needs it refuses to bind (REQ-KRN-328).
**Outline delta:** EXTENDS OL-115 (off-context artefacts use durable handles) to reasoning continuation data.

### F12 — Maintenance and dependency posture favour consuming the AI SDK's provider packages over pi-ai: small dependency sets, policy-neutral provider code and an Apache-2.0 licence, against fast churn that needs a pin-and-kit discipline

**Claim:**
- *AI SDK.* The provider packages depend only on `@ai-sdk/provider` and `@ai-sdk/provider-utils`; `provider-utils` adds `undici`, `eventsource-parser`, `@standard-schema/spec` and `@workflow/serde`. The packages release very often: 47 `@ai-sdk/anthropic` and 52 `@ai-sdk/openai` versions in the last 30 days (counting all release lines), and a new provider-spec major roughly every five to seven months (v2 2025-07-31, v3 2025-12-22, v4 2026-06-25). Three spec majors coexist at the pin.
- *pi-ai.* It pins the Anthropic, OpenAI, Google GenAI and AWS Bedrock SDKs. Its caret-ranged transitive dependencies pulled 17 `@aws-sdk/*` and `@smithy/*` packages younger than the 7-day floor into a fresh install. Its 1.0 release is three weeks old. It ships OAuth flows whose Anthropic path sends `user-agent: claude-cli/<version>` and `x-app: cli` under a comment "Stealth mode: Mimic Claude Code's tool naming exactly".

**Status:** VERIFIED
**Evidence class:** local-measurement; inspected-code; official-docs
**Evidence:**
- `npm view @ai-sdk/provider-utils@5.0.61 dependencies` and `npm view @ai-sdk/anthropic@4.0.81 dependencies` (local-measurement, between 2026-10-22T19:57:38Z and 20:00:48Z); release counts and major dates from `npm view <pkg> time --json` (2026-10-22T19:57:38Z): `ai` 77 versions in 30 days across release lines, `@ai-sdk/provider` 19, `@ai-sdk/anthropic` 47, `@ai-sdk/openai` 52, `@earendil-works/pi-ai` 12 (majors 0 from 2026-05-07, 1 from 2026-10-01); `ls packages/provider/src/language-model` at the AI SDK pin shows `v2 v3 v4`.
- `earendil-works/pi@22dc6c26f3c5:packages/ai/package.json#L69-L80`; first-install release ages in the sheet §2 (17 packages published 2026-10-21); `earendil-works/pi@22dc6c26f3c5:packages/ai/src/api/anthropic-messages.ts#L95-L96` and `earendil-works/pi@22dc6c26f3c5:packages/ai/src/api/anthropic-messages.ts#L1049-L1069` (OAuth client with Claude Code identity headers).
- Licences: AI SDK Apache-2.0 (P7 §3.1); pi MIT (A2 PIN-005).
- Earlier evidence on tracking cost: P3 F17–F18 (OpenClaw embedded pi packages, paid a recurring tracking cost including a nested-retry hazard, then internalized the runtime) and P3 F35.
**Retrieved:** 2026-10-22T19:21:17Z–19:59:30Z
**Counter-evidence:** pi-ai's catalogue covers about 45 providers with explicit compatibility flags (P3 open question 5), and Letta Code's local backend uses it (P9 §3.1, the Letta Code dossier header), so it is a working choice for a product that accepts its policies. AI SDK churn is a real tracking cost. It is lower than for pi because Heniochos would consume only the provider spec and provider packages, not the loop (P3 F35: products on a published *loop* SDK forked).
**Implication for the spec:** Adopt the AI SDK provider packages with exact pins under the 7-day floor (Q-6, Q-47). A spec-major upgrade is an ADR refresh gated by the conformance kit (REQ-KRN-313, REQ-KRN-315). No Heniochos adapter loads OAuth or subscription flows or sends another product's client identity (REQ-KRN-316).
**Outline delta:** EXTENDS OL-055 ("adopt-not-rebuild") with the selection evidence; CONFIRMS P12 L165 ("It integrates the AI SDK at `model`").

### F13 — Provider breadth is real work: OpenAI-compatible servers diverge on parameter names, reasoning formats and usage fields, so an own thin layer must re-implement a long compatibility tail that the libraries already carry

**Claim:** pi-ai's OpenAI-completions compatibility schema has about 20 flags, including 11 reasoning-parameter formats. It detects them by provider and base URL (`max_tokens` against `max_completion_tokens`, developer role, store, reasoning effort, OpenRouter routing, vLLM priority). The AI SDK's OpenAI-compatible model reads reasoning from either `reasoning_content` or `reasoning`. It offers a `metadataExtractor` hook and raw chunk passthrough for fields it does not model. The AI SDK documents about 40 first-party provider packages (P7 §3.1) and community providers for Ollama, llama.cpp, OpenRouter and Portkey.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:** `earendil-works/pi@22dc6c26f3c5:packages/ai/src/providers/compat-schema.ts#L244-L262` (`thinkingFormat` union and description); `earendil-works/pi@22dc6c26f3c5:packages/ai/src/api/openai-completions.ts#L1601-L1640` and `earendil-works/pi@22dc6c26f3c5:packages/ai/src/api/openai-completions.ts#L1641-L1660` (`detectCompat`); `vercel/ai@bc1a2e9879ce:packages/openai-compatible/src/chat/openai-compatible-chat-language-model.ts#L380-L388` (`reasoning_content ?? reasoning`); `vercel/ai@bc1a2e9879ce:packages/openai-compatible/src/chat/openai-compatible-metadata-extractor.ts#L8-L47` (`extractMetadata`, `createStreamExtractor`); `vercel/ai@bc1a2e9879ce:content/providers/05-community-providers/30-ollama.mdx#L8-L13` (docs at pin: two community Ollama providers).
**Retrieved:** 2026-10-22T19:21:17Z–19:59:30Z
**Counter-evidence:** Three dialects cover Anthropic, OpenAI, OpenRouter and every local runtime this unit read (F15), and the spike's own layer handled all three in about 120 lines of mapping. The tail matters for breadth, not for C0.
**Implication for the spec:** Breadth comes from the adopted provider packages. The own wire recorder stays a test instrument for the three dialects (REQ-KRN-314). Gateway- and runtime-specific fields are recovered through the metadata-extractor hook or raw passthrough rather than a fork (REQ-KRN-321, REQ-KRN-323).
**Outline delta:** EXTENDS landscape §2 row L1 (provider breadth).

### F14 — Gateways speak the same dialects, price from their own catalogues on a best-effort basis, and add routing, retries and fallbacks of their own; they are endpoints to record, not adapters to adopt

**Claim:**
- *LiteLLM.* A self-hosted server giving "one OpenAI-compatible endpoint for 100+ LLM providers", with virtual keys, budgets, spend tracking from a model cost map (cost returned in an `x-litellm-response-cost` header), and "fallbacks, and retries". It writes a request that prices to 0 against a non-zero rate with `spend = 0` and flags it in a log line and a counter.
- *agentgateway.* Now an Agentic AI Foundation project. It routes OpenAI Chat Completions, Responses and Anthropic Messages, and attaches catalogue cost that is "best-effort and may not exactly match your provider bill".
- *Portkey.* Its open-source gateway runs with `npx @portkey-ai/gateway` (npm, MIT), and Portkey now brands itself "Prisma AIRS AI Gateway".
- *OpenRouter.* A hosted router that reports cost on every response, routes across upstream endpoints with an `order` and `allow_fallbacks` (default `true`), and pins requests to a cached upstream. Its usage-include parameter is deprecated and has no effect, yet the AI SDK OpenRouter provider still exposes it as a setting.

**Status:** VERIFIED (official docs and registry metadata; no gateway was run)
**Evidence class:** official-docs; vendor-claim (self-descriptions); measured-spike (OpenRouter only)
**Evidence:**
- https://docs.litellm.ai/docs/simple_proxy (fetched 2026-10-22T19:53:40Z); https://docs.litellm.ai/docs/proxy/cost_tracking (fetched 2026-10-22T19:53:40Z): "Expect to see x-litellm-response-cost in the response headers with calculated cost", the `LiteLLM_SpendLogs` entry format with `attempted_fallbacks`, and the zero-cost flag (`litellm_zero_cost_requests_total`); https://pypi.org/pypi/litellm/json (fetched 2026-10-22T19:54:54Z): version 1.106.2, licence expression `MIT`, uploaded 2026-10-21.
- https://agentgateway.dev/docs/ (fetched 2026-10-22T19:53:42Z): "agentgateway has joined the Agentic AI Foundation"; https://agentgateway.dev/docs/standalone/latest/llms.txt (fetched 2026-10-22T19:54:51Z): Chat completions, Responses and Messages API types, virtual keys, "Model costs"; https://agentgateway.dev/docs/standalone/latest/documentation/llm/cost-controls/costs.md (fetched 2026-10-22T19:55:05Z): built-in catalogue fixed at build time plus overlays; "Cost analysis is best-effort and may not exactly match your provider bill"; "The proxy ignores imported catalogs that are older than its built-in catalog, without a warning".
- https://portkey.ai/docs/product/ai-gateway (fetched 2026-10-22T19:53:41Z): "Automatic Retries", "Fallbacks", "Budget Limits", "Custom Hosts … privately hosted or local models", "npx @portkey-ai/gateway", "Portkey is now PRISMA AIRS AI Gateway"; `npm view @portkey-ai/gateway` (between 2026-10-22T19:53:44Z and 19:54:39Z): version 1.15.2, licence MIT, last modified 2026-01-12. The repository page itself returned 403 through the VM proxy, and forge metadata was not reachable in this session (§What I did not examine).
- https://openrouter.ai/docs/features/provider-routing (fetched 2026-10-22T19:53:43Z): `allow_fallbacks` "boolean true"; usage-accounting page (F5); `vercel/ai`-ecosystem package `@openrouter/ai-sdk-provider@3.1.0` type `usage?: { include: boolean }` (sheet §2, installed `dist/index.d.ts`); spike run `openrouter-20261022T194246`: with `allow_fallbacks: false` 75 of 95 calls failed 429 "temporarily rate-limited upstream"; with fallbacks on, 116 of 116 non-error cells succeeded, all served by GMICloud.
**Retrieved:** 2026-10-22T19:53:40Z–2026-10-22T19:55:05Z (fetches); measurement 2026-10-22T19:42:46Z–19:50:03Z
**Counter-evidence:** Gateways solve real operator problems that Heniochos does not want to own (key custody, team budgets, provider failover), and LiteLLM's zero-cost flag is a good instance of typed refusal over silent degradation. The Portkey rebranding is an announced change of ownership signal, which CONVENTIONS §10 treats as a re-check trigger.
**Implication for the spec:** A gateway is an endpoint class (§5): Heniochos records the gateway, its routing knobs and the routed upstream on every call, takes gateway-reported cost as `reported` from channel `gateway`, and requires gateway retries and fallbacks to be off or reported per attempt when budgets or experiments depend on them (REQ-KRN-321, REQ-KRN-322). The AI SDK OpenRouter provider's usage-include setting is an inert knob and is not exposed (OL-114).
**Outline delta:** EXTENDS landscape §2 row L1 (gateways) and P8 §8 break point 2 (cost breaks on credentials and pricing).

### F15 — Local and self-hosted runtimes expose the same three dialects, so the model plane can support them through its dialect adapters; their usage and cache fields and their price are the differences

**Claim:**
- *Ollama.* A subset of OpenAI Chat Completions (tools, reasoning control through `reasoning_effort` or `reasoning`, `include_usage`) and Responses, and a subset of Anthropic Messages (tools, thinking blocks, `output_config.effort`, `usage` with input and output tokens only).
- *llama.cpp's server.* OpenAI-compatible chat completions, responses and embeddings plus an Anthropic-compatible Messages route. Prompt caching is on by default, cache reuse is reported in a `timings` object (`cache_n`), and tool calling uses Jinja templates.
- *vLLM.* OpenAI Completions, Chat Completions and Responses, plus Anthropic `/v1/messages`.
- *LM Studio.* OpenAI-compatible `/v1/chat/completions` and `/v1/responses`.
- *AI SDK community providers.* The two Ollama providers are community-maintained, and the llama.cpp provider is an in-process binding that "currently only supports macOS".

**Status:** VERIFIED (official docs; nothing was run)
**Evidence class:** official-docs
**Evidence:** https://docs.ollama.com/api/openai-compatibility (fetched 2026-10-22T19:54:52Z): "Ollama supports a subset of the OpenAI API"; the supported features and fields lists; "reasoning_effort and reasoning.effort control model thinking". https://docs.ollama.com/api/anthropic-compatibility (fetched 2026-10-22T19:54:53Z): "Ollama supports a subset of the Anthropic Messages API"; "Supported response fields … usage (input_tokens, output_tokens)"; "Tool-choice controls, deferred tools, and hosted web search are not fully supported". https://raw.githubusercontent.com/ggml-org/llama.cpp/master/tools/server/README.md (fetched 2026-10-22T19:54:53Z, default branch, unpinned): features list; `--cache-prompt` "(default: enabled)"; `timings` with `cache_n` "number of prompt tokens reused from cache"; "OpenAI-style function calling is supported with the `--jinja` flag". https://docs.vllm.ai/en/latest/serving/online_serving/ (fetched 2026-10-22T19:55:06Z): supported OpenAI APIs list including "Responses API ( /v1/responses …)" and "Anthropic messages API ( /v1/messages , /v1/messages/count_tokens )". https://lmstudio.ai/docs/developer/openai-compat (fetched 2026-10-22T19:54:54Z): endpoint table. `vercel/ai@bc1a2e9879ce:content/providers/05-community-providers/24-llama-cpp.mdx#L6-L24` (docs at pin).
**Retrieved:** 2026-10-22T19:54:52Z–2026-10-22T19:55:06Z; AI SDK docs at pin in the code read window
**Counter-evidence:** "Supports a subset" is the operative phrase. Local runtimes differ in which subset (Ollama's Anthropic route reports no cache fields; llama.cpp reports cache reuse outside `usage`), and template-driven tool calling depends on the model file. Without a live leg this is a docs-level claim (OBS-K4-001).
**Implication for the spec:** Local runtimes are a `local` endpoint class reached through the dialect adapters (§6), with a capability probe at bind, an explicit `free` or operator-declared price, runtime-specific usage mapping through the metadata hook, and an offline mode (REQ-KRN-323). In-process bindings are a separate adapter backend at C2.
**Outline delta:** Discharges OL-126 at design level (live evidence still owed).

### F16 — The market's harness profiles are registries without provenance; Heniochos's profile needs a schema with closed rule kinds, resolution order and an assumption-debt record per rule

**Claim:** Deep Agents' harness profiles are a registry keyed by provider or `provider:model`, merged exact-over-provider and resolved per subagent. They can change the prompt, tool descriptions, visible tools and middleware, and they carry no rationale, evaluation link or expiry. opencode conditions behaviour on substring matches of the model id. pi-ai and models.dev carry per-model capability data (reasoning levels, cache lifetimes, whether temperature is accepted, context and output limits) that a profile needs as input but that is not itself a harness rule.
**Status:** VERIFIED (by the cited notes and reads)
**Evidence class:** inspected-code (via notes); official-docs
**Evidence:** P5 F15 and §5.2 (`docs/research/P5_batteries_harness_libraries.md`; "Provenance of a rule: A code comment at most"; "Recorded at run time: Not found"); P4 F11 (`docs/research/P4_opencode_kilo_qwen_gemini.md`; substring-keyed per-family plugins; bundled models.dev snapshot with refresh); the pi catalogue entries observed in the spike (`thinkingLevelMap`, `promptCache {short: 300, long: 3600}`, `compat.supportsTemperature: false` for `claude-haiku-5-5`; sheet §2 notes); https://models.dev/api.json (fetched 2026-10-22T19:54:54Z): 232 providers; the `claude-haiku-5-5` entry carries `reasoning_options`, `tool_call`, `temperature: false`, `limit {context: 1000000, output: 128000}` and `cost` with a context tier.
**Retrieved:** notes 2026-10-22T19:19:46Z; spike catalogue read 2026-10-22T19:28:27Z–19:32:59Z; fetch 2026-10-22T19:54:54Z
**Counter-evidence:** No incumbent has tried assumption debt, so the mechanism is unproven (P12 §4, T5 row). Deep Agents removed most of its prescriptive prompting by judgement in 1.12.0 (P5 §5.2), which shows rule retirement happens anyway, without records.
**Implication for the spec:** Profiles separate *capability data* (facts about a model, from catalogues and probes; §3.7) from *harness rules* (choices Heniochos makes for that model, each with an assumption-debt record; §4). Both are versioned and recorded on the run (REQ-KRN-324 to REQ-KRN-328).
**Outline delta:** EXTENDS OL-034 with the capability-versus-rule split and the schema.

### F17 — Derivation: one normalized event union and one usage record cover what K1, T3, R2, T1 and E1 consume, with R1 family 4 and family 16 and no new kind

**Claim:** The measured gaps (F3–F11) fix the fields the normalized records need. A call is one `model.call.requested` intent with the request digest, then `model.call.delta` ephemera, then one terminal `model.call.completed` or `model.call.failed` (aborts are `failed` with error class `aborted`). That covers every consumer without a new event kind.
**Status:** UNVERIFIED (a design proposal assembled from verified mechanisms; not exercised)
**Evidence class:** derivation
**Evidence:** The consumers and the fields each needs:
- K1's handling table rows 1–9 need the stop reason, error class and retryability (`docs/design/K1_loop_control_envelope.md` §6.3).
- K1's guard needs the reservation estimate before the call and actual usage with provenance after it (§5.3, §5.5 rule 2).
- T3 needs cost provenance and the price record (K1 open question 2).
- R1 family 4 already names `model.call.requested`, `.completed` ("response by reference, usage") and `.failed`, and family 16 has the ephemeral `model.call.delta` (`docs/research/R1_ledger_prior_art.md` §5.2).
- T1 needs the OTel GenAI usage attributes (F18).
- E1 needs purpose-tagged usage with judge spend apart (REQ-EVAL-112; K1 REQ-KRN-133).

Each gap maps to one field: unknown-versus-zero (F4) to per-field provenance; cost (F5) to `CostRecord`; aborts (F6) to `failed{aborted}` plus partial usage; errors (F8) to `ModelErrorClass` with raw; injection (F9) to the request digest; cache (F10) to the read and write split with TTL class; continuity (F11) to `ReasoningBlock.continuation` by reference.
**Retrieved:** derivation written 2026-10-22T20:06:10Z
**Counter-evidence:** Recording every request body by digest and reference adds one artifact write per call (R2 measures write cost, OBS-R1-001). A separate `.aborted` kind would make aborts easier to query, but aborts are rare enough for a payload field.
**Implication for the spec:** §3.4 and §8. Proposed deviation for R2: none; payload additions only (REQ-KRN-319).
**Outline delta:** EXTENDS OL-030 and OL-046 (ledger taxonomy) for family 4.

### F18 — The pinned OTel GenAI conventions define input tokens as inclusive of cache reads and writes and reasoning as a subset of output, and define no cost attribute, so Heniochos's usage record maps onto them and cost stays a Heniochos field

**Claim:** At the pin, `gen_ai.usage.input_tokens` "SHOULD include all types of input tokens, including cached tokens" (billed counts preferred). `gen_ai.usage.cache_read.input_tokens` and `gen_ai.usage.cache_write.input_tokens` are subsets of it, and `gen_ai.usage.reasoning.output_tokens` is a subset of `gen_ai.usage.output_tokens`. All are at stability `development`. The registry defines no cost attribute.
**Status:** VERIFIED
**Evidence class:** specification
**Evidence:** `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/registry.yaml#L278-L313` and `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/registry.yaml#L336-L351`; `grep -n "cost\|price" model/gen-ai/registry.yaml` returned nothing (local-measurement, between 2026-10-22T19:56:08Z and 19:57:17Z).
**Retrieved:** 2026-10-22T19:57:17Z
**Counter-evidence:** Anthropic's own `input_tokens` excludes cache reads and writes (the AI SDK adds them back, `vercel/ai@bc1a2e9879ce:packages/anthropic/src/convert-anthropic-usage.ts#L100-L114`), so a naive pass-through would under-report input. The conventions are in development and may change.
**Implication for the spec:** Heniochos's `UsageRecord` uses the inclusive definition (input total includes cache reads and writes; reasoning is inside output), maps each dialect into it in the conformance kit, and keeps cost in its own `CostRecord`, exported by T1 under a Heniochos namespace (REQ-KRN-305; P1 REQ-POS-113).
**Outline delta:** CONFIRMS P1 REQ-POS-113 (cost derived, price-table-versioned).

### F19 — Derivation (ADR): own the contract, adopt the AI SDK provider layer as the default backend, keep an own wire recorder as oracle, and do not adopt pi-ai

**Claim:** On the evidence, the option that best meets the five criteria in the brief is: own the normalized contract and accounting; adopt the AI SDK provider packages behind it, consumed through `doStream()` only; and keep an own three-dialect wire recorder for conformance. The criteria are event normalization, reasoning blocks, caching, cost metadata, and provider breadth with maintenance.
**Status:** UNVERIFIED (a decision derived from verified and measured findings; refresh conditions in §7)
**Evidence class:** derivation
**Evidence:** Scoring against the brief's criteria (details in §7.2):
- *Event normalization.* The AI SDK keeps raw beside normalized (F1, F3), so Heniochos can map losslessly. pi-ai's normalized-only message loses refusal and zero-versus-unknown (F3, F4).
- *Reasoning.* Both libraries carry continuation data (F11). The AI SDK OpenAI-compatible path does not, so OpenRouter uses the OpenRouter provider (F11, F13).
- *Caching.* The AI SDK leaves cache marking to the caller, which Heniochos wants as a profile rule. pi-ai decides itself (F9, F10).
- *Cost metadata.* Neither library is acceptable as is. The AI SDK has none (Heniochos adds it), and pi-ai's has no unpriced state and ignores reported cost (F5). This criterion argues for owning cost, not for either library.
- *Breadth and maintenance.* The AI SDK has about 40 first-party providers, small dependencies, policy-neutral provider code and Apache-2.0, against high churn. pi-ai has policy injection, dependency fan-out and OAuth impersonation paths (F12, F13).
- *Retries.* Neither retries by default (F7).
- *Own layer.* It is full fidelity for three dialects, but would carry the compatibility tail alone (F13).
**Retrieved:** derivation written 2026-10-22T20:06:10Z
**Counter-evidence:** The landscape's alternative ("pi-ai behind our own normalized event types", landscape §6) is viable if its defaults are switched off per call. pi-ai's `onPayload` hook can strip injected content. That turns every pi upgrade into an audit of new defaults, the tracking cost P3 F18 recorded. The AI SDK's churn (a spec major every five to seven months) is the main risk of the chosen option. The conformance kit and exact pins bound it, and the decision is reversible because Heniochos's contract does not expose AI SDK types.
**Implication for the spec:** §7 (ADR draft) and REQ-KRN-313, REQ-KRN-314, REQ-KRN-315.
**Outline delta:** EXTENDS landscape §6 row "Model access (L1)" from "Adapt: likely the AI SDK provider layer or pi-ai" to a decision.

---

## 3. Part 1 — the model part (`model`)

### 3.1 Responsibility and boundary

- **Owns.**
  - The `ModelClient` seam and its normalized request, events and terminal records.
  - The closed `StopReason` and `ModelErrorClass` vocabularies and their per-dialect mapping tables.
  - Usage and cost records; price tables and the reservation estimate; model capability records.
  - Adapter backends and endpoint configuration (provider, gateway, local); cache directives' translation and accounting.
  - The request-body record.
- **Does not own.**
  - Prompt content and its order (K2 `context`; the model part renders, A3 §3.1 split rule).
  - Harness rules for a model (the `profiles` part, §4).
  - Retry and timeout policy (K1; the model part supplies retryability and honours the abort signal).
  - Budgets and the meter (T3, K1 guard).
  - Tool argument validation (K3; the model part reports parse failures).
  - Event storage (R2), export (T1), credentials (S4).
- **Boundary rule.** The model part is stateless per call. It holds no conversation, performs no retries, places no cache breakpoints of its own, and adds nothing to a request that the request did not carry or a declared knob did not set (F7, F9, F10).

### 3.2 Alternatives considered

| Option | For | Against | Verdict |
|---|---|---|---|
| A. Adopt the AI SDK provider layer (`LanguageModelV4`) behind an owned contract | Raw beside normalized (F1); typed retryable errors (F7, F8); policy-neutral provider code (F9); continuation data carried (F11); about 40 first-party providers (F13); small dependencies; Apache-2.0 (F12) | Spec major every five to seven months and very frequent patches (F12); zero-fill in normalized usage (F4); no cost (F5); OpenAI-compatible path drops reasoning details and cost (F5, F11) | **Chosen as default backend** (§7) |
| B. Adopt pi-ai behind an owned contract | Catalogue with prices and compatibility flags (F13, F16); abortable retry helper (F7); used by Letta Code (P9) | Request injection and default cache writes (F9, F10); no unpriced state, zero-filled usage (F4, F5); refusal folded into `error` (F3); dependency fan-out past the floor (F12); OAuth flows with another product's client identity (F12); 1.0 three weeks old | Not adopted; reference only; C2 community adapter possible |
| C. Own thin normalized layer only | Full fidelity on three dialects (F2); no third-party churn | Re-implements the OpenAI-compatible tail (F13); breadth is then Heniochos's job, against OL-055 "adopt-not-rebuild" | Kept as the **wire recorder**: conformance oracle and fixture source; optional production backend at C1 where A loses data that matters |
| D. Adopt the `ai` core (`streamText`) | Least code | Brings its own retries (F7) and loop, which K1 owns; telemetry records content by default (P7 F22) | Rejected |
| E. Route everything through a gateway (LiteLLM, agentgateway) | One dialect, central keys and budgets | Adds a server to the local-first C0 (Q-5); best-effort cost (F14); own retries and fallbacks (F14) | Gateways are optional endpoints (§5) |

### 3.3 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// contracts — types only (A3 §5.2, refined). The seam every loop calls.
interface ModelClient {
  readonly adapter: AdapterIdentity                    // { kind: '@scope/model-aisdk#anthropic', version, implDigest } (K7 §4.3)
  capabilities(model: ModelRef): Promise<ModelCapabilities | Refusal>   // §3.7; never guesses
  estimate(req: ModelRequest): CallEstimate            // pure; for K1's guard.beforeModelCall (T3 owns the policy)
  stream(req: ModelRequest, o: CallOptions): AsyncIterable<ModelEvent>  // exactly one terminal event (§3.4)
}

interface ModelRef {                                   // recorded on every call (REQ-KRN-317)
  endpoint: EndpointId                                 // 'anthropic', 'openai', 'openrouter', 'local:ollama@host', 'gateway:litellm@team'
  model: string                                        // requested id, exactly as sent
  snapshot?: string                                    // provider snapshot or version where the provider exposes one
}
interface EndpointConfig {
  id: EndpointId
  class: 'provider' | 'gateway' | 'local'
  dialect: 'anthropic-messages' | 'openai-responses' | 'openai-chat' | 'gemini'   // gemini: C1, unmeasured
  baseUrl: string                                      // egress-checked (S4)
  product?: string                                     // 'openrouter', 'litellm', 'agentgateway', 'ollama', 'llama.cpp', 'vllm', 'lmstudio'
  routing?: JsonObject                                 // gateway routing knobs, recorded verbatim (§5)
  retries: 'off' | 'reported'                          // gateway- or SDK-side retries: off, or each attempt reported (F7, F14)
  offline?: boolean                                    // never fetch catalogues or probes over the network (§6)
}

interface ModelRequest {
  callId: CallId; attempt: number                      // attempt is K1's counter; the model part never increments it
  purpose: 'main' | 'plan' | 'validation' | 'subcall' | 'compaction' | 'retry' | 'judge'   // K1 REQ-KRN-133
  model: ModelRef
  system: SystemBlock[]                                // rendered by K2, possibly through profile renderers (§4)
  messages: Message[]                                  // includes ReasoningBlocks to replay, with continuation refs (§3.4)
  tools?: ToolDeclaration[]; toolChoice?: 'auto' | 'none' | 'required' | { tool: string }
  output: { maxTokens: number; stop?: string[]; format?: JsonSchemaRef }
  reasoning?: { mode: 'off' | 'effort' | 'budget' | 'provider-default'; effort?: string; budgetTokens?: number;
                display?: 'full' | 'summary' | 'omitted' }   // checked against capabilities; unsupported → typed refusal
  cache?: CacheDirective[]                             // placed by the profile's model/request component (§3.9)
  providerOptions?: Record<string, JsonObject>         // escape hatch: every key must be a declared knob (K7 §5.6); digested
}
interface CallOptions {
  signal: AbortSignal                                  // K1 timeouts and cancellation (REQ-KRN-119, -122)
  credentials: CredentialHandle                        // S4; resolved at dispatch, never stored in a record (REQ-KRN-316)
  capture: { requestBody: 'digest+artifact' | 'digest'; raw: boolean }   // raw stream parts: debug only, never durable
  fetch?: typeof fetch                                 // injected transport (egress mediation, record/replay fixtures)
}

// <scope>/model — the part. Constructors take seams by injection (K7 REQ-KRN-200).
declare function createModelClient(
  cfg: { endpoint: EndpointConfig; backend: 'aisdk' | 'wire'; prices?: PriceTable; capabilities?: CapabilityTable },
  deps: { credentials: CredentialSource; fetch?: typeof fetch; clock?: MonotonicClock }
): ModelClient | Refusal                               // missing seam or unknown dialect → typed refusal at construction
declare function priceCall(u: UsageRecord, p: PriceTable, ref: ModelRef, upstream?: string): CostRecord   // pure; T3 reuses it
declare function mapStopReason(d: Dialect, raw: string | undefined, ctx: StopContext): StopReason        // exported tables
declare function classifyError(d: Dialect, e: TransportOrHttpError, gateway?: JsonObject): ModelError    // exported tables
```

### 3.4 Normalized events and vocabularies

```ts
type ModelEvent =                                     // 13 kinds; ids are per call
  | { type: 'start'; model: ModelRef; responseModel?: string; dialect: Dialect; adapter: AdapterIdentity;
      request: { digest: Digest; ref?: ArtifactRef; injected: InjectedContent[] };   // F9: what the adapter added (should be [])
      usage?: Partial<UsageRecord>; warnings: Warning[] }     // e.g. Anthropic message_start input usage (F6)
  | { type: 'text_delta'; block: BlockId; delta: string }
  | { type: 'text_end'; block: BlockId; citations?: Citation[] }
  | { type: 'reasoning_delta'; block: BlockId; delta: string }
  | { type: 'reasoning_end'; block: BlockId; reasoning: ReasoningBlock }
  | { type: 'tool_input_delta'; call: ToolCallId; name: string; delta: string }
  | { type: 'tool_call'; call: ToolCallId; name: string; argumentsJson: string;
      parsed: JsonObject | { malformed: string } }    // K3 validates; truncated calls are flagged by the stop reason
  | { type: 'provider_tool'; call: ToolCallId; name: string; input: JsonValue; result?: JsonValue | ArtifactRef }  // executed by the provider
  | { type: 'warning'; warning: Warning }             // unsupported setting, capability downgrade refused, suspect usage
  | { type: 'raw'; value: JsonValue }                 // only with capture.raw; ephemeral, never ledgered
  | { type: 'finish'; stop: StopReason; rawStop: string | undefined; stopDetail?: JsonObject;   // e.g. refusal category
      usage: UsageRecord; cost: CostRecord; reasoningBlocks: number; toolCalls: number }
  | { type: 'error'; error: ModelError; usage?: UsageRecord; cost?: CostRecord }
  | { type: 'aborted'; by: 'signal' | 'timeout'; usage: UsageRecord; cost: CostRecord }   // partial usage kept (F6)

interface ReasoningBlock {                             // F11
  text: string                                         // full, summary or '' (omitted)
  visibility: 'full' | 'summary' | 'omitted' | 'redacted'
  continuation?: { dialect: Dialect; ref: ArtifactRef; bytes: number }   // signature / encrypted_content / reasoning_details; replayed byte-identical
  boundTo?: { model: string }                          // providers that bind blocks to the producing model
}

type StopReason =                                      // closed set, version 'heniochos/stop@1'; '_'-prefixed extensions only
  | 'end_turn'        // Anthropic end_turn; Responses completed with no function call; chat 'stop'
  | 'tool_use'        // Anthropic tool_use; Responses completed with function_call items; chat 'tool_calls'
  | 'max_tokens'      // Anthropic max_tokens; Responses incomplete/max_output_tokens; chat 'length'
  | 'stop_sequence'
  | 'refusal'         // Anthropic refusal (stopDetail carries the category); Responses refusal content part
  | 'content_filter'  // Responses incomplete/content_filter; chat 'content_filter'; Anthropic 'sensitive'
  | 'paused'          // Anthropic pause_turn: the provider expects the turn to be resumed; never end_turn (F3)
  | 'context_window_exceeded'   // Anthropic model_context_window_exceeded
  | 'compaction'      // provider-side compaction pause (Anthropic 'compaction'); K2 decides
  | 'error'           // a stream that ended with a provider error finish (chat 'error')
  | 'unknown'         // raw value not in the dialect's table; K1 row 5 → failed/internal

type ModelErrorClass =                                 // closed set, version 'heniochos/model-error@1'
  | 'auth' | 'permission' | 'not_found' | 'invalid_request' | 'context_overflow' | 'quota_exhausted'
  | 'rate_limited' | 'overloaded' | 'provider_error' | 'timeout' | 'transport' | 'aborted' | 'content_policy' | 'unknown'
interface ModelError {
  class: ModelErrorClass
  retryable: boolean                                   // default true only for rate_limited, overloaded, provider_error, timeout, transport
  retryAfterMs?: number                                // from retry-after headers; K1 honours it (REQ-KRN-117)
  status?: number; providerType?: string               // e.g. 404 + 'not_found_error'; OpenRouter 400 'not a valid model ID' → not_found (F8)
  gateway?: { product: string; upstream?: string; code?: string; limitSource?: string }   // e.g. engine_overloaded, upstream_provider_shared_pool
  body?: ArtifactRef                                   // redacted (no headers, no credential echoes, no account ids)
}
```

**Mapping into K1's handling table (K1 §6.3).** `end_turn` and `stop_sequence` → row 1. `tool_use` → row 2. `max_tokens` → row 3. `refusal` and `content_filter` → row 4 (`refused/model_refusal`, `errorClass` records which). `unknown` → row 5. Retryable classes → row 6, the other classes → row 7, `context_overflow` and `context_window_exceeded` → row 8, and unpriced usage → row 9. Two values have no row yet and go to K1 (open question 2). `paused` should become a continuation of the same step, a new call whose request appends the paused content, and must never close the turn. `compaction` hands over to K2's overflow path, or maps to `unknown` when provider compaction is not enabled.

**Why 14 error classes.** Each class drives a different action:
- *Never retry; refuse at admission next time:* `auth`, `permission`, `not_found`.
- *Fix the request:* `invalid_request`.
- *K2's reactive path:* `context_overflow`.
- *Stop and ask the operator:* `quota_exhausted`. Q-24 recorded OpenAI returning HTTP 429 `credit_balance_exhausted`, which a status-only classifier would retry as a rate limit.
- *Retry with backoff:* `rate_limited`, `overloaded`, `provider_error`, `timeout`, `transport`.
- *Never retry; K1's interrupt path:* `aborted`.
- *Subject refusal:* `content_policy`.
- *Typed unknown:* `unknown`.

### 3.5 Usage and cost records

```ts
type Count =
  | { value: number; provenance: 'reported' | 'derived' | 'estimated'; suspect?: 'zero_with_output' | 'zero_on_truncation' | 'inconsistent_total' }
  | { value: 'unknown'; provenance: 'unavailable' }   // never 0 (A3 REQ-ARCH-107)

interface UsageRecord {                                // schema 'heniochos/usage@1'; semantics follow OTel GenAI at the pin (F18)
  input:  { total: Count; uncached: Count; cacheRead: Count; cacheWrite: Count & { ttl?: '5m' | '1h' | 'provider' | 'unknown' } }
  output: { total: Count; reasoning: Count; text: Count }
  channel: 'provider' | 'gateway' | 'participant' | 'estimator'
  accumulation: 'final' | 'cumulative' | 'incremental' // P8 REQ-POS-1003
  modifiers?: { serviceTier?: string; inferenceGeo?: string; speed?: string; batch?: boolean }   // price-relevant; seen in Anthropic raw usage
  iterations?: { kind: string; model?: string; usage: UsageRecord }[]   // provider sub-inferences billed at other rates
  raw?: ArtifactRef | JsonObject                       // provider-native usage, inline under the R2 cap
}

interface CostRecord {
  currency: 'USD'
  reported?: { amount: number; channel: 'provider' | 'gateway'; field: string }   // e.g. OpenRouter usage.cost, LiteLLM header
  estimated?: { amount: number; priceRecord: Digest; components: { input: number; cacheRead: number; cacheWrite: number; output: number } }
  effective:
    | { amount: number; basis: 'reported' | 'estimated' }
    | { state: 'unpriced'; reason: 'no_price_record' | 'usage_unknown' | 'price_expired' }
    | { state: 'free'; basis: 'declared' }            // local or operator-declared; never inferred from a missing price
  divergence?: number                                  // (estimated − reported) / reported, when both exist (F5: +1.1 %)
}
```

Channel values refine P8 REQ-POS-1003's measurement channels: `proxy` corresponds to `gateway`, `participant-reported` to `participant` and `estimated` to `estimator`, and `provider` is added for direct provider reports.

**Normalization rules (each is a conformance fixture).**
1. Map from the provider's raw usage, not from an adapter's normalized usage, wherever the backend passes raw through. This avoids the zero-fills of F4: AI SDK `usage.raw`, pi's provider-event observer, the wire recorder.
2. `input.total` includes cache reads and writes. For Anthropic it is derived as `input_tokens + cache_read + cache_creation`, provenance `derived` (F18).
3. A field the provider did not send is `unknown`. A dialect table may declare that absence means zero only where the provider documents it. None is assumed at C0: Anthropic sent both cache fields on every measured call, so their absence points to a proxy and reads `unknown` (F4).
4. A reported zero is `suspect` when the same call produced output or stopped on `max_tokens` (F4, the OpenAI `response.incomplete` case). The guard then keeps the reservation (§3.6).
5. Reported cost wins when present. The estimate is still computed and kept, and `divergence` is recorded. Free is declared, never inferred.

### 3.6 Price records and the reservation estimate

```ts
interface PriceRecord {                                // schema 'heniochos/price@1'; data, content-addressed
  key: { endpoint: EndpointId; model: string; upstream?: string }   // upstream: the gateway's routed provider (F5)
  kind: 'list' | 'contracted' | 'free' | 'amortized'
  unit: 'usd_per_million_tokens'
  rates: { input: number; output: number; cacheRead?: number; cacheWrite?: { '5m'?: number; '1h'?: number; provider?: number } }
  tiers?: { when: { promptTokensAbove: number }; rates: PriceRecord['rates'] }[]   // request-wide (Claude Haiku 5.5 above 100,000)
  modifiers?: { inferenceGeo?: Record<string, number>; serviceTier?: Record<string, number>; speed?: Record<string, number>; batch?: number }
  source: { kind: 'official' | 'catalogue' | 'gateway' | 'operator'; url?: string; retrievedAt: Instant; digest?: Digest }
  validFrom: Instant; validUntil?: Instant             // expired → unpriced/price_expired, never the stale rate
}
interface PriceTable { schema: 'heniochos/prices@1'; entries: PriceRecord[]; digest: Digest }   // recorded in the plan bindings (K7 §4.3)

interface CallEstimate {                               // T3 owns the estimator policy; K4 owns this shape and the default
  inputTokens: { value: number; method: 'provider_count' | 'local_tokenizer' | 'heuristic'; errorBound: number }
  outputCap: number                                    // request maxTokens (reasoning included)
  cost: { upperBound: number; priceRecord: Digest } | { state: 'unpriced' } | { state: 'free' }
}
```

- **Sources and refresh.** Price data may come from official pages (the spike's pre-flight shows the fields), from catalogues (models.dev entries carry rates, tiers and cache prices, F16), from gateways or from the operator. A refresh produces a new table with a new digest. A run keeps the table it started with (K7 F6: swaps at run boundaries).
- **Upper bound.** The default estimator bounds the cost by `inputTokens × max(input rate, cache-write rate) + outputCap × output rate`, using the highest tier the request could reach. That was the spike's pre-flight rule, and the measured spend stayed under it in every leg (sheet §9).
- **No silent price.** No price record means `unpriced`. K1's admission then refuses a cost ceiling with `refused/budget_unpriced` (K1 REQ-KRN-114).

### 3.7 Capability records

```ts
interface ModelCapabilities {                          // facts, not choices (F16)
  model: ModelRef; source: { catalogue?: Digest; probe?: { at: Instant; result: Digest }; declared?: true }
  limits: { contextTokens: number | 'unknown'; maxOutputTokens: number | 'unknown' }
  tools: { supported: boolean; parallel: boolean | 'unknown'; forcedChoice: boolean | 'unknown'; strictSchemas: boolean | 'unknown' }
  reasoning: { modes: ('off' | 'effort' | 'budget' | 'adaptive')[]; efforts?: string[]; display?: ReasoningBlock['visibility'][];
               continuity: 'opaque' | 'none'; bindsToModel: boolean | 'unknown' }
  cache: { mode: 'explicit' | 'automatic' | 'none' | 'unknown'; minPrefixTokens?: number; ttls?: string[] }
  sampling: { temperature: boolean | 'unknown'; topP: boolean | 'unknown' }
  usageFields: { cacheRead: boolean; cacheWrite: boolean; reasoning: boolean; cost: 'reported' | 'none' }
}
```

The capability record is how the model part refuses instead of degrading. A request that asks for an unsupported reasoning mode, sampling field or tool choice gets a typed `invalid_request` refusal before dispatch, with the capability named, and is never silently downgraded (OL-118). K1's admission uses the same record for `refused/unsupported_requirement` (REQ-KRN-111).

### 3.8 Adapter backends and dialects

| Backend | Tier | Dialects and packages | Notes |
|---|---|---|---|
| `model-aisdk` | C0 | Anthropic Messages (`@ai-sdk/anthropic`); OpenAI Responses (`@ai-sdk/openai` `.responses()`); OpenRouter (`@openrouter/ai-sdk-provider`); generic OpenAI-compatible Chat Completions (`@ai-sdk/openai-compatible`, with a Heniochos `metadataExtractor` for cost and runtime-specific usage, F13) | Calls `doStream()` only; maps from `finishReason.raw`, `usage.raw` and `providerMetadata`; exact pins; one spec major at a time |
| `model-wire` | C0 as test instrument; C1 optional production | Anthropic Messages, OpenAI Responses, OpenAI Chat Completions | The conformance oracle: records fixtures, cross-checks every mapping table, keeps partial usage on abort (F6) |
| `model-gemini` | C1 | Gemini (AI SDK `@ai-sdk/google`) | Not measured (OBS-K4-003) |
| in-process local bindings, pi-ai adapter, vendor SDK adapters | C2 | — | Community or later; each passes the same kit |

### 3.9 Caching mechanics

- **Directive.** `CacheDirective = { at: 'tools' | 'system' | { message: number }; ttl: '5m' | '1h' | 'provider'; key?: string }`. The profile's `model/request` component places directives (§4.4). Each dialect adapter translates them: `cache_control` blocks for Anthropic; `prompt_cache_key` for OpenAI Responses; session-affinity routing for OpenRouter. Where a provider caches automatically, `key` is the only effective field.
- **No adapter default.** With no directive, an adapter sends no cache markers (F9, F10).
- **Accounting.** Cache reads, cache writes and the TTL class are separate usage fields, and writes are priced at the TTL rate (§3.6).
- **Prefix stability is K2's.** P3 REQ-POS-324 requires that no provider-visible byte changes except through a recorded compaction. K4 adds one fixture: two calls of a cached prefix must report a non-zero `cacheRead` on providers whose capability record says `cache.mode !== 'none'`. The fixture runs as a live smoke check, because providers do not guarantee hits (F2: 8 of 9 OpenAI pairs).

### 3.10 Standalone-adoption story

Any application adopts the model part with no ledger, kernel or composer:

```ts
const m = createModelClient({ endpoint: endpoints.anthropic(), backend: 'aisdk', prices: await loadPriceTable('./prices.json') },
                            { credentials: credentialsFromEnv(['ANTHROPIC_API_KEY']) })
for await (const e of m.stream(req, { signal, credentials, capture: { requestBody: 'digest', raw: false } })) {
  if (e.type === 'text_delta') process.stdout.write(e.delta)
  if (e.type === 'finish') console.log(e.stop, e.usage.output.total, e.cost.effective)   // typed, with provenance
}
```

A hand-rolled loop that also adopts the execution envelope (K1 §5.4) passes `m.estimate(req)` to `guard.beforeModelCall` and the terminal event's `usage` to `guard.afterResponse`. The kit's S2 stage runs exactly this against fixtures, and its S6 live leg runs it against one real provider (K7 §6.4).

### 3.11 Data model and ledger events

See §8. In short: R1 family 4 kinds with payload additions, family 16 deltas, and no new kind.

### 3.12 State transitions (one model call)

```mermaid
stateDiagram-v2
  [*] --> Requested: model.call.requested {request digest, estimate, attempt}
  Requested --> Streaming: start event (response model, initial usage)
  Requested --> Failed: HTTP error before stream (error class)
  Streaming --> Streaming: deltas (ephemeral)
  Streaming --> Completed: finish {stop, usage, cost}
  Streaming --> Failed: stream error / transport cut (partial usage kept)
  Streaming --> Aborted: signal or timeout (partial usage, estimate charged)
  Completed --> [*]: model.call.completed
  Failed --> [*]: model.call.failed {class, retryable}
  Aborted --> [*]: model.call.failed {class: aborted}
  note right of Completed
    stop = paused → K1 issues a continuation call (same step);
    stop = unknown → K1 failed/internal
  end note
```

### 3.13 Producers and consumers

| Record or event | Producer | Consumers |
|---|---|---|
| `ModelEvent` stream | model adapter backend | K1 kernel (or a hand-rolled loop); K3 (tool calls); K2 (reasoning blocks to replay) |
| `model.call.requested` / `.completed` / `.failed` | the loop that called the model (producer `kernel` for native runs), owning part `model` | R2 store; T1 (GenAI spans); E1, E2 (usage by purpose); R4 (replay of recorded responses) |
| `UsageRecord`, `CostRecord` | model part (`priceCall`) | K1 guard, T3 meter (`budget.usage.consumed`); U3 (cost with provenance, P8 F31); E2 (cost-quality) |
| `CallEstimate` | model part | K1 guard, T3 reservation (`budget.reservation.made`) |
| `PriceTable`, `CapabilityTable` | operator, catalogue import, probe | compile (K7 plan bindings); K1 admission; profiles (§4) |
| Request body artifact | model part | R2 artifact store; E4 bundles; T3 factor audits (F9) |

### 3.14 Failure and recovery

| Failure | Behaviour |
|---|---|
| Missing credential, unknown dialect, spec major mismatch in the backend | Typed refusal at construction (K7 REQ-KRN-201) |
| HTTP error before the stream | `error` terminal with class, status, provider type and gateway metadata; nothing retried |
| Stream cut, malformed SSE, JSON parse failure mid-stream | `error` with class `transport` and any partial usage; K1 recovers with `retry_step` (REQ-KRN-118) |
| Abort or timeout | `aborted` with partial usage; unknown fields charged at the reservation (F6) |
| Unknown raw stop reason | `finish` with `stop: 'unknown'` and the raw value; never `end_turn` |
| Usage absent or suspect | Fields `unknown` or `suspect`; the guard keeps the estimate; `warning` event |
| No price record, or an expired one | `CostRecord.effective = unpriced`; K1 row 9 |
| Response model differs from the requested model (alias drift, gateway substitution) | Both recorded; a profile selector that keys on the model warns when they differ |
| Adapter backend throws a non-typed exception | `error` with class `unknown`, the exception class name recorded; the loop's default row applies (K1 §6.3 D) |
| Process crash mid-call | No terminal event; R3 and K1 treat the call as an interrupted step on resume (K1 REQ-KRN-131) |

### 3.15 Authority and security obligations

- **Credentials.** Credentials reach an adapter only as a `CredentialHandle` at dispatch (S4). They never appear in `ModelRequest`, events, records, request-body artifacts or error bodies. The spike's redaction step was a fixed-string replace of the key, and the secrets sweep found 0 hits. An adapter loads no OAuth or subscription login flow, and sends no client-identity headers of another product (F12; A2 §9.4 participants rule).
- **Egress.** `baseUrl` is egress-checked like any other host (S4), local endpoints included. A gateway's credentials are the gateway's, and its upstream keys never pass through Heniochos.
- **Content.** Request bodies, reasoning text and raw usage contain user and model content. They carry R1 sensitivity labels, retention classes and redaction state. Reasoning continuation data is opaque and is stored by reference with the same labels. It is never shown to the model or the user except by replaying it unchanged.
- **Escape hatch.** `providerOptions` keys must be declared knobs: no free-form passthrough, because that is how undeclared injections enter (F9).

### 3.16 Resource expectations

- Adapter overhead is negligible against model latency. Time to first text in the spike was 0.45–7.0 s across providers and arms, dominated by the provider (sheet §7). The adapter adds one canonical digest of the request body per call. Bodies were about 1–10 KB in the cells, and grow to a context window in real runs.
- With `requestBody: 'digest+artifact'` the adapter adds one artifact write per call. R2 decides deduplication: successive requests share long prefixes, so a prefix-chunked store would avoid quadratic growth (R1 F9). The cost is unmeasured (OBS-R1-001).
- Continuation data is 1–7 KB per reasoning block in the spike (F11).
- Price and capability tables are small: models.dev's whole catalogue is 6.1 MB of JSON for 232 providers, and a per-run table holds a few entries.

### 3.17 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-K4-1 | Every dialect's stop-reason and error tables are fixtures: each raw value in the table, plus one unknown value, maps to the closed set. The unknown value maps to `unknown`. | fixture-verified | C0 |
| AC-K4-2 | Recorded streams for text, tool, reasoning-plus-replay, cache pair, length, abort, 404 and 401 replay through each backend and produce identical normalized records, apart from adapter identity. | fixture-verified | C0 |
| AC-K4-3 | A provider usage object with a missing field produces `unknown`, never 0. The OpenAI `response.incomplete` zero case produces `suspect`, and the guard keeps the estimate. | fixture-verified | C0 |
| AC-K4-4 | With a price table that lacks the model, the cost is `unpriced`, and K1 admission with a cost ceiling refuses. With reported cost present, `effective.basis = reported` and `divergence` is recorded. | fixture-verified | C0 |
| AC-K4-5 | An adapter sends a request body whose digest equals the digest of the request it was given, rendered by the dialect table, with `injected: []`. | fixture-verified | C0 |
| AC-K4-6 | A replayed reasoning turn passes continuation data byte-identically on Anthropic and OpenAI. | live-executed | C0 (Anthropic), C1 (others) |
| AC-K4-7 | The backend makes exactly one HTTP attempt per `stream()` call under 429 and 5xx responses (counting fetch). | fixture-verified | C0 |
| AC-K4-8 | Live smoke on one real provider: the S-HR1-style hand-rolled loop of §3.10 gets typed usage and cost with provenance. | live-executed | C0 |
| AC-K4-9 | A spec-major upgrade of the adopted provider layer passes AC-K4-1 … AC-K4-7 before its ADR refresh is accepted. | engineered | C1 |

---

## 4. Part 2 — harness profiles (`profiles`, with I3)

### 4.1 Responsibility and boundary

- **What a profile is.** A harness profile is a **versioned set of model-conditioned harness rules**, each carrying an assumption-debt record (A3 §7 glossary). The `profiles` part owns the profile document body, the closed rule kinds, the resolution order and the compile step into a K7 overlay.
- **Who else owns what.** I3 owns the assumption-debt lifecycle: due dates, re-check experiments, retirement. E2 owns the experiments that test a rule. K2, K3 and K5 own the semantics of the knobs that rules set (compaction thresholds, tool descriptions, instruction rendering).
- **Capability data is not a profile.** Facts about a model (limits, reasoning modes, cache minimums, accepted sampling fields) live in the model part's capability record (§3.7). A profile rule is a *choice* Heniochos makes because of such facts or because of observed behaviour, and only choices carry assumption debt (F16).

### 4.2 Alternatives considered

| Option | Source | Verdict |
|---|---|---|
| Registry in code keyed by provider or `provider:model`, merged exact-over-provider (Deep Agents) | P5 F15 | Keep the key and merge order. Reject code as the carrier: rules must be data with provenance |
| Substring matching on model ids (opencode) | P4 F11 | Reject: closed selectors on the endpoint and model only (K7 §5.5 `SelectorKey`) |
| Profiles only as K7 overlays with a `when` selector | K7 §5.5 | Necessary but not enough: some rules need code to render (cache-breakpoint placement, provider-specific instruction layout) |
| Profiles only as `model/request` chain components | K7 §3.4 | Rejected alone: rules would hide inside component code, which is the unrecorded state P5 §5.2 found |
| **Data document that compiles to an overlay and may bind identified `model/request` components** | this note | **Chosen** (answers K7 open question 4: both) |

### 4.3 The profile document

```ts
// K7 envelope (apiVersion, kind, metadata, spec); K4 body. Proposed DocKind: 'HarnessProfile' (K7/U1 to add; open question 3).
interface HarnessProfileSpec {
  id: string                                         // 'claude-haiku-5-5/coding'
  appliesTo: Selector                                // K7 closed selector on model.provider / model.id; exact ids or declared families only
  extends?: Ref<'profile'>[]                         // provider profile → family profile → model profile (merge order, §4.5)
  rules: ProfileRule[]
}
interface ProfileRule {
  id: string                                         // stable within the profile; the target of debt records and experiments
  kind: RuleKind                                     // §4.4, closed
  set?: { path: Path; value: Value }[]               // knob values on components or model-part knobs, through overlay ops (K7 §5.5)
  bind?: ComponentUse[]                              // identified model/request (or K2/K3/K5) components this rule needs, by kind@digest
  requires?: CapabilityPredicate                     // e.g. { reasoning.continuity: 'opaque' }; unmet → compile refusal
  debt: AssumptionDebt                               // §4.6; required (a rule without one is refused at compile)
}
```

### 4.4 Rule kinds (closed set, `heniochos/profile-rule@1`)

| Kind | What it may set | Owner of the knob's semantics | Example (from this unit's evidence) |
|---|---|---|---|
| `prompt-layout` | System-block order and placement, mid-conversation system messages, instruction-file rendering style, reminders | K2, K5 | Use mid-conversation system messages instead of editing the top-level system on models that support them (cache economy) |
| `tool-surface` | Model-facing tool descriptions, model-facing exclusions (never a security boundary, P5 F15), schema dialect (`strict`), eager input streaming | K3 | Set `eager_input_streaming` on Anthropic client tools (the AI SDK's default, F9, made explicit) |
| `reasoning` | Mapping from harness intent (`off`, `low`, `high`) to provider effort, budget or display | K4 | gpt-5-nano cannot turn reasoning off: map `off` to effort `minimal` (capability fact, sheet §2; the mapping is a choice) |
| `caching` | Cache directives (breakpoints, TTL, key) through a bound `model/request` component | K4 | Breakpoint on the system block for prefixes of at least 512 tokens on Claude Haiku 5.5 (F10) |
| `context-window` | Context budget, compaction trigger fractions, tool-result clearing thresholds | K2 | Trigger compaction at 0.85 of the window (Deep Agents' figure, P5 F21) |
| `output-limits` | Default `maxTokens` per purpose, final-answer length guidance | K1, K4 | — |
| `sampling` | Sampling fields, only where the capability record allows them | K4 | None for Claude Haiku 5.5 (`temperature: false` in models.dev and pi, F16) |
| `quirk` | A provider workaround with a named failure it prevents | K4 | Treat `pause_turn` as a continuation, not as `end_turn` (F3) |

A rule may not touch authority, sandbox, budget, the strategy binding or the tool *set* (only its model-facing surface). Profiles sit below repository layers in K7's stack and are subject to the tighten-only rule for those fields (K7 §5.4 rule 4).

### 4.5 Resolution and compilation

1. **Select.** For the run's bound model (and, separately, for each child run's model), collect the profiles whose `appliesTo` matches: the provider profile, then the family profile, then the exact model profile, then the agent definition's explicit `profile:` reference. That is Deep Agents' exact-over-provider merge (P5 F15), made explicit. A model with no matching profile gets the empty default profile, which is recorded as such.
2. **Merge.** Merge in that order, per rule id. A later layer may override a rule only by naming its id; it cannot silently duplicate a kind and path. Conflicting `set` paths without an override are a compile error.
3. **Check.** Every rule has a debt record (§4.6) and its `requires` predicate holds against the capability record. Every `bind` resolves to an identified component (`kind@sha256`).
4. **Compile.** Each `set` becomes K7 overlay ops under the profile-overlay layer, and each `bind` becomes `add` ops on the named slot. The resolved profile gets a digest, `{ id, version, digest, appliedRules: id[] }`, which enters `ResolvedPlan.bindings.profile` and therefore the plan digest (K7 §4.3 rule 1).
5. **Explain.** `compose.explain(plan)` reports every value a profile set, with the rule id and the debt record's status (K7 §5.5 provenance).

**Answer to K7 open question 4.** Profiles are both. They are overlays for every knob a data path can reach, and they also bind identified `model/request` chain components where a rule needs code (cache-breakpoint placement, a provider-specific renderer). The profile itself is always data, so the plan digest changes exactly when a rule, its value or a bound component's digest changes.

### 4.6 The assumption-debt record (shape owned here; lifecycle owned by I3)

```ts
interface AssumptionDebt {
  assumption: string                                 // the model behaviour the rule assumes, testable in one sentence
  because: 'capability' | 'observed-behaviour' | 'vendor-guidance' | 'cost' | 'workaround'
  evidence: { kind: 'eval' | 'spike' | 'docs' | 'vendor-claim' | 'incident'; ref: string; at: Instant }[]   // ≥ 1
  recordedAt: Instant; owner: string
  recheck: {                                         // any trigger makes the debt due
    onModelChange: true                              // a new snapshot or response-model change for the selector (always on)
    onAdapterMajor?: boolean                         // the adopted provider layer's spec major changes (F12)
    afterDays?: number                               // default 90
    onEvidenceExpiry?: boolean                       // e.g. a docs page changes digest
  }
  removalTest?: { experiment: Ref<'experiment'>; metric: string; rule: 'retire-if-no-worse' | 'retire-if-better' }   // E2 runs it
  status: 'active' | 'due' | 'under-test' | 'renewed' | 'retired'
}
```

```mermaid
stateDiagram-v2
  [*] --> active: rule compiled with evidence
  active --> due: recheck trigger fires
  due --> under_test: removalTest scheduled (E2)
  due --> renewed: new evidence recorded (no test)
  under_test --> renewed: rule still needed (metric worse without it)
  under_test --> retired: rule removed in a new profile version
  renewed --> due: next trigger
  retired --> [*]
```

**Policy at bind.** A `due` rule compiles with a warning in ordinary runs. An experiment refuses to use a plan whose profile has a `due` rule as a factor level unless the experiment is the rule's removal test (with E2; K7 REQ-KRN-206 refuses unidentified plans on the same principle). Retiring a rule produces a new profile version and digest, never an in-place edit (R1 REQ-RUN-105; K7 rule 5).

### 4.7 Worked example (abridged)

```yaml
apiVersion: heniochos/v1alpha1
kind: HarnessProfile
metadata: { name: claude-haiku-5-5, version: 0.1.0 }
spec:
  id: claude-haiku-5-5/coding
  appliesTo: { all: [ { key: model.provider, eq: anthropic }, { key: model.id, eq: claude-haiku-5-5 } ] }
  extends: [ { ref: "profile:anthropic@^0" } ]
  rules:
    - id: cache-system-prefix
      kind: caching
      bind: [ { id: cache-marker, use: "@scope/model#cache.markSystem@sha256:…", slot: model/request, with: { ttl: 5m, minPrefixTokens: 512 } } ]
      requires: { cache.mode: explicit }
      debt:
        assumption: "Prefixes of 512 or more tokens on claude-haiku-5-5 are cached at a breakpoint and read back at 0.1x within 5 minutes."
        because: cost
        evidence:
          - { kind: docs,  ref: "https://platform.claude.com/docs/en/build-with-claude/prompt-caching.md", at: 2026-10-22T19:27:07Z }
          - { kind: spike, ref: "docs/design/K4_artifacts/spike-adapter-probe.md#6", at: 2026-10-22T19:38:16Z }
        recordedAt: 2026-10-22T20:10:25Z
        owner: K4
        recheck: { onModelChange: true, afterDays: 90, onEvidenceExpiry: true }
        removalTest: { experiment: { ref: "experiment:cache-off-ablation" }, metric: cost_per_solved_task, rule: retire-if-no-worse }
        status: active
```

### 4.8 Standalone-adoption story

A team that uses no composer resolves profiles directly: `resolveProfile(model, profiles, capabilities)` returns the merged rules, their knob values and the profile digest as plain data. The team applies the values to its own prompt builder and records the digest with its runs. It gets the debt records and the explain output without `compose` (K7 REQ-KRN-204: component-providing parts depend on `contracts` only).

### 4.9 Data model and ledger events

- **At plan time.** The resolved profile `{id, version, digest, appliedRules}` is in the plan bindings and the plan digest (K7 §4.3), recorded before the first model call (K7 REQ-KRN-207). It needs no event of its own.
- **Per call.** `model.call.requested` carries `profile: { digest, rules: id[] }` for the rules that affected that request. This fills A3's reserved `profile` envelope attribute (A3 REQ-ARCH-107).
- **Debt transitions.** These are I3's events (`improve.debt.*` or similar, I3 to name), not run events.

### 4.10 Producers and consumers

| Item | Producer | Consumers |
|---|---|---|
| Profile documents | authors, I3 retirements, E2 promotions (a learned change to a definition is a new version effective from the next run, K7 §5.4 rule 5) | compose (overlay compile), `profiles` resolver |
| Resolved profile and digest | `profiles` resolver at compile | K7 plan, E2 cell keys, E4 bundles, T1 span attributes |
| Debt records | rule authors | I3 manager, E2 removal tests, X-stage audits |

### 4.11 Failure and recovery

- **Compile refusals.** A rule without a debt record, a rule whose `requires` predicate fails, a bind that does not resolve, or conflicting paths: each is a typed compile refusal naming the rule (K7 `Issue` with path).
- **Resolution mismatches.** A selector that matches nothing gives the empty default profile, recorded. A response model that differs from the selected model (F3 context; alias drift) produces a warning on the call and marks the profile's debt records due.
- **Bad profile versions.** A profile version that turns out wrong is fixed by a new version. Runs keep the version they started with (K7 F6).

### 4.12 Authority and security obligations

Profiles request nothing and grant nothing. They cannot change authority, sandbox, egress, budgets or the tool set, and the compiler enforces this (§4.4). A bound component is identified code admitted by `trust` (K7 §4.4 placement rules). Debt evidence references are data and are never fetched or executed at compile time.

### 4.13 Resource expectations

Resolution and compile are pure functions over small documents (a few to tens of rules). The only per-call cost is listing applied rule ids on `model.call.requested`.

### 4.14 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-K4-10 | A rule without `debt`, with an unmet `requires`, or with an unresolved `bind` is refused at compile with the rule id in the issue path. | fixture-verified | C1 |
| AC-K4-11 | Changing one rule value changes the profile digest and the plan digest. Changing a debt record's status alone changes neither, because status is lifecycle metadata and is excluded from the digest. | fixture-verified | C1 |
| AC-K4-12 | A parent and a child on different models resolve different profiles, both recorded. | fixture-verified | C1 |
| AC-K4-13 | An experiment refuses a factor level whose profile has a `due` rule, unless it is that rule's removal test. | fixture-verified | C1 (with E2) |
| AC-K4-14 | One rule is retired through its removal test on a live model, producing a new profile version (OBS-K4-008). | live-executed | C2 (with I3) |

---

## 5. Gateways (answer to brief question 4)

**Position.** A gateway is an `EndpointConfig` with `class: 'gateway'`, reached through the dialect it exposes (F14). It is optional at every tier, and no Heniochos part depends on one.

| Gateway | Dialects exposed (docs) | What Heniochos takes from it | What Heniochos must neutralize or record |
|---|---|---|---|
| OpenRouter (hosted) | OpenAI Chat Completions (measured); Responses and Anthropic routes not examined | Reported cost per call (`usage.cost`, channel `gateway`); routed upstream (`provider` field); upstream error metadata (`provider_error_code`, `limit_source`) | `allow_fallbacks` (default `true`) and sticky routing change the upstream, and so the price and model build: record `routing` and the routed upstream on every call, and key price records by upstream (F5). The deprecated usage-include knob is inert. |
| LiteLLM (self-hosted, MIT) | OpenAI-compatible endpoint for 100+ providers | Spend per request (`x-litellm-response-cost` header) through the metadata hook; its zero-cost flag as a signal | Its retries and fallbacks (`attempted_fallbacks` in spend logs): off for budgeted or experimental runs, else recorded per attempt (`EndpointConfig.retries`) |
| agentgateway (self-hosted, AAIF/LF) | OpenAI Chat Completions, Responses, Anthropic Messages | Catalogue cost (best effort) and token usage on logs and traces; virtual keys | Catalogue precedence surprises (older imported catalogues ignored without warning): Heniochos prices from its own table and records gateway cost only as `reported` when the gateway supplies it per response |
| Portkey gateway (MIT, `npx @portkey-ai/gateway`; now branded Prisma AIRS) | Universal API (OpenAI-shaped); custom hosts for local models | Retries, fallbacks, budget limits, custom hosts | The same retry and fallback rule; the rebranding is a CONVENTIONS §10 re-check trigger before any adapter work |

**Rules.**
1. **Endpoint, not adapter.** Gateways get no adapter of their own. The OpenAI-compatible or Anthropic dialect adapter is configured with the gateway's base URL, and gateway-specific response fields are extracted through the AI SDK `metadataExtractor` hook or raw passthrough (F13; REQ-KRN-321).
2. **One retry owner.** Gateway retries and fallbacks are disabled where the gateway allows it. Where it does not, each attempt the gateway reports is recorded, and the call carries `retries: 'reported'` (K1 F7; REQ-KRN-321).
3. **Cost.** Gateway-reported cost is `reported` with channel `gateway`. Heniochos still computes its own estimate and records the divergence (§3.5).
4. **No delegation of governance.** Gateway budgets, virtual keys and guardrails are welcome as defence in depth. They never replace Heniochos's pre-call reservation (K1 REQ-KRN-113), its decision point or its ledger, because a gateway sees requests, not runs (REQ-KRN-322).
5. **Credentials.** A gateway holds upstream provider keys. Heniochos holds only the gateway credential, through S4 (REQ-KRN-316).

## 6. Local and self-hosted model runtimes (answer to brief question 5, OL-126)

**Position.** Local runtimes are endpoints with `class: 'local'`, reached through the same three dialect adapters (F15). No local runtime was run in this unit (OBS-K4-001), so the table below is docs-level.

| Runtime | Dialect routes (docs) | Path in Heniochos | Usage and cache mapping | Tier |
|---|---|---|---|---|
| Ollama | OpenAI Chat Completions and Responses (subset); Anthropic Messages (subset; usage limited to input and output tokens) | `openai-chat` or `anthropic-messages` dialect through `model-aisdk` (`@ai-sdk/openai-compatible` or `@ai-sdk/anthropic` with a base URL) | `include_usage` for chat; cache fields `unknown` | C1 live; C0 engineered |
| llama.cpp `llama-server` | OpenAI chat completions, responses, embeddings; Anthropic Messages | Same | `timings.cache_n` mapped to `cacheRead` (`derived`) through the metadata hook; reasoning via `reasoning_format` | C1 |
| vLLM | OpenAI Completions, Chat Completions, Responses; Anthropic `/v1/messages` | Same | Standard OpenAI usage fields (unverified) | C1 |
| LM Studio | OpenAI Chat Completions and Responses | Same | Standard OpenAI usage fields (unverified) | C1 |
| In-process bindings (for example the AI SDK community llama.cpp provider, macOS only) | none (in-process) | A separate in-process backend | Native counters | C2 |

**Rules for local endpoints.**
1. **Probe before use.** At bind, the adapter calls the runtime's model listing and, where available, its model-information route (Ollama `/api/show` reports thinking support). It records a `CapabilityRecord` with `source.probe`. Unknown capabilities stay `unknown`, and a profile that requires one refuses (REQ-KRN-323).
2. **Price is declared.** A local endpoint is `free` or carries an operator-declared amortized price record. A missing record is still `unpriced`, so a cost ceiling refuses rather than reading zero (F5; OL-118).
3. **Offline mode.** With `offline: true`, nothing fetches a catalogue, price page or probe over the network. Prices and capabilities come from a snapshot recorded in the plan bindings (Q-5 local-first; L5 owns the topology).
4. **Same conformance kit.** Local endpoints pass AC-K4-1 … AC-K4-7 in fixture form. The live leg is OBS-K4-001.
5. **Model identity.** The `ModelRef.snapshot` for a local model is the model file's digest where the runtime reports one, and otherwise a digest Heniochos computes or `unknown`, so that two runs on "the same" local model name are attributable (K7 F7 counter-evidence b).

---

## 7. ADR-ready adapter decision

### 7.1 ADR candidate (for X3)

- **Title.** Model plane: own the normalized contract and accounting; adopt the AI SDK provider layer as the default adapter backend.
- **Status.** Proposed by K4, 2026-10-22.
- **Context.** Heniochos needs a `ModelClient` that standalone users and the kernel share (Q-20). Its records must feed budgets, ledger, traces and evals without silent zeros (OL-118), and it needs breadth across first-party providers, gateways and local runtimes (OL-126) under the dependency floor (Q-6, Q-47). The landscape left the choice open between the AI SDK provider layer, pi-ai and an own layer (landscape §6).
- **Decision.**
  1. Heniochos owns the contract: `ModelClient`, `ModelEvent`, `StopReason@1`, `ModelErrorClass@1`, `UsageRecord`, `CostRecord`, `PriceTable`, `CapabilityRecord`, the request-body record and profiles.
  2. The default backend `model-aisdk` consumes `@ai-sdk/provider` `LanguageModelV4` from `@ai-sdk/anthropic`, `@ai-sdk/openai`, `@ai-sdk/openai-compatible` and `@openrouter/ai-sdk-provider`, through `doStream()` only. It maps from raw fields, has no dependency on the `ai` core, and pins exact versions under the 7-day floor.
  3. An own `model-wire` recorder for Anthropic Messages, OpenAI Responses and OpenAI Chat Completions is the conformance oracle and fixture source. It may become a production backend at C1 where the default loses data that matters.
  4. pi-ai is not adopted.
- **Consequences.**
  - Heniochos maintains three mapping tables (stop reasons, errors, usage) per dialect, the price and capability tables, and the conformance kit.
  - Every adopted package upgrade runs the kit. A provider-spec major is an ADR refresh.
  - Heniochos competes on accounting, governance and records, not on provider count (P7 §8; P12 L165).
- **Refresh conditions.**
  - The AI SDK ships `LanguageModelV5`, or changes `finishReason.raw`, `usage.raw` or `providerMetadata` semantics.
  - A provider package starts retrying, caching or injecting request content by default.
  - The AI SDK's licence or governance changes.
  - pi-ai removes default injection and OAuth impersonation and adds an unpriced state.
  - A local runtime or gateway becomes a C0 requirement.
  - The OTel GenAI usage attributes change at a new pin.

### 7.2 Scorecard against the brief's criteria (evidence in §2)

| Criterion | AI SDK provider layer | pi-ai | Own thin layer |
|---|---|---|---|
| Event normalization | Typed parts; raw beside normalized; lossy unified finish and zero-filled usage, recoverable from raw (F1, F3, F4) | Message-centric; refusal folded into `error`; zero-filled usage; unknown stop throws (F3, F4) | Whatever Heniochos writes; full raw (F1) |
| Reasoning blocks and replay | Carried in provider metadata; replay accepted on 3 providers; the compat path drops OpenRouter reasoning details (F11) | Carried in `thinkingSignature`; replay accepted (F11) | Carried; replay accepted (F11) |
| Caching | Caller places markers; read and write split reported (F10) | Writes caches by default; split reported (F9, F10) | Caller places markers (F10) |
| Cost metadata | None, except OpenRouter's provider; Heniochos adds cost (F5) | Catalogue cost, no unpriced state, ignores reported cost (F5) | Reported cost where the provider sends it (F5) |
| Errors and retries | Typed `APICallError` with retryability; no retries at this layer (F7, F8) | Status inside a string; no retries by default; abortable helper (F7, F8) | As written (F8) |
| Aborts | Usage lost (one provider emits `finish: error` instead of throwing) (F6) | Partial usage on Anthropic, zero elsewhere (F6) | Can keep partial usage (F6) |
| Injected request content | `eager_input_streaming` on tools only (F9) | Betas, placeholder tool, effort message, cache breakpoints (F9) | None (F9) |
| Breadth | About 40 first-party providers plus community and generic OpenAI-compatible (F13) | About 45 providers, compat flags (F13) | Three dialects (F13) |
| Maintenance and dependencies | Small dependency set; Apache-2.0; very frequent releases; spec major every 5–7 months (F12) | Large SDK fan-out past the floor; MIT; 1.0 three weeks old; OAuth impersonation path (F12) | No third-party churn; Heniochos carries the tail (F13) |

## 8. Ledger events and taxonomy alignment

| R1 family | Kind | Owner / producer | Payload (additions in **bold**) | Durability / retention |
|---|---|---|---|---|
| 4 Model | `model.call.requested` | `model` / the loop (producer `kernel` for native runs; a hand-rolled loop's own producer otherwise) | `callId`, `attempt`, `purpose`, `model` (ModelRef), **`endpoint` {class, product, dialect}**, **`adapter` (identity and digest)**, **`request` {digest, ref, injected}**, **`estimate` (CallEstimate)**, **`profile` {digest, rules}** | dur / eval |
| 4 | `model.call.completed` | same | **`stop`**, **`rawStop`**, `stopDetail?`, **`responseModel`**, **`routedUpstream?`**, `usage` (UsageRecord), **`cost` (CostRecord)**, response by reference (R1 F25), **`reasoning` {count, continuation refs}**, `toolCalls` count | dur / eval |
| 4 | `model.call.failed` | same | **`error` (ModelError: class, retryable, retryAfterMs, status, providerType, gateway)**, partial `usage`, `cost`; class `aborted` for aborts | dur / eval |
| 16 Deltas | `model.call.delta` | same | text, reasoning and tool-input deltas | eph / none |
| 7 Budget (T3) | `budget.reservation.made`, `budget.usage.consumed` | `budget` | consumes `estimate`, `usage`, `cost` with their provenance (K1 §5.5) | dur / audit |

- **No new kind.** Aborts are `model.call.failed` with class `aborted`, and pauses are `model.call.completed` with stop `paused` (F17).
- **Price table and capability snapshot.** These are plan bindings (K7 `ResolvedPlan.bindings`), recorded by digest before the first model call. R2 decides whether they ride on `ledger.run.created` or `compose.plan.bound` (FND-K7-017).
- **Projections.**
  - P-span (T1): `gen_ai.usage.*` from `UsageRecord` (F18), cost under a Heniochos namespace (P1 REQ-POS-113), `gen_ai.response.finish_reasons` from `rawStop`.
  - P-eval (E1, E2): usage and cost by purpose, profile digest, adapter identity.
  - P-replay (R4): recorded responses by reference, with reasoning continuation refs. R3 and R4 decide whether replay re-calls the model (A3 open question 5).

## 9. Theses touched

| Thesis | Verdict from K4 | Why |
|---|---|---|
| T1 one logical ledger | **supports** | One usage and cost record with provenance feeds the guard, the meter, spans and evals, and needs no new event kind (F17, F18) |
| T3 harness as an experimental factor | **supports, with a condition** | Adapters change prompt bytes and cost without appearing in the definition (F9). The factor is attributable only if the request digest and adapter identity are recorded (REQ-KRN-312) |
| T5 profiles and assumption debt | **supports the need; mechanism untested** | Market profiles carry no provenance (F16). The debt schema is specified here; whether retirement by experiment pays off is OBS-K4-008 |
| T7 library of parts | **supports** | The model part adopts with no ledger or kernel (§3.10). Adopting a provider layer instead of a framework is the "import libraries, not frameworks" pattern (A3 F10) |
| T8 integration as moat | **neutral** | Breadth is adopted, not built. The differentiator is accounting and records, which no candidate provides (F5) |
| T9 TS-first is viable for systems layers | **supports** | Every candidate and every dialect is TypeScript-native; nothing in the model plane needs a native helper |
| T10 a small live core is feasible first | **supports** | C0 needs one backend, three dialect tables and one live provider leg (§10) |

## 10. Tier hypothesis and build round

- **C0 (build round 1).**
  - The contract types in `contracts`: events, vocabularies, records.
  - `model-aisdk` for Anthropic Messages and OpenAI Responses, plus the generic OpenAI-compatible dialect (fixture-verified), and the `model-wire` recorder as test instrument.
  - Usage normalization rules, `priceCall` with a hand-maintained price table, the default estimator, capability records from a catalogue snapshot.
  - The request digest; no gateway; the empty default profile recorded by digest.
  - Live leg AC-K4-8 on one provider.
- **C1.** Profile documents, rule kinds and debt records (meta-plan §5 row 25); OpenRouter and other gateways; local endpoints live (OBS-K4-001); Gemini dialect; `model-wire` as an optional production backend; catalogue import with refresh.
- **C2.** The debt manager and removal tests (I3, with E2); in-process local bindings; community adapters (pi-ai or others) through the same kit.

---

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | Adopt the AI SDK provider layer, adopt pi-ai, or own a thin normalized layer? Decide on evidence | §1 item 1, §3.2, §7, F1–F13, F19; spike sheet | answered (own the contract; adopt the AI SDK provider layer as the default backend; own wire recorder as oracle; pi-ai not adopted) |
| 2 | Normalized model event types and usage and cost records that the ledger and T3 consume | §3.4, §3.5, §3.6, §8, F17, F18 | answered |
| 3 | Per-model harness profiles (prompt layout, tool surface, compaction policy, quirks) and their assumption-debt metadata (with I3) | §4, F16 | answered for schema, resolution and debt shape; the lifecycle and its value are I3's and untested (OBS-K4-008) |
| 4 | Where optional gateways fit (Portkey, LiteLLM, agentgateway, OpenRouter) | §5, F14, F5 | answered (OpenRouter measured; the others docs-only, OBS-K4-007) |
| 5 | Local or self-hosted runtimes (Ollama, llama.cpp, vLLM) for local-first and offline use, and their adapter path (OL-126) | §6, F15 | partial: the path and rules are specified from official docs; no runtime was run here, because binaries and wheels were unreachable from this VM (OBS-K4-001) |

## What I did not examine

- **Local runtimes, live.** Ollama, llama.cpp's server, vLLM and LM Studio were read in official docs only. Release downloads from GitHub returned 403 through the VM proxy, PyPI has no `llama-cpp-python` wheel, and the vLLM wheel download stalled. Disposition: observation obligation OBS-K4-001 (K4 follow-up or L5/L7).
- **Mid-tier and frontier models.** Only the cheapest tier per provider was run, so model-bound thinking blocks and the history-editing check on newer Anthropic models are unobserved. Disposition: OBS-K4-002. A frontier run needs coordinator approval (CONVENTIONS §9.4), and none was requested because no criterion needed it.
- **Gemini dialect** (`@ai-sdk/google`, thought signatures). Disposition: OBS-K4-003.
- **Gateways other than OpenRouter, live.** LiteLLM, agentgateway and Portkey's gateway were read in docs and registry metadata only. Forge metadata and licence files for `BerriAI/litellm`, `Portkey-AI/gateway`, `agentgateway/agentgateway`, `ollama/ollama`, `ggml-org/llama.cpp`, `vllm-project/vllm` and `sst/models.dev` were not reachable: `gh api` access is not enabled for these repositories in this session, and github.com returned 403 through the proxy. LiteLLM's `enterprise/` licence boundary (landscape §2 row L1) was therefore not re-checked. Disposition: OBS-K4-007, plus a licence-boundary check by whichever unit integrates a gateway at C1.
- **AI SDK paths not used.** The `ai` core (`streamText`, its telemetry), `@ai-sdk/gateway` (the Vercel AI Gateway) and the AI SDK error object's `responseBody` and `data` fields, which the probe did not record (F8 counter-evidence). Disposition: out of scope (the decision excludes the core), and fixture work for L7.
- **pi-ai beyond the cited lines.** The OAuth flows, the dynamic model store, telemetry and the remaining providers. Disposition: out of scope (not adopted).
- **Structured outputs** (`response_format`, `output_config.format`) and **token-counting endpoints** (for the estimator). Disposition: deferred to K1 and K3 fixtures (final-output validation) and to T3 (estimator method).
- **Billing truth for Anthropic and OpenAI** (the Admin and usage APIs need admin credentials, which the program does not hold). Disposition: OBS-K4-004 and OBS-K4-005 (T3).
- **Batch, embeddings, images and realtime APIs.** Disposition: out of scope for the model plane's C0 (text generation); a later unit.

## Open questions

No operator ruling is required. No §Q row is proposed. Each question names its resolver.

1. **K1: two stop reasons without a handling row.** `paused` (Anthropic `pause_turn`) should become a continuation call inside the same step, never a turn end. `compaction` should hand over to K2's overflow path, or map to `unknown` when provider compaction is off. K1 also adopts `ModelErrorClass@1` as the type of `RetryPolicy.retryable`, with `quota_exhausted` non-retryable (§3.4).
2. **T3: estimator and accounting policy.** Choose the input-count method (provider count API, local tokenizer or heuristic) and its declared error bound. Confirm that suspect zeros and aborted calls keep the reservation (§3.5, §3.6). Decide whether `priceCall` lives in `model` (K4's proposal, so that standalone users get cost) or in `budget`.
3. **K7 and U1: profile document kind and the request chain.** Add `HarnessProfile` to `DocKind` (K7 envelope, K4 body). Confirm that the `model/request` chain slot carries cache markers and profile renderers (§4.5, F10). Exclude debt status from the profile digest (AC-K4-11).
4. **R2: request-body and continuation storage.** Choose the store for the per-call request-body artifact (prefix chunking to avoid quadratic growth), the payload caps for raw usage, and the retention classes for reasoning continuation data. Decide where the price-table and capability-snapshot digests ride (with FND-K7-017).
5. **I3: debt lifecycle.** Name the events for debt transitions, set the default re-check period (90 days proposed) and the `due` policy outside experiments (§4.6).
6. **E2: factor rules.** Add adapter identity, request digest and profile digest to cell keys or attributes, and refuse factor levels with `due` profile rules except in the rule's own removal test (§4.6; with K7 open question 12).
7. **S4: credentials and egress for endpoints.** The `CredentialHandle` shape. Egress checks for every `baseUrl`, local endpoints included. Gateway credential custody (§3.15, §5 rule 5).
8. **T1: export.** Export cost under a Heniochos namespace beside `gen_ai.usage.*`, and map `StopReason` and `rawStop` to `gen_ai.response.finish_reasons` (F18).
9. **L3: dependency policy for the adopted provider packages.** The AI SDK releases provider patches almost daily, so the 7-day floor makes Heniochos lag by at least a week. Enforcing the floor for transitive dependencies needed `npm install --before` here (sheet §2); L3's pnpm `minimumReleaseAge` (REQ-PLAT-105) should be confirmed to cover transitive resolution.
10. **H1: hosted participants' usage.** Participant-reported usage maps into `UsageRecord` with channel `participant` and accumulation per protocol (P8 REQ-POS-1003). H1 confirms the per-adapter accumulation rules.
11. **L5: offline snapshots.** How offline price and capability snapshots are produced and distributed, and how local endpoints are discovered (§6 rules 1 and 3).
12. **K2: context seam (K1 open question 6).** K2 consumes the capability record's limits and the profile's `context-window` and `prompt-layout` rules. Both `context_overflow` (error) and `context_window_exceeded` (stop) route to its reactive path.
13. **X3: record the ADR** in §7.1 with its refresh conditions.
14. **E1 and E4: judge pinning (E1 open question 5).** A judge pin is `ModelRef` with snapshot, plus adapter identity and digest, profile digest and request parameters. Judge usage carries purpose `judge` and is never charged to the subject (K1 REQ-KRN-133).
15. **X5: Portkey re-check.** Portkey's documentation now brands it "Prisma AIRS AI Gateway". This is an announced change-of-ownership signal and a CONVENTIONS §10 re-check trigger before any Portkey integration.

## Spec requirements emitted

Proposed, within the allocation REQ-KRN-300 … REQ-KRN-399. 34 ids are used (REQ-KRN-300 … REQ-KRN-333), and REQ-KRN-334 … REQ-KRN-399 are unused.

**The model part (§3)**
- REQ-KRN-300 — The `model` part exposes `ModelClient` (`capabilities`, `estimate`, `stream`), whose stream yields events from the closed 13-kind `ModelEvent` union and ends with exactly one terminal event (`finish`, `error` or `aborted`) carrying a `UsageRecord` and a `CostRecord` · fixture-verified · C0 · F1, F17
- REQ-KRN-301 — Stop reasons are mapped per dialect from the provider's raw value into the closed, versioned set `heniochos/stop@1` (11 values), the raw value is always recorded, and a raw value not in the dialect table maps to `unknown`, never to `end_turn` · fixture-verified · C0 · F3
- REQ-KRN-302 — Model errors are classified into the closed, versioned set `heniochos/model-error@1` (14 classes) from HTTP status, provider error type and gateway metadata together, never from status alone, and each error records `retryable`, `retryAfterMs`, status, provider type, gateway metadata and a redacted body reference · fixture-verified · C0 · F8
- REQ-KRN-303 — The model part and its backends make exactly one HTTP attempt per `stream()` call by default. Any backend, SDK or gateway that retries internally is switched off, or reports every attempt as a recorded attempt, and retry decisions belong to K1's policy · fixture-verified · C0 · F7
- REQ-KRN-304 — Every usage field is a value or `unknown`, with a per-field provenance (`reported`, `derived`, `estimated`, `unavailable`), a channel (`provider`, `gateway`, `participant`, `estimator`), an accumulation rule and the provider's raw usage, and a reported zero that contradicts the call's own output or stop reason is marked `suspect` · fixture-verified · C0 · F4
- REQ-KRN-305 — Usage semantics follow the pinned OTel GenAI conventions (input total includes cache reads and writes; reasoning is a subset of output), each dialect's mapping is computed from raw usage and is a conformance fixture, and absence means zero only where the dialect table says so · fixture-verified · C0 · F4, F18
- REQ-KRN-306 — Each call's `CostRecord` keeps provider- or gateway-reported cost when present as the effective cost, keeps the price-table estimate beside it with their divergence, and is `unpriced` (with a reason) when no valid price record applies, or `free` only when declared, never zero by default · fixture-verified · C0 · F5
- REQ-KRN-307 — Prices are content-addressed `PriceRecord` data keyed by endpoint, model and routed upstream, with request-wide tiers, cache-write TTL rates, modifiers (geography, service tier, speed, batch), source and validity. An expired record yields `unpriced/price_expired`, never the stale rate · fixture-verified · C0 · F5, F10
- REQ-KRN-308 — `estimate(req)` returns input tokens with method and declared error bound, the output cap, and a cost upper bound priced at the highest reachable tier and rate, or an explicit unpriced or free state, for K1's pre-call reservation · fixture-verified · C0 · F5, F6
- REQ-KRN-309 — An aborted, timed-out or cut stream ends with a terminal event that keeps every usage field the provider sent before the interruption, and the budget charges the reservation estimate for unknown or suspect fields instead of releasing it · fixture-verified · C0 · F4, F6
- REQ-KRN-310 — Reasoning blocks carry text (full, summary or empty), a visibility value and opaque continuation data stored by artifact reference, and a replayed reasoning turn sends the continuation data byte-identical to what the provider returned · live-executed (Anthropic) · C0 (Anthropic), C1 (other dialects) · F11
- REQ-KRN-311 — A tool call is emitted only when complete, with its arguments as the exact JSON string and a parse result that is either an object or a typed `malformed` value, and a call from a length-truncated response is identifiable from the terminal stop reason · fixture-verified · C0 · F2, F3
- REQ-KRN-312 — Every model call records a canonical digest (and, by policy, an artifact reference) of the request body actually sent, plus a declared list of content the adapter added. An adapter adds nothing that is not a declared knob or profile rule, and `providerOptions` keys must be declared knobs · fixture-verified · C0 · F9

**Adapter backends and conformance (§3.8, §7)**
- REQ-KRN-313 — The default adapter backend consumes the AI SDK provider layer (`LanguageModelV4`) through `doStream()` only, maps from `finishReason.raw`, `usage.raw` and `providerMetadata`, depends on no `ai` core package, pins exact versions under the 7-day floor, and supports one provider-spec major at a time, a major upgrade being an ADR refresh · engineered · C0 · F12, F19
- REQ-KRN-314 — An own wire recorder for Anthropic Messages, OpenAI Responses and OpenAI-compatible Chat Completions records conformance fixtures and cross-checks every backend's mapping tables. It is a test instrument at C0 and may become a production backend at C1 · fixture-verified · C0 · F13, F19
- REQ-KRN-315 — A model conformance kit replays recorded streams for text, tool call, reasoning with replay, cache pair, length stop, abort, 404, 401, 429 and 5xx through every backend and endpoint class, asserts identical normalized records and a single HTTP attempt, and runs on every adopted-package upgrade · fixture-verified · C0 · F3, F6, F7, F12
- REQ-KRN-316 — Adapters receive credentials only as an injected credential handle at dispatch. Credentials never appear in requests, events, records, artifacts or error bodies. No adapter loads an OAuth or subscription login flow or sends another product's client-identity headers · fixture-verified · C0 · F12
- REQ-KRN-317 — Every call records its model reference (endpoint, requested model, snapshot where exposed), the endpoint class, product and dialect, the adapter identity and digest, the response model reported by the provider, and the routed upstream reported by a gateway · fixture-verified · C0 · F5, F14
- REQ-KRN-318 — The model part is adoptable by any application without the ledger, kernel or composer (an in-memory sink suffices) and passes the K7 kit's S2 and S6 stages with a hand-rolled loop · fixture-verified (S2), live-executed (S6) · C0 · F1, F2
- REQ-KRN-319 — Model calls are recorded with R1 family 4 kinds (`model.call.requested`, `.completed`, `.failed`, aborts as `failed` with class `aborted`) and family 16 deltas, with the payload fields of §8 and no new event kind · engineered · C0 · F17
- REQ-KRN-320 — Cache markers are placed only by cache directives that a profile's `model/request` component emits, adapters send no cache markers by default, and usage and cost keep cache reads, writes and their TTL class separate · fixture-verified · C0 (accounting), C1 (profile directives) · F9, F10

**Gateways and local runtimes (§5, §6)**
- REQ-KRN-321 — Gateways are endpoints reached through the dialect adapters, with gateway-specific response fields (cost, routed upstream, error metadata) extracted through a metadata hook or raw passthrough, routing knobs recorded verbatim on every call, and gateway retries and fallbacks off or reported per attempt · fixture-verified · C1 · F13, F14
- REQ-KRN-322 — No Heniochos part requires a gateway, and gateway budgets, keys and guardrails never replace the pre-call reservation, the decision point or the run ledger · engineered · C1 · F14
- REQ-KRN-323 — Local runtimes (Ollama, llama.cpp server, vLLM, LM Studio) are `local` endpoints reached through the OpenAI-compatible or Anthropic dialect adapters, with a capability probe at bind, an explicit `free` or declared price, runtime-specific usage mapped through the metadata hook, and the model file's digest recorded as the snapshot where the runtime reports one · fixture-verified · C1 (live: OBS-K4-001) · F13, F15

**Harness profiles (§4)**
- REQ-KRN-324 — A harness profile is a versioned data document (proposed kind `HarnessProfile`) whose rules compile to K7 overlay operations and may bind identified `model/request` (or K2, K3, K5) components, and the resolved profile's id, version, digest and applied rule ids are part of the plan digest and are listed on each `model.call.requested` · fixture-verified · C1 · F16
- REQ-KRN-325 — Every profile rule carries an assumption-debt record (assumption, reason, at least one evidence item with a stamp, owner, re-check triggers including model change, optional removal test, status). A rule without one is refused at compile time, and retiring a rule produces a new profile version · fixture-verified · C1 · F16
- REQ-KRN-326 — Profile rules belong to a closed set of kinds (`prompt-layout`, `tool-surface`, `reasoning`, `caching`, `context-window`, `output-limits`, `sampling`, `quirk`) and can never change authority, sandbox, egress, budgets, the strategy binding or the tool set · fixture-verified · C1 · F16
- REQ-KRN-327 — Profiles resolve per run and per child run in the order provider, family, exact model, explicit reference. A later layer overrides only by naming a rule id, conflicting paths are a compile error, and `explain` reports each value with its rule and debt status · fixture-verified · C1 · F16
- REQ-KRN-328 — Model capability records (limits, tool support, reasoning modes and continuity, cache mode and minimum, accepted sampling fields, reported usage fields) come from catalogues, probes or declarations with their source. Unknown stays unknown, and a request or profile needing an unsupported capability is refused with the capability named, never silently downgraded · fixture-verified · C0 · F11, F16

**Cross-cutting**
- REQ-KRN-329 — Every model-part and profile knob has an effect test, and a provider or adapter setting shown to have no observable effect (for example OpenRouter's deprecated usage-include flag) is not exposed as a knob · fixture-verified · C0 · F14 (sheet §8)
- REQ-KRN-330 — In offline mode the model part fetches no catalogue, price page or probe over the network, and prices and capabilities come from snapshots recorded in the plan bindings · fixture-verified · C1 · F15
- REQ-KRN-331 — Every model call carries K1's purpose tag through to its usage and cost records, so that judge, compaction, validation and retry spend is separable and judge spend is never charged to the subject · fixture-verified · C0 · F17
- REQ-KRN-332 — The digests of the price table and capability snapshot a run uses are recorded before its first model call, and a run keeps them for its lifetime · fixture-verified · C0 · F5, F16
- REQ-KRN-333 — C0 live acceptance: a hand-rolled loop on one real provider receives typed usage and cost with provenance (AC-K4-8), and a reasoning-plus-tool turn on Anthropic replays with byte-identical continuation data (AC-K4-6) · live-executed · C0 · F2, F11

## Proposed register entries

CSV fragments for the coordinator to merge. Headers match the register files.

**sources.csv** (new sources only; the three code pins are existing A2 manifest rows PIN-005, PIN-021 and PIN-071)

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-K4-001,https://platform.claude.com/docs/en/about-claude/pricing.md,Pricing,Anthropic,2026-10-22T19:27:07Z,page as fetched; sha256 prefix 88ae8282a9d5e48b,official-docs,"List prices used for the spike pre-flight and estimates (Claude Haiku 5.5 rows, cache multipliers, inference_geo multiplier); prices change without versioning"
SRC-K4-002,https://platform.claude.com/docs/en/build-with-claude/prompt-caching.md,Prompt caching,Anthropic,2026-10-22T19:27:07Z,page as fetched; sha256 prefix 871b4fce112af343,official-docs,Minimum cacheable prefix per model and cache behaviour with thinking; only the cited lines relied on
SRC-K4-003,https://developers.openai.com/api/docs/pricing,Pricing,OpenAI,2026-10-22T19:27:19Z,page as fetched; sha256 prefix 4a38cbb0ed70d76f,official-docs,"gpt-5-nano standard-tier rates read from the page's embedded table; batch and flex rows not used"
SRC-K4-004,https://openrouter.ai/api/v1/models,Models API,OpenRouter,2026-10-22T19:27:19Z,response as fetched; sha256 prefix 108fd0607d2196ee,official-docs,Used to choose an open-weight model with tools and reasoning; listing changes continuously
SRC-K4-005,https://openrouter.ai/api/v1/models/deepseek/deepseek-v4-flash/endpoints,Model endpoints (deepseek/deepseek-v4-flash),OpenRouter,2026-10-22T19:27:46Z,response as fetched; sha256 prefix fa4ccc28d87f9730,official-docs,Per-endpoint prices for the pre-flight; endpoint status changes continuously
SRC-K4-006,https://openrouter.ai/docs/use-cases/usage-accounting,Usage Accounting,OpenRouter,2026-10-22T19:53:42Z,page as fetched; sha256 prefix 22da2a2c4cfff8cf,official-docs,Usage always included; usage-include parameter deprecated and inert
SRC-K4-007,https://openrouter.ai/docs/features/provider-routing,Provider Routing,OpenRouter,2026-10-22T19:53:43Z,page as fetched; sha256 prefix f4c18b1328acab82,official-docs,order and allow_fallbacks semantics; only the cited fields relied on
SRC-K4-008,https://openrouter.ai/docs/use-cases/reasoning-tokens,Reasoning Tokens,OpenRouter,2026-10-22T19:53:43Z,page as fetched; sha256 prefix 86d31c7bea327681,official-docs,reasoning_details preservation rule
SRC-K4-009,https://openrouter.ai/docs/features/prompt-caching,Prompt Caching,OpenRouter,2026-10-22T19:53:44Z,page as fetched; sha256 prefix 0deb2ff84dcc53a4,official-docs,Automatic caching and provider sticky routing
SRC-K4-010,https://openrouter.ai/api/v1/key,Key information API (usage totals),OpenRouter,2026-10-22T19:50:04Z,response read without printing the key; usage_daily 0.005563,official-docs,"Account-level usage for the UTC day; attributes all calls on this key that day to K4 (no other unit known to use it)"
SRC-K4-011,https://docs.litellm.ai/docs/simple_proxy,LiteLLM AI Gateway,LiteLLM (BerriAI),2026-10-22T19:53:40Z,page as fetched; sha256 prefix f6046d1555f7683b,vendor-claim,Self-description of the gateway; not run
SRC-K4-012,https://docs.litellm.ai/docs/proxy/cost_tracking,Spend Tracking,LiteLLM (BerriAI),2026-10-22T19:53:40Z,page as fetched; sha256 prefix 37dc9e68ddfe341e,official-docs,x-litellm-response-cost header and zero-cost flag; not run
SRC-K4-013,https://pypi.org/pypi/litellm/json,litellm (PyPI metadata),Python Package Index,2026-10-22T19:54:54Z,version 1.106.2 (uploaded 2026-10-21T10:44:22Z); licence expression MIT,official-docs,Registry metadata only; the enterprise/ licence boundary was not re-checked
SRC-K4-014,https://portkey.ai/docs/product/ai-gateway,AI Gateway,Portkey (Prisma AIRS AI Gateway),2026-10-22T19:53:41Z,page last modified 2026-08-06; sha256 prefix b10a4c43cfba2cc1,vendor-claim,Feature list and open-source gateway command; rebranding noted; repository page 403 through the VM proxy
SRC-K4-015,npm:@portkey-ai/gateway,@portkey-ai/gateway (npm metadata),npm registry,2026-10-22T19:54:39Z,version 1.15.2; licence MIT; modified 2026-01-12,official-docs,Registry metadata only; code not read
SRC-K4-016,https://agentgateway.dev/docs/,agentgateway documentation,agentgateway (LF Projects),2026-10-22T19:53:42Z,page as fetched; sha256 prefix 60758df196ff1005,vendor-claim,Agentic AI Foundation membership notice; not run
SRC-K4-017,https://agentgateway.dev/docs/standalone/latest/llms.txt,agentgateway standalone docs index,agentgateway (LF Projects),2026-10-22T19:54:51Z,index for version 1.6.x (latest); sha256 prefix 2ebcee85a129e063,official-docs,API-type list (Chat completions; Responses; Messages) and cost-control pages
SRC-K4-018,https://agentgateway.dev/docs/standalone/latest/documentation/llm/cost-controls/costs.md,Model costs,agentgateway (LF Projects),2026-10-22T19:55:05Z,page as fetched; sha256 prefix e2d3f678c7225d4d,official-docs,Catalogue pricing best effort; older imported catalogues ignored without warning
SRC-K4-019,https://docs.ollama.com/api/openai-compatibility,OpenAI compatibility,Ollama,2026-10-22T19:54:52Z,page as fetched; sha256 prefix 60e9f8b8ac57bddf,official-docs,Supported subset as documented; not run (OBS-K4-001)
SRC-K4-020,https://docs.ollama.com/api/anthropic-compatibility,Anthropic compatibility,Ollama,2026-10-22T19:54:53Z,page as fetched; sha256 prefix 063b71deb4f23c56,official-docs,Supported subset as documented; usage limited to input and output tokens; not run
SRC-K4-021,https://raw.githubusercontent.com/ggml-org/llama.cpp/master/tools/server/README.md,LLaMA.cpp HTTP Server README,ggml-org,2026-10-22T19:54:53Z,default branch (master) at fetch time; sha256 prefix ff08ea4e2f248692; not pinned to a commit,official-docs,"Unpinned default-branch README; forge metadata unreachable in this session; a later unit should pin a commit"
SRC-K4-022,https://docs.vllm.ai/en/latest/serving/online_serving/,Online serving (OpenAI-compatible server),vLLM project,2026-10-22T19:55:06Z,"latest docs at fetch time; sha256 prefix bcaad6a37c68eecb (reached via the redirect from serving/openai_compatible_server.html)",official-docs,Supported API list; not run
SRC-K4-023,https://lmstudio.ai/docs/developer/openai-compat,OpenAI Compatibility Endpoints,LM Studio,2026-10-22T19:54:54Z,page as fetched; sha256 prefix 082a38eb2a7cbeeb,official-docs,Endpoint table; not run
SRC-K4-024,https://models.dev/api.json,models.dev catalogue,models.dev (sst),2026-10-22T19:54:54Z,"response as fetched (6,056,896 bytes; 232 providers); sha256 prefix e53f98262797f197",official-docs,"Catalogue values are community-maintained; used for field shapes and the claude-haiku-5-5 entry only"
SRC-K4-025,npm:@ai-sdk/provider@4.0.28,@ai-sdk/provider,Vercel,2026-10-22T19:34:53Z,dist.shasum a4c1ccdc953aa8f18045afc1d0a7fdf2c5ec6876 (published 2026-10-15T18:11:34Z),inspected-code,"Installed for the spike; the note cites code at vercel/ai@bc1a2e9879ce (4.0.31), three patches newer"
SRC-K4-026,npm:@ai-sdk/anthropic@4.0.81,@ai-sdk/anthropic,Vercel,2026-10-22T19:34:53Z,dist.shasum c5d0de5d1bee16e1ca9e3741689dfbb269ac7025 (published 2026-10-15T18:11:11Z),measured-spike,Installed for the spike; type declarations read for option names only
SRC-K4-027,npm:@ai-sdk/openai@4.0.95,@ai-sdk/openai,Vercel,2026-10-22T19:34:53Z,dist.shasum 6cc9b8fb68475a99d05428b46263675fc4bb63ea (published 2026-10-15T18:12:27Z),measured-spike,Installed for the spike (Responses API model)
SRC-K4-028,npm:@ai-sdk/openai-compatible@3.0.70,@ai-sdk/openai-compatible,Vercel,2026-10-22T19:34:53Z,dist.shasum f3174f29e0346be4d592d4c36e5e727c0f6f50b7 (published 2026-10-15T18:10:15Z),measured-spike,Installed for the spike against OpenRouter
SRC-K4-029,npm:@openrouter/ai-sdk-provider@3.1.0,@openrouter/ai-sdk-provider,OpenRouter,2026-10-22T19:34:53Z,dist.shasum 67afdd5c797e5365633f78085348cf1dac2b501f (published 2026-09-19T08:32:01Z),measured-spike,"Installed for the spike; type declarations read for settings (usage include, provider routing, usage accounting)"
SRC-K4-030,npm:@earendil-works/pi-ai@1.3.0,@earendil-works/pi-ai,Earendil Works,2026-10-22T19:34:53Z,dist.shasum fe720249f828642bcb66b5b6a0e49c1e5f2f8954 (published 2026-10-15T19:11:07Z),measured-spike,"Installed for the spike; the note cites code at earendil-works/pi@22dc6c26f3c5 (1.3.0 + 59 commits), checked against tag v1.3.0 where files changed"
SRC-K4-031,npm:ai@7.0.142,ai,Vercel,2026-10-22T19:34:53Z,dist.shasum 7f917d8ff4df503425648fbf852bdef899aa4e91 (published 2026-10-15T18:11:40Z),measured-spike,Installed only as the OpenRouter provider's peer dependency; not on the call path
SRC-K4-032,npm registry time metadata (ai; @ai-sdk/provider; @ai-sdk/anthropic; @ai-sdk/openai; @earendil-works/pi-ai; @openrouter/ai-sdk-provider),Release histories,npm registry,2026-10-22T19:57:38Z,npm view <pkg> time --json at the stamp,local-measurement,Counts all release lines (ai v6 and v7 together); cadence only
SRC-K4-033,docs/design/K4_artifacts/spike-adapter-probe.md,K4 adapter-probe measurement sheet,Heniochos K4,2026-10-22T19:53:40Z,spike tree spikes/K4-adapter-probe/ (uncommitted WIP at writing); lockfile sha256 959258f7337a9691a281fd244a877cbeaf7e007d9f4aeaf956d0d4fe15d75784,measured-spike,"Cheapest tier per provider; N=3; single models; billing truth for OpenRouter only"
```

**findings.csv**

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-K4-001,K4,major,"AI SDK provider layer keeps raw beside normalized (finish raw, usage raw, provider metadata); pi-ai normalizes into a message with computed cost; an own layer keeps everything but re-implements dialects",open,Lossless normalization needs raw values kept,"K4 contract; REQ-KRN-300, REQ-KRN-313",docs/design/K4_model_plane.md#F1
FND-K4-002,K4,info,"On three providers (claude-haiku-5-5, gpt-5-nano, deepseek-v4-flash via OpenRouter) all candidates completed text, tool, reasoning-with-replay, cache and length cells; happy-path fidelity does not discriminate",open,Decision rests on the margins and on maintenance,"K4 ADR §7; REQ-KRN-333",docs/design/K4_artifacts/spike-adapter-probe.md#6-raw-results
FND-K4-003,K4,major,"Stop-reason normalization is lossy in both libraries (AI SDK: refusal->content-filter, pause_turn->stop, unknown->other; pi: refusal->error, pause_turn->stop, unknown throws); Heniochos maps from raw into a closed versioned set",open,"K1 needs refusal and never-end-turn-on-unknown (K1 §6.3 rows 4-5)","K4 §3.4; REQ-KRN-301; K1 open question 5",docs/design/K4_model_plane.md#F3
FND-K4-004,K4,major,"Usage conflates zero and unknown in every library path; OpenAI reported 0/0 usage on response.incomplete for a truncated call; every candidate passed the zeros through",open,Typed unknown and suspect flag required (OL-118),"K4 §3.5; REQ-KRN-304, REQ-KRN-309; T3; OBS-K4-004",docs/design/K4_model_plane.md#F4
FND-K4-005,K4,major,"Cost: none in AI SDK usage; pi-ai catalogue cost with no unpriced state; OpenRouter reports cost on every response but two of four adapter paths drop or replace it; pi estimate +1.1% when routed to a differently priced upstream",open,Heniochos owns cost and price records; reported wins; unpriced explicit,"K4 §3.5-3.6; REQ-KRN-306, REQ-KRN-307; T3",docs/design/K4_model_plane.md#F5
FND-K4-006,K4,major,"Aborted streams lose usage in most adapter paths (AbortError without usage; OpenRouter provider emits finish error with empty usage; pi keeps partial on Anthropic, zero elsewhere)",open,Guard must keep the reservation for interrupted calls,"K4 §3.4; REQ-KRN-309; T3, K1; OBS-K4-005",docs/design/K4_model_plane.md#F6
FND-K4-007,K4,major,"AI SDK provider layer and pi-ai do not retry by default (retries live in ai core, default 2; pi default 0); measured one HTTP attempt per call under 75 x 429",open,K1 single retry policy can own every retry (K1 F7 obligation),"K4 §3.4; REQ-KRN-303; K1 REQ-KRN-117",docs/design/K4_model_plane.md#F7
FND-K4-008,K4,minor,"Error surfaces differ: AI SDK typed status and retryable but provider error type absent from message; compat path collapses OpenRouter metadata; pi keeps status only inside a string; unknown model is 404 on Anthropic/OpenAI and 400 on OpenRouter",open,Classify from status plus provider type plus gateway metadata,"K4 §3.4; REQ-KRN-302",docs/design/K4_model_plane.md#F8
FND-K4-009,K4,major,"Adapters inject request content by default: pi-ai adds betas, a placeholder tool, a mid-conversation effort message and three cache breakpoints (+83 input tokens, cache writes); AI SDK adds eager_input_streaming",open,Adapter becomes an unrecorded factor (T3) unless request digest and injected list are recorded,"K4 §3.3-3.4; REQ-KRN-312; E2; OL-114, OL-117",docs/design/K4_model_plane.md#F9
FND-K4-010,K4,minor,"Caching mechanisms differ (explicit breakpoints with write premium; automatic with cache key; automatic with sticky routing); usage split reported faithfully; who writes caches differed by adapter",open,Caching is a profile rule with effect test; adapters place no markers by default,"K4 §3.9; REQ-KRN-320; K2",docs/design/K4_model_plane.md#F10
FND-K4-011,K4,major,"Reasoning continuation data is provider-specific, opaque (1-7 KB) and was dropped by the AI SDK openai-compatible path; displayed reasoning text and reported reasoning tokens disagree (summary with 0 tokens)",open,Continuation stored by reference and replayed byte-identical; capability record declares continuity,"K4 §3.4; REQ-KRN-310, REQ-KRN-328; R2; OBS-K4-002",docs/design/K4_model_plane.md#F11
FND-K4-012,K4,major,"Maintenance and dependencies: AI SDK provider packages have small dependency sets and Apache-2.0 but release near-daily with a spec major every 5-7 months; pi-ai's SDK fan-out breached the 7-day floor at install and it ships OAuth flows presenting another product's client identity",open,Adopt AI SDK provider packages with exact pins and a kit; never load OAuth or impersonation paths,"K4 ADR §7; REQ-KRN-313, REQ-KRN-315, REQ-KRN-316; L3",docs/design/K4_model_plane.md#F12
FND-K4-013,K4,minor,"OpenAI-compatible servers diverge (pi-ai has ~20 compat flags and 11 reasoning formats); AI SDK openai-compatible offers a metadata extractor and raw passthrough",open,Breadth from adopted packages; own layer stays an oracle,"K4 §3.8; REQ-KRN-314, REQ-KRN-321, REQ-KRN-323",docs/design/K4_model_plane.md#F13
FND-K4-014,K4,minor,"Gateways (OpenRouter, LiteLLM, agentgateway, Portkey) speak the same dialects, price from catalogues best-effort, and add own retries and fallbacks; OpenRouter usage-include is inert; Portkey rebranded Prisma AIRS",open,Gateways are endpoints to record; retries off or reported; X5 re-check for Portkey,"K4 §5; REQ-KRN-321, REQ-KRN-322; X5; OBS-K4-007",docs/design/K4_model_plane.md#F14
FND-K4-015,K4,minor,"Ollama, llama.cpp server, vLLM and LM Studio expose OpenAI chat/responses and (three of them) Anthropic Messages routes per docs; usage and cache fields differ (llama.cpp timings.cache_n)",open,Local runtimes via the same dialect adapters with probe and declared price; docs-only,"K4 §6; REQ-KRN-323; L5; OBS-K4-001",docs/design/K4_model_plane.md#F15
FND-K4-016,K4,major,"Market harness profiles are registries without provenance (Deep Agents) or substring matching (opencode); Heniochos separates capability facts from rules and requires a debt record per rule",open,T5 differentiator; schema specified; value untested,"K4 §4; REQ-KRN-324..328; I3; OBS-K4-008",docs/design/K4_model_plane.md#F16
FND-K4-017,K4,minor,"Derivation: one 13-kind event union and one usage/cost record cover K1, T3, R2, T1 and E1 consumers using R1 family 4 and 16 with payload additions and no new kind",open,UNVERIFIED design proposal,"R2 (taxonomy); REQ-KRN-319",docs/design/K4_model_plane.md#F17
FND-K4-018,K4,info,"OTel GenAI at pin 547934afa90a defines input tokens inclusive of cache reads and writes and reasoning as a subset of output, and has no cost attribute",open,Usage record maps cleanly; cost stays a Heniochos field,"T1; REQ-KRN-305",docs/design/K4_model_plane.md#F18
FND-K4-019,K4,major,"ADR candidate: own the model contract and accounting; adopt the AI SDK provider layer (LanguageModelV4 via doStream only) as default backend; own wire recorder as conformance oracle; do not adopt pi-ai",open,Derived from F1-F13; refresh conditions in §7.1,"X3 (ADR); REQ-KRN-313, REQ-KRN-314, REQ-KRN-315",docs/design/K4_model_plane.md#F19
```

**observation-obligations.csv**

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-K4-001,"Do Ollama, llama.cpp llama-server and vLLM (and LM Studio where available) behave as documented through the OpenAI-compatible and Anthropic dialect adapters: tool calls, reasoning control, usage and cache fields, abort, errors?",K4 follow-up with L5 and L7,When an environment can download runtime binaries and a small model (this VM could not),"measured-spike sheet: each runtime x dialect on text, tool, reasoning, cache pair, length, abort, 404; N>=3; runtime and model digests recorded",OL-126 live discharge; REQ-KRN-323 C1 acceptance,K4 note §6,open
OBS-K4-002,"On mid-tier and newer Anthropic and OpenAI models, do continuation data replay, model-bound thinking blocks and history-editing checks behave as the adapters assume (byte-identical replay; drop or refuse on edits)?",K4 follow-up with L7,Before C0 live acceptance (AC-K4-6) on the model the reference agent will use; frontier tier needs coordinator approval,"measured-spike: reasoning-plus-tool replay, one edited-history case, one cross-model replay; N>=3",REQ-KRN-310; REQ-KRN-333,K4 note F11,open
OBS-K4-003,"Does the Gemini dialect (thought signatures, usage fields, stop reasons) map into the closed vocabularies without loss through the AI SDK Google provider?",K4 follow-up,C1 planning,"fixture recording plus a live leg at the cheapest tier",Gemini dialect support (C1),K4 note §3.8,open
OBS-K4-004,"Are OpenAI response.incomplete calls with reported 0/0 usage billed, and how far are Anthropic and OpenAI usage-x-list-price estimates from invoiced cost?",T3,When billing or usage exports are available to the program,"provider usage or billing export for a dated window matched to ledgered calls; per-call divergence distribution",REQ-KRN-304 suspect rule; REQ-KRN-306,T3 note,open
OBS-K4-005,"What do aborted streams actually cost against the reservation estimate charged for them?",T3,C0 build with a gateway or provider that reports per-generation cost (OpenRouter generation API),"aborted calls at several abort points with reported cost per generation; N>=5 per point",REQ-KRN-309 default; K1 overshoot bound,T3 note,open
OBS-K4-006,"When the AI SDK ships a new provider-spec major (LanguageModelV5), does the Heniochos backend pass the conformance kit unchanged, and what changed in finish raw, usage raw and provider metadata?",L7 with X5,On the first V5 release,"kit run on the new major; changelog read; mapping diff",ADR §7.1 refresh,K4 note §7.1,open
OBS-K4-007,"Do LiteLLM, agentgateway and Portkey's gateway expose per-response cost, allow retries and fallbacks to be disabled, and report the routed upstream, as their docs say?",K4 follow-up with S4 and T3,C1 gateway work,"measured-spike per gateway (local Docker) on text, tool, 429 injection; licence files read at a pinned commit",REQ-KRN-321; REQ-KRN-322,K4 note §5,open
OBS-K4-008,"Can one profile rule be retired by its removal test on a live model without regressing the declared metric, and does the debt record make the decision auditable?",I3 with E2,First C2 improvement cycle,"experiment record with paired arms, replicates and the retired rule's debt record before and after",Thesis T5 verdict; REQ-KRN-325,I3 note,open
OBS-K4-009,"What is the cache-hit rate for repeated prefixes on automatic-cache providers (OpenAI; OpenRouter implicit) at larger N, and does a cache key change it?",E2 with K4,Before any experiment that compares caching rules,"N>=20 pairs per condition with and without the key; hit rate with interval",REQ-KRN-320 effect test; cache rules in profiles,K4 note F10,open
```

**resource-log.csv**

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
K4,inference_usd,0.011215,USD,estimate,"anthropic/claude-haiku-5-5; 93 calls (L1 69, L1b 18, smoke 6); usage x list price (pricing.md 2026-10-22T19:27:07Z) plus 6 aborted calls at the 4000-in/512-out bound",2026-10-22T20:13:51Z
K4,inference_usd,0.009731,USD,estimate,"openai/gpt-5-nano; 87 calls (L2); usage x list price (developers.openai.com pricing 2026-10-22T19:27:19Z) plus 9 aborted and 9 zero-usage incomplete calls at the bound",2026-10-22T20:13:51Z
K4,inference_usd,0.005563,USD,actual,"openrouter/deepseek/deepseek-v4-flash; 211 calls (L3a 95, L3b 116); OpenRouter key usage_daily read 2026-10-22T19:50:04Z",2026-10-22T20:13:51Z
K4,inference_usd,,USD,not-measured,"K4 worker session (host model inference for reading and writing); not metered; blank is unknown never zero; the paid spike legs are the three rows above",2026-10-22T20:20:20Z
K4,elapsed_minutes,62,,actual,"K4 worker wall clock from brief read 2026-10-22T19:17:38Z to final checks 2026-10-22T20:20:20Z per docs/planning/work/K4/progress.md: anchor reads 19:18-19:26Z, spike 19:28-19:53Z (five paid runs, sheet docs/design/K4_artifacts/spike-adapter-probe.md), web fetches 19:53-19:57Z, writing and checks after; no subagents",2026-10-22T20:20:20Z
```
