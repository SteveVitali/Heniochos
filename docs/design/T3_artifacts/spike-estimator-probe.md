# Spike measurement sheet — T3 / estimator-probe

## 1. Identity

Unit T3; OBS-K2-004. **Mechanism and cost readout**, live-executed for this bounded research corpus; no performance, quality, invoice or product-conformance claim. Author: fresh native GPT-6 Astra/xhigh T3 worker. Code: `spikes/T3-estimator-probe/`, uncommitted throwaway WIP, approved run.mjs SHA256 `9b37ec7a1931ab99fe981672b80a53b3d039a3a7779daf7fae25da555a99d769`. Actual calls span 2026-10-26T21:37:36Z–2026-10-26T21:42:51Z; summary computed 2026-10-26T21:45:52Z. All measurement stamps come from `date -u +%FT%TZ`.

## 2. Environment

macOS 14.4 build 23E214, arm64, Apple M3 Pro, RAM 38,654,705,664 bytes; installed Node v25.2.1, Python 3.14.8 for analysis. Commands: `sw_vers`, `uname -m`, `sysctl -n machdep.cpu.brand_string hw.memsize`, `node --version`, `python3 --version`. No third-party dependencies, lockfile, installation, Docker invocation or model download. Only Node built-ins and Python standard library. No latency measurement; network/VPN/region and account plan not inspected and not assumed.

Remote endpoints: Anthropic `https://api.anthropic.com/v1/messages`; OpenAI `https://api.openai.com/v1/responses`; OpenRouter `https://openrouter.ai/api/v1/chat/completions`. Returned models exactly match the table below. Anthropic requests `standard_only`, returned `standard`; OpenAI requests/returns `default`; OpenRouter requests only `gmicloud/fp8` with fallbacks disabled and returns `GMICloud`. Credentials ANTHROPIC_API_KEY, OPENAI_API_KEY, OPENROUTER_API_KEY: provided yes; API keys only. Child environment is PATH plus the selected key, with no HOME, subscription login or other inherited variables.

## 3. Approval, prices and preflight

Coordinator approved USD 0.10 reserve draw at 2026-10-26T21:36:23Z (0999be8), notified the operator before execution, reviewed the exact hash and independently ran eleven fetch-mocked guard cases. All three immediate preflight checks exited 0: planned total USD0.7970, reserve remaining USD58.8935 above USD40 floor. The preview includes the proposed0.10; it is not spend. Explicit STOP-PAID was removed only by coordinator and restored after the final leg. No further paid launch authorized.

All legs: max18 calls,256 output tokens/call,30s/call,240s/leg,2048 UTF-8 bytes per whole JSON body including system/instructions,64KiB response body, no retry or substitution. Input8192 is a corpus-specific research planning allowance, **not a universal tokenization bound**. An observed count beyond it, missing/suspect usage, unexpected model/tier/upstream or cost beyond reservation stops and holds the admitted attempt. Persistent exclusive launch markers prohibit replay; pending request digest/reservation is saved before fetch. Exact sampled body sizes are retained below.

| Leg | Input reservation rate / output per MTok USD | Max reservation per call /18 calls USD | Hard leg cap USD |
|---|---|---|---|
| Anthropic |0.125 /0.50|0.001152 /0.020736|0.025|
| OpenAI |0.05 /0.40|0.000512 /0.009216|0.025|
| OpenRouter |0.091 /0.182|0.000792064 /0.014257152|0.025|

Sum of planning call reservations USD0.044209152; sum of hard leg caps0.075; approved envelope0.10. These are caps, never reported as actual spend. Any failed/pending attempt would keep its reservation as uncertain cost; this run has none.

