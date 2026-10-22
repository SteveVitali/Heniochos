# Spike measurement sheet — K4 / adapter-probe

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `K4` / `adapter-probe` |
| Question answered (one sentence) | On three providers (Anthropic, OpenAI, one open-weight model through OpenRouter), how faithfully do two adapter candidates (the AI SDK provider layer and pi-ai) and a thin own layer (raw HTTP plus SSE) normalize streaming, tool calls, reasoning blocks and their replay, prompt caching, stop reasons, errors, aborts and usage and cost fields? |
| Claim type | fidelity (field presence and mapping) and mechanism; latency figures are incidental and `provisional` |
| Spike code | `spikes/K4-adapter-probe/` at commit `uncommitted WIP` |
| Author / session | K4 worker (wave 3, `synthesize-spec mode=run`, fresh context) |
| Started / finished | `2026-10-22T19:28:27Z` (first heartbeat after the tree was planned) / `2026-10-22T19:53:40Z` (summary tables written) |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | Linux cloud VM (Firecracker microVM), kernel `6.18.44-fc-v140`, Ubuntu 24.04.5 LTS userland, x86_64, running as root in a container (`uname -a`, `/etc/os-release`) |
| CPU / RAM | 4 vCPU (`nproc`); 16,872,808,448 bytes RAM (`free -b`) |
| Runtime versions | Node `v22.22.0` (`/opt/node22/bin`), npm `10.9.4` |
| Dependency versions | `spikes/K4-adapter-probe/package-lock.json` (lockfileVersion 3, 100 packages), sha256 `959258f7337a9691a281fd244a877cbeaf7e007d9f4aeaf956d0d4fe15d75784`. Installed with `npm install --ignore-scripts --before=2026-10-15T19:40:00Z` so that every resolved package, direct or transitive, was published at least 7 days before the run (Q-6 floor); the per-package publish times are in the WIP file `docs/planning/work/K4/lock-package-ages.txt` (newest: `@earendil-works/pi-telemetry@1.3.0`, 2026-10-15T19:11:23Z). A first install without `--before` resolved 17 transitive `@aws-sdk/*` and `@smithy/*` packages (pulled in by pi-ai's Bedrock dependency through caret ranges) published on 2026-10-21, inside the floor; that tree was deleted before any call was made. |
| Packages under test (npm `dist.shasum`, publish time) | `ai@7.0.142` 7f917d8ff4df503425648fbf852bdef899aa4e91 (2026-10-15T18:11:40Z) · `@ai-sdk/provider@4.0.28` a4c1ccdc953aa8f18045afc1d0a7fdf2c5ec6876 · `@ai-sdk/provider-utils@5.0.61` cc90c5dd8ee60bab946570d1a096d6aaf1fd3c6d · `@ai-sdk/anthropic@4.0.81` c5d0de5d1bee16e1ca9e3741689dfbb269ac7025 · `@ai-sdk/openai@4.0.95` 6cc9b8fb68475a99d05428b46263675fc4bb63ea · `@ai-sdk/openai-compatible@3.0.70` f3174f29e0346be4d592d4c36e5e727c0f6f50b7 · `@openrouter/ai-sdk-provider@3.1.0` 67afdd5c797e5365633f78085348cf1dac2b501f (2026-09-19, OpenRouter-maintained) · `@earendil-works/pi-ai@1.3.0` fe720249f828642bcb66b5b6a0e49c1e5f2f8954 (2026-10-15T19:11:07Z), which pulls `@anthropic-ai/sdk@0.129.0` 6cdc34cd804dc0bf7cfb7cb0ff0c802670658150 and `openai@7.19.0` 8c02695d0afbdf1d41d5bb78b31bddaad14d99ad. The A2 code pins read for this note are a few patch releases newer than the installed packages (`vercel/ai@bc1a2e9879ce`: `ai@7.0.147`, `@ai-sdk/anthropic@4.0.84`; `earendil-works/pi@22dc6c26f3c5`: pi-ai `1.3.0` plus 59 commits); behaviour claims in the note cite the measurement where the two could differ. |
| Remote services | Anthropic Messages API (`https://api.anthropic.com/v1/messages`, `anthropic-version: 2023-06-01`); OpenAI Responses API (`https://api.openai.com/v1/responses`); OpenRouter Chat Completions (`https://openrouter.ai/api/v1/chat/completions`) pinned to the DeepInfra endpoint with `provider: {order: ["deepinfra"], allow_fallbacks: false}`. Model ids as sent: `claude-haiku-5-5`, `gpt-5-nano`, `deepseek/deepseek-v4-flash`; ids as returned are in §6. |
| Credentials used | `ANTHROPIC_API_KEY` provided: yes · `OPENAI_API_KEY` provided: yes · `OPENROUTER_API_KEY` provided: yes (Q-24, addendum 2026-10-20T19:45:43Z) |
| Network conditions | Outbound HTTPS through the VM's agent proxy; no VPN |

### Arms

| Arm | What runs | Notes |
|---|---|---|
| `aisdk` | The AI SDK **provider layer** only: `LanguageModelV4.doStream()` from `@ai-sdk/anthropic`, `@ai-sdk/openai` (`.responses()`) and `@openrouter/ai-sdk-provider` (`.chat()`). The `ai` core (`streamText`, its retry loop, telemetry) is not on the call path; `ai` is installed only as the OpenRouter provider's peer dependency. | This is the layer a Heniochos `ModelClient` would wrap. |
| `aisdk-compat` | `@ai-sdk/openai-compatible` (`chatModel`) against OpenRouter's base URL | OpenRouter leg only; it is the generic path the AI SDK documents for OpenAI-compatible servers, which is also how local runtimes are reached (OL-126). |
| `pi` | `@earendil-works/pi-ai` `builtinModels().stream()` with catalogue models (`anthropic/claude-haiku-5-5`, `openai/gpt-5-nano`, `openrouter/deepseek/deepseek-v4-flash` with `compat.openRouterRouting` set to the same route) | `onPayload` and `onProviderStreamEvent` observers capture the outgoing body and the provider events before normalization. |
| `raw` | A thin own layer in `run.mjs`: `fetch` plus a 15-line SSE parser per dialect (Anthropic Messages, OpenAI Responses with `store: false` and `include: ["reasoning.encrypted_content"]`, OpenRouter Chat Completions) | Ground truth for which fields each provider returns. |

Every arm gets the same `fetch` wrapper, which records host, path, status, latency, request id and `retry-after` per HTTP attempt, and never request headers.

### Cells

| Cell | Prompt (abridged) | Caps | Reasoning setting | What it checks |
|---|---|---|---|---|
| `text` | system "You are terse."; "Reply with the single word: pong" | 256 output tokens | off where the model allows it (Anthropic `thinking: disabled`; OpenAI effort `minimal`, since gpt-5-nano cannot turn reasoning off; OpenRouter effort `none`) | event sequence, text, stop reason, usage fields, knob effect of "reasoning off" |
| `tool` | one tool `get_weather(city)`; "What is the weather in Paris right now? Use the get_weather tool." Step 2 replays the assistant turn (reasoning blocks with their opaque continuation data, and the tool call) plus a tool result | 1,024 output tokens | low (Anthropic adaptive thinking, `display: summarized`, effort `low`; OpenAI effort `low`, `summary: auto`; OpenRouter effort `low`) | tool-call normalization; reasoning blocks and their continuation data; whether the replayed turn is accepted |
| `cache` | system = a per-(arm, rep) nonce line plus a fixed 8,367-character fictional glossary (`inputs/cache-prefix.txt`); two calls with different questions | 64 output tokens | off | cache write and read fields on the second call; the knob each arm needs (Anthropic `cache_control` on the system block; OpenAI `prompt_cache_key`; pi `sessionId` and its default `cacheRetention: short`) |
| `length` | "List the numbers from 1 to 200 separated by commas." | 16 output tokens | off | the truncation stop reason, raw and normalized |
| `abort` | "Write a 300-word story about a lighthouse keeper." Abort through the `AbortSignal` at the first text delta | 512 output tokens | off | what each adapter reports on abort, and whether any usage survives |
| `err404` | model id `k4-nonexistent-model` (OpenRouter `k4probe/nonexistent-model`) | 16 | off | error class, status and retryability |
| `err401` | a fixed invalid key string (`k4-probe-invalid-key-000`, not a credential) | 16 | off | error class for authentication failures |

Repetitions: N = 3 for each paid cell; N = 1 for the two error cells, which are deterministic and unbilled.

## 3. Budget pre-flight (paid legs only)

List prices are USD per million tokens. Worst case assumes every call uses a 4,000-token input bound (larger than any prompt in the cells, including the cache prefix and the replayed tool turn) billed at the highest input rate (cache-write rate for Anthropic) and its full output cap.

| Leg | Provider / model | Calls (max) | Max input tokens / call | Max output tokens / call | Unit prices (source URL, retrieved stamp) | Worst-case USD | Unit allocation remaining before leg |
|---|---|---|---|---|---|---|---|
| L1 | Anthropic / `claude-haiku-5-5` | 69 (3 arms × 23: text 3, tool 6, cache 6, length 3, abort 3, err 2) | 4,000 | 1,024 (tool), 512 (abort), 256 (text), 64 (cache), 16 (length, errors) | input 0.10; 5-minute cache write 0.125; cache hit 0.01; output 0.50 (prompts up to 100,000 tokens). `https://platform.claude.com/docs/en/about-claude/pricing.md`, retrieved 2026-10-22T19:27:07Z (sha256 prefix `88ae8282a9d5e48b`) | 69 × (4,000 × 0.125 + 1,024 × 0.50) / 1e6 = **0.070** | 10.00 |
| L1b | Anthropic / `claude-haiku-5-5`, `reason` cell added after L1 showed no reasoning at effort `low` | 18 (3 arms × 3 reps × 2 steps) | 4,000 | 2,048 | as L1 | 18 × (4,000 × 0.125 + 2,048 × 0.50) / 1e6 = **0.027** (plan checked: 0.0371 = L1 meter + this) | 9.99 |
| L2 | OpenAI / `gpt-5-nano` (Responses API) | 87 (3 arms × 29, the `reason` cell included) | 4,000 | 2,048 (reason), else as L1 | input 0.05; cached input 0.005; output 0.40 (standard tier). `https://developers.openai.com/api/docs/pricing`, retrieved 2026-10-22T19:27:19Z (sha256 prefix `4a38cbb0ed70d76f`) | 87 × (4,000 × 0.05 + 2,048 × 0.40) / 1e6 = **0.089** (plan checked: 0.10 cumulative) | 9.99 |
| L3a | OpenRouter / `deepseek/deepseek-v4-flash` (open weights, `deepseek-ai/DeepSeek-V4-Flash`), pinned to DeepInfra with `allow_fallbacks: false` | 116 (4 arms × 29) | 4,000 | as L2 | DeepInfra endpoint: input 0.09, cache read 0.018, output 0.18; worst case uses the dearest listed endpoint (input 0.70, output 1.32) in case routing is not honoured. `https://openrouter.ai/api/v1/models/deepseek/deepseek-v4-flash/endpoints`, retrieved 2026-10-22T19:27:46Z (sha256 prefix `fa4ccc28d87f9730`) | 116 × (4,000 × 0.70 + 2,048 × 1.32) / 1e6 = **0.64** (plan checked: 0.66 cumulative) | 9.98 |
| L3b | OpenRouter / same model, route `order: ["gmicloud","baidu","deepinfra"]`, `allow_fallbacks: true` (rerun after L3a hit HTTP 429 on 75 of 95 calls) | 116 | 4,000 | as L2 | GMICloud 0.091 / 0.182 / cache read 0.0182 (same endpoints page); worst case as L3a | **0.64** (plan checked: 0.68 cumulative) | 9.98 |

Whole-spike worst case, as run, 1.47 USD (0.070 + 0.027 + 0.089 + 0.64 + 0.64). `node docs/planning/tools/budget-status.mjs --plan K4=0.56` exited 0 between 2026-10-22T19:32:59Z and 19:34:53Z (WIP heartbeats; K4 remaining 9.44 after the preview). Each leg was re-checked immediately before it ran, with its own worst case added to the spend metered so far (§4).

**Hard caps in the spike code.** `max_tokens` per call (per cell, above); `--max-calls` (default 120 per leg); `--wall-ms` (15 minutes per leg); and a running cost meter that prices each call from returned usage at the list prices above (or, when usage is unknown, at the 4,000-token input bound plus the full output cap) and stops the leg when it reaches `--cap-usd`, set to the leg's worst case.

## 4. Commands

```sh
# from the repo root
cd spikes/K4-adapter-probe && npm install --ignore-scripts --no-audit --no-fund --before=2026-10-15T19:40:00Z && cd -
node docs/planning/tools/budget-status.mjs --plan K4=0.56     # whole-spike preview
node docs/planning/tools/budget-status.mjs --plan K4=0.07     # L1 pre-flight (and the free smoke run below)
node --env-file=.env spikes/K4-adapter-probe/run.mjs --leg anthropic --cells err404,err401 --cap-usd 0.07   # smoke, unbilled errors
node --env-file=.env spikes/K4-adapter-probe/run.mjs --leg anthropic --reps 3 --cap-usd 0.07 --cells text,tool,cache,length,abort,err404,err401
node docs/planning/tools/budget-status.mjs --plan K4=0.0371   # L1b pre-flight
node --env-file=.env spikes/K4-adapter-probe/run.mjs --leg anthropic --cells reason --reps 3 --cap-usd 0.0274
node docs/planning/tools/budget-status.mjs --plan K4=0.10     # L2 pre-flight
node --env-file=.env spikes/K4-adapter-probe/run.mjs --leg openai --reps 3 --cap-usd 0.089
node docs/planning/tools/budget-status.mjs --plan K4=0.66     # L3a pre-flight
node --env-file=.env spikes/K4-adapter-probe/run.mjs --leg openrouter --reps 3 --cap-usd 0.64 --wall-ms 1100000
node docs/planning/tools/budget-status.mjs --plan K4=0.68     # L3b pre-flight
node --env-file=.env spikes/K4-adapter-probe/run.mjs --leg openrouter --reps 3 --cap-usd 0.64 --wall-ms 1100000 \
  --route '{"order":["gmicloud","baidu","deepinfra"],"allow_fallbacks":true}'
node spikes/K4-adapter-probe/summarize.mjs docs/planning/work/K4/spike-out/{anthropic-20261022T193624,anthropic-20261022T193816,openai-20261022T193903,openrouter-20261022T194529}/results.json   # raw outputs moved from out/ after the runs (§6)
```

Note: the L1 run was made before the `reason` cell existed, so its default cell list was the seven cells shown. With the current `run.mjs`, the default list includes `reason`.

## 5. Inputs

| Input | Path or description | sha256 | Notes |
|---|---|---|---|
| Cache prefix | `spikes/K4-adapter-probe/inputs/cache-prefix.txt` (8,367 characters, 70 fictional glossary entries generated by a fixed rule) | `28fa43994148afa78acf64d91c789afefaf58d11ece97af47a956a5252066a44` | no secrets, no proprietary material |
| Prompts, tool schema, tool result | inline in `spikes/K4-adapter-probe/run.mjs` (`cellSpec`, `TOOL`, `TOOL_RESULT`) | see the spike tree | |

## 6. Raw results

Raw output files. `run.mjs` writes them to `spikes/K4-adapter-probe/out/` (gitignored). After the runs they were moved, unchanged, to the gitignored WIP path `docs/planning/work/K4/spike-out/`, because opaque base64 reasoning-continuation data inside two of them coincidentally matches entries of the confidentiality term list (no proprietary content is involved). Each `results.json` holds one record per call: request bodies, normalized and raw usage, stop reasons, errors with keys redacted, and HTTP attempt traces without headers.

| Run | Leg | Calls | sha256 | Size (bytes) | Meter (USD) |
|---|---|---|---|---|---|
| `anthropic-20261022T193604` | smoke (err cells only) | 6 | `010594f9c7d1c6337fb96609b53b59a499a8ee76e19334c1c36e578713a32766` | 8,657 | 0.000000 |
| `anthropic-20261022T193624` | L1 | 69 | `5d3b71fb7a15691617d940cc6c445aba554f955e1de1bfd5f92b2040e118309c` | 344,433 | 0.009715 |
| `anthropic-20261022T193816` | L1b (`reason`) | 18 | `b3dfda2f91af4d684784abccce2fef34cf3ec25f9422596535897f392f2f7257` | 89,228 | 0.001500 |
| `openai-20261022T193903` | L2 | 87 | `1617fdbe33ebbde6fb006abb385a07b96dee21ca6c33cad0c930ea4284eb4f47` | 644,159 | 0.007873 |
| `openrouter-20261022T194246` | L3a (DeepInfra pinned) | 95 (two-step cells stop after a failed first step; 75 HTTP 429) | `56f198bd24a8a647e0da552284e1d1fd899db4d29e17e5567d712c1ba663a133` | 293,248 | 0.000924 |
| `openrouter-20261022T194529` | L3b (fallback route) | 116 | `3c88fcb115a442b8aebd01e4c2824ff2e1ec5b47f9dc22d48f201ff4fe1b4185` | 609,879 | 0.046290 |

Total: 391 calls; the tables below summarize the 290 calls of runs L1, L1b, L2 and L3b (`summarize.mjs`). "absent" means the field was not present in the adapter's normalized record; "—" in a stop cell means the own layer has no normalized value (it records the raw value only). Reasoning continuity is shown as `text|<carrier>` where `text` means non-empty reasoning text and the carrier is the continuation data and its length in characters.

#### anthropic (claude-haiku-5-5; runs 20261022T193624, 20261022T193816)

| Check | aisdk | pi | raw |
|---|---|---|---|
| text: calls ok / run | 3/3 | 3/3 | 3/3 |
| text: stop (normalized ← raw) | stop ← end_turn | stop ← end_turn | — ← end_turn |
| text: usage fields (in.total, in.noCache, in.cacheRead, in.cacheWrite, out.total, out.reasoning) | 23,23,0,0,4,0 | 23,23,0,0,4,0 | provider-native (see raw usage) |
| text: reasoning blocks emitted with reasoning off | 0 | 0 | 0 |
| tool: step-1 ok, tool call parsed | 3/3 | 3/3 | 3/3 |
| tool: step-1 stop | tool-calls ← tool_use | toolUse ← tool_use | — ← tool_use |
| tool: step-1 reasoning blocks (count; text chars; continuity data) | 0 | 0 | 0 |
| tool: step-1 reasoning tokens reported | 0 | 0 | 0 |
| tool: replay accepted (step 2 ok) | 3/3 | 3/3 | 3/3 |
| reason: step-1 ok, tool call parsed | 3/3 | 3/3 | 3/3 |
| reason: step-1 stop | tool-calls ← tool_use | toolUse ← tool_use | — ← tool_use |
| reason: step-1 reasoning blocks (count; text chars; continuity data) | text\|anthropic:signature | text\|opaque 960 / text\|opaque 1020 / text\|opaque 996 | text\|opaque 972 / text\|opaque 992 |
| reason: step-1 reasoning tokens reported | 51 / 59 / 63 | 45 / 63 / 56 | 51 / 59 / 53 |
| reason: replay accepted (step 2 ok) | 3/3 | 3/3 | 3/3 |
| cache: step-1 in.total / cacheWrite | 3112/3079 | 3110/3106 | 3110/3077 |
| cache: step-2 cacheRead > 0 | 3/3 | 3/3 | 3/3 |
| cache: step-2 cacheRead values | 3079 | 3077 | 3077 |
| length: stop (normalized ← raw) | length ← max_tokens | length ← max_tokens | — ← max_tokens |
| length: output tokens reported | 16 | 16 | 16 |
| abort: outcome surfaced | throws AbortError | finish aborted | throws AbortError |
| abort: usage after abort | unknown | in=33 out=2 / in=33 out=3 | unknown |
| err404: status / surfaced as | 404 / AI_APICallError retryable=false | 404 / stream error event (error) | 404 / error |
| err404: provider error type preserved in message | no | yes | yes |
| err401: status / surfaced as | 401 / AI_APICallError retryable=false | 401 / stream error event (error) | 401 / error |
| err401: provider error type preserved in message | no | yes | yes |
| max HTTP attempts per call (retries) | 1 | 1 | 1 |
| provider-reported cost surfaced | no | no | no |
| adapter-computed cost | no | yes (catalogue) | no |

Calls 87; HTTP 200 81; usage-priced estimate 0.006679 USD over calls with usage; 6 HTTP-200 calls with unknown usage; provider-reported cost 0.000000 USD over 0 calls.

#### openai (gpt-5-nano; runs 20261022T193903)

| Check | aisdk | pi | raw |
|---|---|---|---|
| text: calls ok / run | 3/3 | 3/3 | 3/3 |
| text: stop (normalized ← raw) | stop ← absent | stop ← completed | — ← completed |
| text: usage fields (in.total, in.noCache, in.cacheRead, in.cacheWrite, out.total, out.reasoning) | 21,21,0,0,19,0 | 21,21,0,0,19,0 | provider-native (see raw usage) |
| text: reasoning blocks emitted with reasoning off | 1 | 1 | 1 |
| tool: step-1 ok, tool call parsed | 3/3 | 3/3 | 3/3 |
| tool: step-1 stop | tool-calls ← absent | toolUse ← completed | — ← completed |
| tool: step-1 reasoning blocks (count; text chars; continuity data) | text\|openai:itemId+reasoningEncryptedContent / empty\|openai:itemId+reasoningEncryptedContent | empty\|opaque 2086 / text\|opaque 2361 / text\|opaque 2515 | text\|opaque 2084 / text\|opaque 1976 / text\|opaque 2060 |
| tool: step-1 reasoning tokens reported | 0 | 0 | 0 |
| tool: replay accepted (step 2 ok) | 3/3 | 3/3 | 3/3 |
| reason: step-1 ok, tool call parsed | 3/3 | 3/3 | 3/3 |
| reason: step-1 stop | tool-calls ← absent | toolUse ← completed | — ← completed |
| reason: step-1 reasoning blocks (count; text chars; continuity data) | text\|openai:itemId+reasoningEncryptedContent / text\|openai:itemId text\|openai:itemId+reasoningEncryptedContent | text\|opaque 6180 / empty\|opaque 5454 / text\|opaque 6984 | text\|opaque 5964 / text\|opaque 6476 / text\|opaque 5240 |
| reason: step-1 reasoning tokens reported | 128 / 256 | 256 / 320 | 320 / 384 / 256 |
| reason: replay accepted (step 2 ok) | 3/3 | 3/3 | 3/3 |
| cache: step-1 in.total / cacheWrite | 2243/0 | 2242/0 | 2242/0 |
| cache: step-2 cacheRead > 0 | 3/3 | 3/3 | 2/3 |
| cache: step-2 cacheRead values | 2176 | 2176 | 0 / 2176 |
| length: stop (normalized ← raw) | length ← max_output_tokens | length ← incomplete.max_output_tokens | — ← incomplete(max_output_tokens) |
| length: output tokens reported | 0 | 0 | 0 |
| abort: outcome surfaced | throws AbortError | finish aborted | throws AbortError |
| abort: usage after abort | unknown | zero-filled | unknown |
| err404: status / surfaced as | 404 / AI_APICallError retryable=false | 404 / stream error event (error) | 404 / error |
| err404: provider error type preserved in message | no | yes | yes |
| err401: status / surfaced as | 401 / AI_APICallError retryable=false | 401 / stream error event (error) | 401 / error |
| err401: provider error type preserved in message | no | yes | yes |
| max HTTP attempts per call (retries) | 1 | 1 | 1 |
| provider-reported cost surfaced | no | no | no |
| adapter-computed cost | no | yes (catalogue) | no |

Calls 87; HTTP 200 81; usage-priced estimate 0.004230 USD over calls with usage; 9 HTTP-200 calls with unknown usage; provider-reported cost 0.000000 USD over 0 calls.

#### openrouter (deepseek/deepseek-v4-flash; runs 20261022T194529)

| Check | aisdk | aisdk-compat | pi | raw |
|---|---|---|---|---|
| text: calls ok / run | 3/3 | 3/3 | 3/3 | 3/3 |
| text: stop (normalized ← raw) | stop ← stop | stop ← stop | stop ← stop | — ← stop |
| text: usage fields (in.total, in.noCache, in.cacheRead, in.cacheWrite, out.total, out.reasoning) | 17,17,0,0,3,0 / 17,3,14,0,3,0 / 17,2,15,0,3,0 | 17,4,13,absent,3,0 / 17,3,14,absent,3,0 | 17,3,14,0,3,0 | provider-native (see raw usage) |
| text: reasoning blocks emitted with reasoning off | 0 | 0 | 0 | 0 |
| tool: step-1 ok, tool call parsed | 3/3 | 3/3 | 3/3 | 3/3 |
| tool: step-1 stop | tool-calls ← tool_calls | tool-calls ← tool_calls | toolUse ← tool_calls | — ← tool_calls |
| tool: step-1 reasoning blocks (count; text chars; continuity data) | text\|openrouter:reasoning_details | text\|none | text\|opaque 133 / text\|opaque 150 / text\|opaque 158 | text\|opaque reasoning.text |
| tool: step-1 reasoning tokens reported | 17 / 16 | 17 / 20 / 15 | 17 / 19 / 18 | 20 / 17 / 16 |
| tool: replay accepted (step 2 ok) | 3/3 | 3/3 | 3/3 | 3/3 |
| reason: step-1 ok, tool call parsed | 3/3 | 3/3 | 3/3 | 3/3 |
| reason: step-1 stop | tool-calls ← tool_calls | tool-calls ← tool_calls | toolUse ← tool_calls | — ← tool_calls |
| reason: step-1 reasoning blocks (count; text chars; continuity data) | text\|openrouter:reasoning_details | text\|none | text\|opaque 253 / text\|opaque 238 / text\|opaque 237 | text\|opaque reasoning.text |
| reason: step-1 reasoning tokens reported | 31 / 36 / 40 | 70 / 81 / 56 | 39 / 37 | 47 / 83 / 32 |
| reason: replay accepted (step 2 ok) | 3/3 | 3/3 | 3/3 | 3/3 |
| cache: step-1 in.total / cacheWrite | 2290/0 | 2292/absent | 2289/0 | 2289/0 |
| cache: step-2 cacheRead > 0 | 3/3 | 3/3 | 3/3 | 3/3 |
| cache: step-2 cacheRead values | 1968 / 1876 | 1855 / 1924 / 1878 | 1830 / 1967 | 1990 / 1853 / 1830 |
| length: stop (normalized ← raw) | length ← length | length ← length | length ← length | — ← length |
| length: output tokens reported | 16 | 16 | 16 | 16 |
| abort: outcome surfaced | finish error | throws AbortError | finish aborted | throws AbortError |
| abort: usage after abort | in=undefined out=undefined | unknown | zero-filled | unknown |
| err404: status / surfaced as | 400 / AI_APICallError retryable=false | 400 / AI_APICallError retryable=false | 400 / stream error event (error) | 400 / error |
| err404: provider error type preserved in message | yes | yes | yes | yes |
| err401: status / surfaced as | 401 / AI_APICallError retryable=false | 401 / AI_APICallError retryable=false | 401 / stream error event (error) | 401 / error |
| err401: provider error type preserved in message | no | no | no | no |
| max HTTP attempts per call (retries) | 1 | 1 | 1 | 1 |
| provider-reported cost surfaced | yes | no | no | yes |
| adapter-computed cost | no | no | yes (catalogue) | no |

Calls 116; HTTP 200 108; usage-priced estimate 0.015008 USD over calls with usage; 9 HTTP-200 calls with unknown usage; provider-reported cost 0.002326 USD over 48 calls.

**Notes on the tables.**
- *Request bodies (F9).* For the Anthropic `tool` cell, the AI SDK's body was `model, max_tokens, thinking {adaptive, summarized}, output_config {effort: low}, system, messages, tools [+eager_input_streaming, additionalProperties:false], tool_choice, stream`. pi-ai's body had `messages` (with `cache_control` on the user text, plus a trailing `{"role":"system","content":[],"output_config":{"effort":"low"}}`), `betas` with `mid-conversation-output-config-2026-07-01`, `thinking-binding-controls-2026-08-01` and `inline-tools-2026-09-15`, `system` with `cache_control`, `tools` (`get_weather` with `cache_control` and `eager_input_streaming`, plus `__pi_deferred_placeholder__` with `defer_loading: true`), `thinking {adaptive, summarized, block_binding {prefix_mismatch_behavior: drop_block}}` and top-level `output_config {effort: high}`. The own layer's body had exactly the keys it was given.
- *pi-ai catalogue entries used (F16).* `anthropic/claude-haiku-5-5`: cost 0.1 / 0.5 / cacheRead 0.01 / cacheWrite 0.125 with a tier above 100,000 input tokens; `promptCache {short: 300, long: 3600}`; `compat {forceAdaptiveThinking: true, supportsTemperature: false, …}`. `openai/gpt-5-nano`: cost 0.05 / 0.4 / 0.005; `thinkingLevelMap.off = null` (reasoning cannot be turned off). `openrouter/deepseek/deepseek-v4-flash`: cost 0.091 / 0.182 / 0.0182; `thinkingFormat: openrouter`.
- *OpenRouter cost (F5).* pi-ai's request carried no `usage` field, yet the raw usage it observed contained `cost`, `cost_details` and `is_byok`. The OpenAI-compatible path's normalized usage had no cost; its raw usage did.
- *L3a (F7, F14).* With `provider: {order: ["deepinfra"], allow_fallbacks: false}`, 75 of 95 calls returned HTTP 429. The OpenRouter body named `provider_name: DeepInfra`, `provider_error_code: engine_overloaded` and `limit_source: upstream_provider_shared_pool`. The AI SDK error was `isRetryable: true`. The OpenAI-compatible path's message was "Provider returned error". Every arm made one attempt.
- *Unknown-model status (F8).* Anthropic and OpenAI returned 404; OpenRouter returned 400 "… is not a valid model ID".
- *OpenAI reasoning tokens (F11).* In the `tool` cell, step 1 carried a 373-character reasoning summary with `output_tokens_details.reasoning_tokens: 0`.
- *Routing (L3b).* Every successful call was served by GMICloud (the `provider` field in raw usage and the OpenRouter provider metadata).

## 7. Repetitions and variance

N = 3 per paid cell per arm per provider (the `tool`, `reason` and `cache` cells have 2 steps per repetition); N = 1 for the two error cells. The fidelity outcomes in §6 were identical across repetitions except where the tables list several values separated by `/` (reasoning-token counts, cache-read counts, one OpenAI cache miss).

Time to first text (ms), cells `text`, `cache` and `length` (where text arrived), all repetitions. These figures are incidental and `provisional`. Arms were interleaved but not randomized, and provider-side latency dominates.

| Provider | Arm | n | Median | Min | Max |
|---|---|---|---|---|---|
| Anthropic | aisdk / pi / raw | 12 / 12 / 12 | 1,125 / 1,010 / 979 | 529 / 640 / 454 | 1,375 / 2,546 / 1,335 |
| OpenAI | aisdk / pi / raw | 9 / 9 / 9 | 767 / 819 / 755 | 549 / 474 / 713 | 3,872 / 1,552 / 6,164 |
| OpenRouter | aisdk / aisdk-compat / pi / raw | 12 each | 1,776 / 1,960 / 1,723 / 1,832 | 1,570 / 1,408 / 1,253 / 1,340 | 2,464 / 6,973 / 2,198 / 2,197 |

Not-scorable outcomes: none. Every cell was scored on field presence and values; the L3a 429 calls are reported as infrastructure failures, not as adapter failures.

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? | Evidence |
|---|---|---|---|
| Anthropic adaptive thinking effort (all arms) | `low` (`tool` cell) vs `high` (`reason` cell) | yes: no reasoning block at `low` on the simple tool prompt; one block per step-1 at `high` | §6 Anthropic rows `tool` and `reason` "reasoning blocks" |
| "Reasoning off" (Anthropic `thinking: disabled`; OpenRouter effort `none`) | off vs on | yes: 0 reasoning blocks and 0 reasoning tokens when off | §6 rows "text: reasoning blocks emitted with reasoning off" = 0 |
| OpenAI effort `minimal` as "off" | minimal | **partly inert**: a reasoning item (empty, with encrypted content) is still emitted; reasoning tokens 0 | §6 OpenAI row = 1 |
| Anthropic `cache_control` on the system block | present (aisdk, raw), pi default | yes: write then read of about 3,080 tokens | §6 Anthropic cache rows |
| OpenAI `prompt_cache_key` | set per (arm, rep) | not isolated (automatic caching hit in 8 of 9 pairs with the key set; no keyless control run) | §6 OpenAI cache rows |
| OpenRouter `usage: {include: true}` | sent (aisdk, compat, raw) vs not sent (pi) | **inert**: cost present in every arm's raw usage | §6 note "OpenRouter cost" |
| OpenRouter `allow_fallbacks` | `false` (L3a) vs `true` (L3b) | yes: 75 of 95 calls 429 vs 0 of 116 | runs L3a, L3b |

## 9. Cost per paid batch

| Batch | Provider / model | Calls | Input tok (sum, calls with usage) | Cached-read tok | Output tok | Provider-reported cost | Computed cost (tokens × list price) | measure_kind | Pricing source + retrieved |
|---|---|---|---|---|---|---|---|---|---|
| L1 + L1b + smoke | Anthropic / `claude-haiku-5-5` | 93 (81 with usage; 6 aborted with unknown usage; 6 HTTP 4xx) | see `results.json` | see `results.json` | see `results.json` | not reported by the API | 0.006679 for the 81 calls with usage, plus 0.004536 for the 6 aborted calls at the bound (4,000 input × 0.125 + 512 output × 0.50) = **0.011215** | estimate | pricing.md, 2026-10-22T19:27:07Z |
| L2 | OpenAI / `gpt-5-nano` | 87 (69 with usage; 9 aborted; 9 incomplete with reported 0/0 usage; 6 HTTP 4xx) | see `results.json` | see `results.json` | see `results.json` | not reported by the API | 0.004230 for the calls with non-zero usage, plus 0.003643 for 9 aborted at the bound, plus 0.001858 for 9 zero-usage incomplete calls at the bound (4,000 × 0.05 + 16 × 0.40) = **0.009731** | estimate | developers.openai.com pricing, 2026-10-22T19:27:19Z |
| L3a + L3b | OpenRouter / `deepseek/deepseek-v4-flash` | 211 | see `results.json` | see `results.json` | see `results.json` | **0.005563** (key `usage_daily` from `GET https://openrouter.ai/api/v1/key` at 2026-10-22T19:50:04Z; account-level, so it covers every call on this key that UTC day; no other unit was known to use OpenRouter that day). Per-call `usage.cost` summed over the 48 calls whose record kept it: 0.002326 | 0.015008 for calls with usage at the GMICloud rates (L3b) | actual | openrouter.ai endpoints page, 2026-10-22T19:27:46Z |
| **Total** | | 391 | | | | | | | **0.026509 USD** (0.011215 estimate + 0.009731 estimate + 0.005563 actual) |

The running meter in the spike (0.066 USD over all runs) is higher than these figures because it charged every aborted call at the bound. That is the conservative behaviour the design asks of the guard (F6).

## 10. Limitations and threats to validity

- One model per provider, cheapest tier only. Mid-tier and frontier models were not needed and not run, so preserved-thinking behaviour on newer Anthropic models and larger reasoning items are unobserved (OBS-K4-002). Gemini was not tested (OBS-K4-003).
- N = 3, interleaved arms in a fixed order. Provider-side caching across arms was prevented by a per-(arm, rep) nonce in the cache prefix, but OpenRouter's automatic prefix cache still served 13–15 tokens of the shared `text` prompt across arms.
- The own layer is a probe, not a product. It did not keep `message_start` usage on abort because the probe code did not, not because it cannot.
- The installed packages are a few patch versions older than the code pins read for the note (§2).
- The AI SDK arm consumed `doStream()` directly. Applications using `streamText` see the `ai` core's retries and normalization in addition.
- Billing truth was available only for OpenRouter. Anthropic and OpenAI figures are estimates (OBS-K4-004, OBS-K4-005).
- The VM's outbound proxy and region may affect latency; latency is not a claim of this sheet.

## 11. Result and scope

- **Shows (fidelity, mechanism; `live-executed` against real providers at the cheapest tier).**
  - All three candidates normalize streaming text, tool calls, reasoning blocks with continuation data, reasoning-turn replay, cache splits and length stops on Anthropic, OpenAI and an open-weight model through OpenRouter.
  - They differ in unknown-versus-zero usage, abort usage, error detail, cost, retries and injected request content, as tabulated.
- **Does not show.** Which candidate is faster; behaviour on larger models, Gemini, gateways other than OpenRouter, or local runtimes; billing truth for Anthropic and OpenAI.

## 12. Hygiene

| Check | Result |
|---|---|
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` (default scope) | 0 hits (run at submission; see the note's closing checks) |
| Raw captures redacted (no request headers recorded; key strings replaced in error messages; the OpenRouter 404 body's account id stays in `out/` and is not copied here) | yes |
| Spike tree imports nothing from outside `spikes/K4-adapter-probe/` except declared deps | yes |
| Lockfile checked against the confidentiality term list (`grep -c -i -f … package-lock.json`) | 0 matches |
| Term-list grep over the spike tree | the only matches were inside gitignored `out/` raw files (base64 continuation data) and third-party `node_modules/` (minified and wasm blobs); raw files moved to the WIP path and `node_modules/` deleted (reinstall from the lockfile), after which the grep over `spikes/K4-adapter-probe/` printed nothing |
| `bash docs/planning/tools/confidentiality-sweep.sh` | clean |

## 13. Proposed resource-log rows

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
K4,inference_usd,0.011215,USD,estimate,"anthropic/claude-haiku-5-5; 93 calls (L1 69, L1b 18, smoke 6); usage x list price (pricing.md 2026-10-22T19:27:07Z) plus 6 aborted calls at the 4000-in/512-out bound",2026-10-22T20:13:51Z
K4,inference_usd,0.009731,USD,estimate,"openai/gpt-5-nano; 87 calls (L2); usage x list price (developers.openai.com pricing 2026-10-22T19:27:19Z) plus 9 aborted and 9 zero-usage incomplete calls at the bound",2026-10-22T20:13:51Z
K4,inference_usd,0.005563,USD,actual,"openrouter/deepseek/deepseek-v4-flash; 211 calls (L3a 95, L3b 116); OpenRouter key usage_daily read 2026-10-22T19:50:04Z",2026-10-22T20:13:51Z
K4,elapsed_minutes,26,,actual,"spike wall-clock 2026-10-22T19:28:27Z-19:53:40Z incl. install, five legs and summary",2026-10-22T20:13:51Z
```