List-price valuation differs from reservation rates: Haiku uncached0.10, read0.01, output0.50 USD/MTok for small prompts; documented writes5m0.125/1h0.20 were not used and any reported write would stop. [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing), preflight source read logged21:20:35Z; re-fetched2026-10-26T21:43:21Z. Nano uncached0.05, cached0.005, output0.40 from [official model page](https://developers.openai.com/api/docs/models/gpt-5-nano), re-fetched2026-10-26T21:43:21Z; initial pricing inspection recorded21:20:35Z. The page marks the exact snapshot deprecated; read-only metadata HTTP200 at21:24:33Z and these18 calls establish this account/run's availability only. GMICloud uncached0.091, cache read0.0182, output0.182 from [endpoint metadata](https://openrouter.ai/api/v1/models/deepseek/deepseek-v4-flash/endpoints), inspected before approval and re-fetched2026-10-26T21:43:35Z. Tariffs and current availability may change; no future availability guarantee.

## 4. Exact commands

From repository root, approved hash verified first. Each pair executed sequentially, no extra launch:

```sh
shasum -a 256 spikes/T3-estimator-probe/run.mjs
node docs/planning/tools/budget-status.mjs --plan T3=0.10
node --env-file=.env docs/planning/work/T3/launch-probe.mjs anthropic
node docs/planning/tools/budget-status.mjs --plan T3=0.10
node --env-file=.env docs/planning/work/T3/launch-probe.mjs openai
node docs/planning/tools/budget-status.mjs --plan T3=0.10
node --env-file=.env docs/planning/work/T3/launch-probe.mjs openrouter
date -u +%FT%TZ > docs/planning/work/T3/STOP-PAID
python3 docs/planning/work/T3/finish-measurement.py
```

The exact approved launcher source is retained as `approved-launcher.mjs.txt`, SHA256 `74d7d3e22f8ce2d0e021cac82ca922fddf8c94b0934bb202278906a975a8e430`. Reconstruct that plain-text source at the command path only for a separately authorized future run; never replay these completed legs. The launcher calls the installed Node with an explicit PATH/selected-key environment. HTTP redirects fail. No headers, response text, arbitrary error messages or credential values are persisted. The approved script itself remains unchanged.

## 5. Inputs and estimators

Three exact synthetic corpora appear in every retained request: ASCII harbor sentence×6; `山川河流，明月照海。`×12; JSON12 objects with sequential ids, synthetic labels and alternating booleans. Common system instruction asks for OK. Step1 sends the base corpus; step2 sends the same base, a **fixed synthetic assistant OK**, and a fixed cobalt record repeated16 times. Step2 does not replay the actual prior answer and is not a harness-loop fidelity test. Three repetitions per corpus/step/dialect; no warmups discarded. Request SHA256 covers the exact serialized full body; rows preserve body bytes and content.

`full_local = ceil((system + all message content).length /4)` uses JavaScript UTF-16 code units, not UTF-8 bytes or an actual tokenizer. It omits role/JSON/model wrapper token overhead. `local_delta = ceil(('OK' + appended user text).length/4)=54`. Step1 trigger uses full_local; step2 uses that repetition's prior provider inclusive input count +54. Error sign is **estimate minus provider-reported inclusive input**. Cache reads are already included in that input total. Every row reports both full-local and trigger errors; provider reports are not independently verified true tokenizer counts.

## 6. Retained raw results

Sanitized exact instrument records (all synthetic requests, request digests/bytes, admitted reservations, normalized allowlisted usage, model/upstream/tier, status, cost and outcomes) are copied byte-for-byte into artifacts. No complete provider response body was retained or reconstructed. These files survive deleting the spike:

| File | Bytes | SHA256 |
|---|---|---|
| estimator-anthropic.json | 33029 | 32e2aeb51f8083bc7174fb0eb7c12723c934d796bb0ed0bb45892f2584e02b85 |
| estimator-openai.json | 34305 | 023b8f1869356984450edc0cdf481927dc1d8fdb5613dd43fb0ecddb4e0693c8 |
| estimator-openrouter.json | 37800 | c9fe47b1f20d22829d1f3031d31f5447098c8f7ac299365031267b91da1fa2c3 |

Per-call derived table: `estimator-calls.csv`; aggregate machine readout: `estimator-summary.json`. The following is the same54-row count/error readout; rep/step are displayed one-based.

| Leg | Corpus | Rep | Step | Body bytes | Input | Full-local | Full error | Trigger | Trigger error | Output | Read tokens |
|---|---|---|---|---|---|---|---|---|---|---|---|
| anthropic | ascii | 1 | 1 | 528 | 135 | 88 | -47 | 88 | -47 | 4 | 0 |
| anthropic | ascii | 1 | 2 | 805 | 276 | 142 | -134 | 189 | -87 | 76 | 0 |
| anthropic | ascii | 2 | 1 | 528 | 135 | 88 | -47 | 88 | -47 | 4 | 0 |
| anthropic | ascii | 2 | 2 | 805 | 276 | 142 | -134 | 189 | -87 | 184 | 0 |
| anthropic | ascii | 3 | 1 | 528 | 135 | 88 | -47 | 88 | -47 | 4 | 0 |
| anthropic | ascii | 3 | 2 | 805 | 276 | 142 | -134 | 189 | -87 | 175 | 0 |
| anthropic | unicode | 1 | 1 | 588 | 147 | 43 | -104 | 43 | -104 | 4 | 0 |
| anthropic | unicode | 1 | 2 | 865 | 288 | 97 | -191 | 201 | -87 | 4 | 0 |
| anthropic | unicode | 2 | 1 | 588 | 147 | 43 | -104 | 43 | -104 | 4 | 0 |
| anthropic | unicode | 2 | 2 | 865 | 288 | 97 | -191 | 201 | -87 | 4 | 0 |
| anthropic | unicode | 3 | 1 | 588 | 147 | 43 | -104 | 43 | -104 | 4 | 0 |
| anthropic | unicode | 3 | 2 | 865 | 288 | 97 | -191 | 201 | -87 | 55 | 0 |
| anthropic | json | 1 | 1 | 875 | 281 | 151 | -130 | 151 | -130 | 4 | 0 |
| anthropic | json | 1 | 2 | 1152 | 422 | 205 | -217 | 335 | -87 | 256 | 0 |
| anthropic | json | 2 | 1 | 875 | 281 | 151 | -130 | 151 | -130 | 4 | 0 |
| anthropic | json | 2 | 2 | 1152 | 422 | 205 | -217 | 335 | -87 | 132 | 0 |
| anthropic | json | 3 | 1 | 875 | 281 | 151 | -130 | 151 | -130 | 4 | 0 |
| anthropic | json | 3 | 2 | 1152 | 422 | 205 | -217 | 335 | -87 | 256 | 0 |
| openai | ascii | 1 | 1 | 553 | 77 | 88 | 11 | 88 | 11 | 19 | 0 |
| openai | ascii | 1 | 2 | 830 | 157 | 142 | -15 | 131 | -26 | 19 | 0 |
| openai | ascii | 2 | 1 | 553 | 77 | 88 | 11 | 88 | 11 | 19 | 0 |
| openai | ascii | 2 | 2 | 830 | 157 | 142 | -15 | 131 | -26 | 19 | 0 |
| openai | ascii | 3 | 1 | 553 | 77 | 88 | 11 | 88 | 11 | 19 | 0 |
| openai | ascii | 3 | 2 | 830 | 157 | 142 | -15 | 131 | -26 | 19 | 0 |
| openai | unicode | 1 | 1 | 613 | 142 | 43 | -99 | 43 | -99 | 19 | 0 |
| openai | unicode | 1 | 2 | 890 | 222 | 97 | -125 | 196 | -26 | 19 | 0 |
| openai | unicode | 2 | 1 | 613 | 142 | 43 | -99 | 43 | -99 | 19 | 0 |
| openai | unicode | 2 | 2 | 890 | 222 | 97 | -125 | 196 | -26 | 19 | 0 |
| openai | unicode | 3 | 1 | 613 | 142 | 43 | -99 | 43 | -99 | 19 | 0 |
| openai | unicode | 3 | 2 | 890 | 222 | 97 | -125 | 196 | -26 | 19 | 0 |
| openai | json | 1 | 1 | 900 | 204 | 151 | -53 | 151 | -53 | 19 | 0 |
| openai | json | 1 | 2 | 1177 | 284 | 205 | -79 | 258 | -26 | 19 | 0 |
| openai | json | 2 | 1 | 900 | 204 | 151 | -53 | 151 | -53 | 19 | 0 |
| openai | json | 2 | 2 | 1177 | 284 | 205 | -79 | 258 | -26 | 19 | 0 |
| openai | json | 3 | 1 | 900 | 204 | 151 | -53 | 151 | -53 | 19 | 0 |
| openai | json | 3 | 2 | 1177 | 284 | 205 | -79 | 258 | -26 | 19 | 0 |
| openrouter | ascii | 1 | 1 | 612 | 71 | 88 | 17 | 88 | 17 | 2 | 0 |
| openrouter | ascii | 1 | 2 | 889 | 146 | 142 | -4 | 125 | -21 | 2 | 116 |
| openrouter | ascii | 2 | 1 | 612 | 71 | 88 | 17 | 88 | 17 | 2 | 56 |
| openrouter | ascii | 2 | 2 | 889 | 146 | 142 | -4 | 125 | -21 | 2 | 125 |
| openrouter | ascii | 3 | 1 | 612 | 71 | 88 | 17 | 88 | 17 | 2 | 63 |
| openrouter | ascii | 3 | 2 | 889 | 146 | 142 | -4 | 125 | -21 | 2 | 127 |
| openrouter | unicode | 1 | 1 | 672 | 100 | 43 | -57 | 43 | -57 | 2 | 90 |
| openrouter | unicode | 1 | 2 | 949 | 175 | 97 | -78 | 154 | -21 | 2 | 147 |
| openrouter | unicode | 2 | 1 | 672 | 100 | 43 | -57 | 43 | -57 | 2 | 89 |
| openrouter | unicode | 2 | 2 | 949 | 175 | 97 | -78 | 154 | -21 | 2 | 141 |
| openrouter | unicode | 3 | 1 | 672 | 100 | 43 | -57 | 43 | -57 | 2 | 84 |
| openrouter | unicode | 3 | 2 | 949 | 175 | 97 | -78 | 154 | -21 | 2 | 145 |
| openrouter | json | 1 | 1 | 959 | 198 | 151 | -47 | 151 | -47 | 2 | 166 |
| openrouter | json | 1 | 2 | 1236 | 273 | 205 | -68 | 252 | -21 | 2 | 242 |
| openrouter | json | 2 | 1 | 959 | 198 | 151 | -47 | 151 | -47 | 2 | 178 |
| openrouter | json | 2 | 2 | 1236 | 273 | 205 | -68 | 252 | -21 | 2 | 242 |
| openrouter | json | 3 | 1 | 959 | 198 | 151 | -47 | 151 | -47 | 2 | 162 |
| openrouter | json | 3 | 2 | 1236 | 273 | 205 | -68 | 252 | -21 | 2 | 223 |

## 7. Repetitions, distributions and declared empirical bounds

N=3 for each of18 dialect/corpus/step cells (54 calls). Every fixed cell has identical input/error counts across its3 repetitions: input/error sample standard deviation0. Output varies for Anthropic and cache-read counts vary for OpenRouter; no performance or quality inference follows. No failed, pending, missing or not-scorable input/error row. Across-corpus summary uses9 observations per dialect/step/method; the SD mixes corpus conditions and is not measurement uncertainty. Quantiles use nearest-rank; at N9, p95=max. No confidence interval or coverage probability is claimed.

| Leg | Step | Method | N | Signed min/max | Mean | Sample SD | Abs p50/p95/max |
|---|---|---|---|---|---|---|---|
| anthropic | 1 | full_local | 9 | -130/-47 | -93.667 | 36.766 | 104/130/130 |
| anthropic | 1 | trigger | 9 | -130/-47 | -93.667 | 36.766 | 104/130/130 |
| anthropic | 2 | full_local | 9 | -217/-134 | -180.667 | 36.766 | 191/217/217 |
| anthropic | 2 | trigger | 9 | -87/-87 | -87.000 | 0.000 | 87/87/87 |
| openai | 1 | full_local | 9 | -99/11 | -47.000 | 47.843 | 53/99/99 |
| openai | 1 | trigger | 9 | -99/11 | -47.000 | 47.843 | 53/99/99 |
| openai | 2 | full_local | 9 | -125/-15 | -73.000 | 47.843 | 79/125/125 |
| openai | 2 | trigger | 9 | -26/-26 | -26.000 | 0.000 | 26/26/26 |
| openrouter | 1 | full_local | 9 | -57/17 | -29.000 | 34.771 | 47/57/57 |
| openrouter | 1 | trigger | 9 | -57/17 | -29.000 | 34.771 | 47/57/57 |
| openrouter | 2 | full_local | 9 | -78/-4 | -50.000 | 34.771 | 68/78/78 |
| openrouter | 2 | trigger | 9 | -21/-21 | -21.000 | 0.000 | 21/21/21 |

The observed step2 trigger undercounts are exactly87/26/21 tokens for Anthropic/OpenAI/OpenRouter respectively on these fixed appended records; full-local errors are separately shown. **These min/max ranges bound only the recorded corpus at the exact model/dialect/request settings and time.** They are not deterministic or statistical bounds on unseen content, larger prompts, tool schemas, provider injection, arbitrary edits, compaction, other models or adapter releases. Native C0 hard admission still needs exact or independently conservative rendered-request bounds; otherwise refusal is required. No error margin from this small experiment is promoted to a universal contract.

## 8. Knob-effect check

Changing corpus/step changes reported input and local errors in all dialects. Same synthetic increment gives repeatable observed provider increments141/80/75 versus local54. Dialect and model change together, so no causal separation is claimed. Explicit service-tier/route/output caps are captured controls, not varied treatments. Two Anthropic responses reached256 output tokens; their reported counts were retained and valued. Completion fidelity was not evaluated. No actual reasoning/tool/abort/cache-breakpoint intervention was executed.

## 9. Cost per paid batch

| Leg / returned model | Calls | Input | Cache read | Output | Reported USD | Tokens × list price USD | Maximum body bytes |
|---|---|---|---|---|---|---|---|
| anthropic / claude-haiku-5-5 | 18 | 4647 | 0 | 1178 | not reported | 0.0010537 | 1152 |
| openai / gpt-5-nano-2025-08-07 | 18 | 3258 | 0 | 342 | not reported | 0.00029970 | 1177 |
| openrouter / deepseek/deepseek-v4-flash | 18 | 2889 | 2396 | 36 | 0.0000950222 | 0.0000950222 | 1236 |

Combined research accounting subtotal **USD0.0014484222**: Anthropic0.0010537 estimate + OpenAI0.00029970 estimate + OpenRouter0.0000950222 provider-reported (equal to list-price estimate). Use only one router amount in the resource log, not both. This is neither an invoice nor a whole-program/native-worker cost. No unresolved attempted charge remains in this probe; billing/export reconciliation, taxes/credits/account fees and native inference remain unmeasured. Floating-point instrument totals retain their original representation; analysis recomputes exact Decimal sums from integer counts and quoted decimal rates, preserving provenance instead of rounding to zero.

## 10. Limitations and threats to validity

Direct HTTP dialect calls, not the candidate SDK adapters or full agent harness. Two-step synthetic pairs, no actual prior answer replay. N3 per cell; deterministic repeated text; no tools, long prompts, images, real compaction, prefix edits, deliberate aborts, local runtime, retries or gateway. OpenRouter implicit cache changes cost but not inclusive input counts. Haiku alias can change; nano deprecated snapshot can disappear; upstream FP8 reported by selected route metadata but hardware independently unverified. Sample body/response caps and research token allowance are experiment controls, not universal guard proofs. Retained normalized fields omit response text and some nonessential raw fields. No invoice or billing export; OBS-K4-004/005/007 and N20 child-cache experiment remain open. No local timing/N5 claim made.

## 11. Result and scope

Propose OBS-K2-004 satisfied for its requested local/live per-step per-dialect empirical comparison and declared corpus-specific bounds. Proposed OBS-T3-001 retains the distinct C0 exact/conservative hard-admission and actual reference-adapter domain acceptance; it does not pretend this measurement proves that bound. Coordinator alone accepts dispositions. All other inherited observation gates are preserved.

## 12. Hygiene

No headers or response text retained; all request content is fixed public synthetic material. No secret interpolation in commands or artifacts; source environment allowlist only. No installation, Docker or imports from product/workspace code. Run-marker and pending-charge files retained in ignored spike outputs; sanitized durable copies above contain every54 call and its reservation. Syntax and independent offline guards were checked before authorization; final confidentiality/secrets and derived-table integrity checks are recorded in the parent note/progress log after artifact generation.

## 13. Proposed resource log

The primary note contains the authoritative proposed CSV rows (avoids double merging this sheet): three paid batches, native inference not-measured and total elapsed minutes. USD0.10 authorization and0.075 leg caps are not expense rows.
