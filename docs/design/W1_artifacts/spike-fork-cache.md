# Spike measurement sheet — W1 / fork-cache

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `W1` / `fork-cache` |
| Question answered (one sentence) | Do fork subagents, whose first request reuses the parent's exact prefix, get provider prompt-cache reads, and what is their first-call cost against fresh subagents of the same plan, on one explicit-cache provider (Anthropic) and one implicit-cache provider (OpenAI)? (OBS-P4-002) |
| Claim type | mechanism (cache read and write token counts) and cost (computed at list price); latency incidental and `provisional` |
| Spike code | `spikes/W1-fork-cache/` at commit `uncommitted WIP` (`summarize.mjs` added after the runs; `run.mjs` sha256 `a22d11bf2c48559569dee5bc50e34bf153d67055d24bc5365cb99c614cad1117`; `launch.mjs` `cc25acaf9feace2058ada3eac657f30e943f0772acfe317b0ae8b5cbed296def`; `make-inputs.mjs` `b11bfb00ddf4d1d8ff39a65ab7df41738e70eabd862e99cce3040716639bf48a`) |
| Author / session | W1 worker (wave 3, fresh context) |
| Started / finished | `2026-10-26T03:17:48Z` (spike tree started; heartbeat) / `2026-10-26T03:23:13Z` (summary written) |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | macOS 14.4 (23E214) arm64 (`sw_vers`, `uname -m`) |
| CPU / RAM | Apple M3 Pro; 38,654,705,664 bytes (`sysctl -n machdep.cpu.brand_string hw.memsize`) |
| Runtime versions | Node `v25.2.1` (the host's only Node; the spike uses only `node:` built-ins and `fetch`) |
| Dependency versions | none (no `dependencies`; no lockfile) |
| Remote services | Anthropic Messages API `https://api.anthropic.com/v1/messages` (`anthropic-version: 2023-06-01`), model id sent `claude-haiku-5-5`; OpenAI Responses API `https://api.openai.com/v1/responses`, model id sent `gpt-5-nano`. Request shapes follow K4's spike (`docs/design/K4_artifacts/spike-adapter-probe.md` §2). Model ids as returned: §6 |
| Credentials used | `ANTHROPIC_API_KEY` provided: yes · `OPENAI_API_KEY` provided: yes (Q-24 and its 2026-10-20 addendum). `launch.mjs` passes only the provider's key, plus `PATH` and `HOME`, to `run.mjs` |
| Network conditions | home broadband; no VPN |

### Design (the arms)

One parent and its children per provider (one trial), all calls sequential, in one conversation (`prompt_cache_key` = the conversation id on OpenAI, FK6), within a few seconds of the parent's call:

| Arm | Request | Prediction (K2 F17, §8.6) |
|---|---|---|
| `parent` | tools (12 fictional declarations) + stable system block + context block (workspace `/workspace/parent`) + 7 history messages ending on a user turn. Anthropic markers B1 (end of stable), B2 (end of context), B3 (last history block) | writes the cache (Anthropic) or seeds it (OpenAI) |
| `fork` × 5 | the parent's chunks unchanged + the fork task as a new user turn. Anthropic markers B1, B2, B4 at the inherited end (the parent's B3 position) and B3 on the task | reads about the stable, context and history tiers; writes only the task |
| `fresh` × 5 (interleaved with forks) | the same tools and stable system block + its own context block (workspace `/workspace/child-<i>`) + the fresh task. Markers B1, B2, B3 | reads about the stable tier only; writes its context and task |
| `negative` × 2 (control) | as `fork`, with one word changed in the fourth tool's description | reads nothing (Anthropic: a tool-definition change invalidates the whole cache, K2 F3); OpenAI: little or nothing |

A per-trial nonce at the start of the first tool's description makes every cache entry specific to the trial. Output is irrelevant: `max_tokens` 16 (Anthropic, thinking disabled) and `max_output_tokens` 256 (OpenAI, reasoning effort `minimal`), `tool_choice` none on both.

**Prefix identity was checked before any paid call** with K2's chunk-list comparison (K2 §3.3, §8.6): each request is an ordered list of chunks (each tool, the stable system text, the context text, each history message), digested over content only (cache markers are placement decisions, not content). `node spikes/W1-fork-cache/launch.mjs --provider anthropic --dry-run --max-calls 13` (and `--provider openai`) at 2026-10-26T03:19:55Z printed, for both providers:

```
parent   #0  chunks=21 sharedPrefix=21  parent
fork     #1..#5  chunks=22 sharedPrefix=21  ok: whole parent prefix identical
fresh    #1..#5  chunks=15 sharedPrefix=13  ok: stable tier identical, context differs
negative #1..#2  chunks=22 sharedPrefix=3   ok (control): first divergence at chunk 3
```

The script refuses to make any paid call unless every fork shares all 21 parent chunks, every fresh child shares exactly the 13 stable chunks, and each control diverges inside the stable tier.

## 3. Budget pre-flight (paid legs only)

List prices, USD per million tokens. Worst case assumes every call bills a 10,000-token input bound (each request's conservative estimate, characters ÷ 3, is at most 8,415; the code refuses a request above the bound) at the dearest input rate (the 5-minute cache-write rate on Anthropic) plus the full output cap.

| Leg | Provider / model | Calls or trials (max) | Max input tokens / call | Max output tokens / call | Unit prices (source URL, retrieved stamp) | Worst-case USD | Unit allocation remaining before leg |
|---|---|---|---|---|---|---|---|
| L1 | Anthropic / `claude-haiku-5-5` | 13 per trial (1 parent, 5 fork, 5 fresh, 2 control); at most 2 trials = 26 | 10,000 | 16 | base input 0.10; 5-minute cache write 0.125; cache hit 0.01; output 0.50 (prompts up to 100,000 tokens). `https://platform.claude.com/docs/en/about-claude/pricing.md`, retrieved 2026-10-26T03:01:03Z (sha256 `f71573e3b8280316d567a310cdc9a469c6c56a3a0c13d9156446e4af340be39e`); the same row in the prompt-caching page (sha256 `877d675a151da3dc66132fcb0226551a6484ad70c3f8a610e11f363a9b3d8aaa`) | per trial 13 × (10,000 × 0.125 + 16 × 0.50) / 1e6 = **0.016354**; two trials 0.032708 | W1 has no allocation; reserve draw approved by the coordinator up to 1.00 |
| L2 | OpenAI / `gpt-5-nano` (Responses API, standard tier) | as L1 | 10,000 | 256 | input 0.05; cached input 0.005; output 0.40. `https://developers.openai.com/api/docs/pricing`, retrieved 2026-10-26T03:01:04Z (sha256 `7f26b4094585e5a8ddfa9e42f433cb7ea858009ce006d1b32bd7a147a5f4407f`) | per trial 13 × (10,000 × 0.05 + 256 × 0.40) / 1e6 = **0.007831**; two trials 0.015662 | as L1 |

Whole-leg worst case (two trials per provider): 0.032708 + 0.015662 = **0.048370 USD**, planned as `W1=0.05`. One trial per provider is the plan; a second runs only if the first is not scorable, after a fresh `budget-status` check.

**Hard caps in the spike code.** `max_tokens` 16 / `max_output_tokens` 256; `--max-calls` 13 (the plan length; the script exits if the plan is longer); `--wall-ms` 600,000 per run; a per-call 90 s timeout; and a running cost meter that prices each call from returned usage at the list prices above (or, when usage is missing, at the input bound plus the output cap) and stops the run when it reaches `--cap-usd`, set to the run's worst case. The script also refuses to run if the computed worst case exceeds `--cap-usd`, if any request exceeds the input bound, if the identity check fails, or if `docs/planning/work/W1/STOP-PAID` exists.

Go/no-go: `node docs/planning/tools/budget-status.mjs --plan W1=0.05` must exit 0 (§4).

**Amendment before L2 trial 2 (2026-10-26T03:22Z, recorded before the call).** OpenAI trial 1 was scorable, but its first fork read nothing while the fresh child two seconds later read 4,096 tokens. One identical replication trial on OpenAI runs to see whether the first-fork miss recurs. It stays inside the pre-flight's two-trial worst case (spend so far 0.005023 by the meter; worst case of the replication 0.0078312; cumulative worst case 0.0128542 ≤ 0.05), and `budget-status.mjs --plan W1=0.05` was re-run and exited 0 at 2026-10-26T03:22Z.

## 4. Commands

```sh
# from the repo root
node spikes/W1-fork-cache/make-inputs.mjs
node spikes/W1-fork-cache/launch.mjs --provider anthropic --dry-run --max-calls 13
node spikes/W1-fork-cache/launch.mjs --provider openai --dry-run --max-calls 13
node docs/planning/tools/budget-status.mjs --plan W1=0.05
test ! -e docs/planning/work/W1/STOP-PAID
node --env-file=.env spikes/W1-fork-cache/launch.mjs --provider anthropic --n 5 --neg 2 --max-calls 13 --cap-usd 0.016354
node --env-file=.env spikes/W1-fork-cache/launch.mjs --provider openai --n 5 --neg 2 --max-calls 13 --cap-usd 0.007831    # refused by the script, no call (cap below 0.0078312)
node --env-file=.env spikes/W1-fork-cache/launch.mjs --provider openai --n 5 --neg 2 --max-calls 13 --cap-usd 0.0078312   # trial 1
node docs/planning/tools/budget-status.mjs --plan W1=0.05                                                                  # re-check before the replication
node --env-file=.env spikes/W1-fork-cache/launch.mjs --provider openai --n 5 --neg 2 --max-calls 13 --cap-usd 0.0078312   # trial 2 (replication)
node spikes/W1-fork-cache/summarize.mjs spikes/W1-fork-cache/out/{anthropic-20261026T032048Z,openai-20261026T032128Z,openai-20261026T032209Z}/results.json
```

## 5. Inputs

| Input | Path | sha256 | Notes |
|---|---|---|---|
| Tool declarations (12 fictional tools) | `spikes/W1-fork-cache/inputs/tools.json` | `4654d6fec24d492949523477fc5fb649525e0cdf020891465771ed9f6c93322e` | generated by `make-inputs.mjs` from fixed word lists; no secrets, no proprietary material |
| Stable system prompt (fictional glossary) | `…/inputs/system-stable.txt` | `9d7a3aae3912ef37ec72847210c06fa3c835f8f0dc882963f86ecbe56a849e97` | as above |
| Context tier template (`{WORKSPACE}` per run) | `…/inputs/context-template.txt` | `ae129b3514c4e6251737a5cdd1a48bc198ed53afbad7288d0aaeb181f1402ee4` | as above |
| Parent history (7 messages, ends on a user turn) | `…/inputs/history.json` | `9f0a5027379cdf7a2b1c78bc42cf5dbacfbe03a3ada16d74dff9783b60fdacf4` | as above |
| Fork task / fresh task | `…/inputs/task-fork.txt` / `task-fresh.txt` | `9f86189c525e433d0dcc5e578376be745d00b97caca7a3aa24c566f8c105eff9` / `8e822b921b36800d1f96aac1056b293dc60e2c92691ceb5f1e4c10934c00a18f` | as above |

## 6. Raw results

Raw output files stay in the gitignored `spikes/W1-fork-cache/out/`. Each `results.json` holds one record per call: arm, index, HTTP status, provider request id, latency, model id as returned, stop reason, normalized and raw usage, computed cost and the running meter. No request or response headers are stored. Each run directory also holds `identity.json` (the chunk lists and the identity verdicts).

| Run | Leg | Calls | HTTP 200 | sha256 (`results.json`) | Size (bytes) | Meter (USD) |
|---|---|---|---|---|---|---|
| `anthropic-20261026T032048Z` | L1, trial 1 | 13 | 13 | `8e5b70a8a1daf2fd485a22143db2a1b84848abf08aff2164ed140662eccfc32e` | 12,976 | 0.003746 |
| `openai-20261026T032122Z` | L2, refused by the script before any call (cap 0.007831 below the computed worst case 0.0078312) | 0 | — | (identity only) | — | 0 |
| `openai-20261026T032128Z` | L2, trial 1 | 13 | 13 | `1ea1ef1981795c86dafa8ab970cc7ffbdb17e5a04a990aaa7ae0e3ff818426a4` | 11,384 | 0.001277 |
| `openai-20261026T032209Z` | L2, trial 2 (replication, §3 amendment) | 13 | 13 | `414f47496fd7019f83383af859cdc9a8338d89ab7df56832180b327c4eeb2b39` | 11,260 | 0.001219 |

Dry runs (`anthropic-20261026T0319*`, `openai-20261026T0319*`) made no call. Model ids as returned: `claude-haiku-5-5`; `gpt-5-nano-2025-08-07`. Stop reasons: `end_turn` on every Anthropic call; `completed` on every OpenAI call.

Per call (`node spikes/W1-fork-cache/summarize.mjs <results.json>…`). Tokens: total input, cache read, cache write, uncached input, output. Anthropic's total is `input_tokens + cache_creation_input_tokens + cache_read_input_tokens`; OpenAI's is `input_tokens`, with `cached_tokens` as the read.

| Call | Anthropic L1 (in / read / write / uncached / out; USD) | OpenAI L2 trial 1 | OpenAI L2 trial 2 |
|---|---|---|---|
| parent | 9,592 / 0 / 9,588 / 4 / 4; 0.0012009 | 5,505 / 0 / 0 / 5,505 / 19; 0.0002829 | 5,505 / 0 / 0 / 5,505 / 19; 0.0002829 |
| fork 1 | 9,620 / 9,588 / 28 / 4 / 4; 0.0001018 | 5,530 / **0** / 0 / 5,530 / 19; 0.0002841 | 5,530 / 5,248 / 0 / 282 / 19; 0.0000479 |
| fresh 1 | 7,925 / 7,332 / 589 / 4 / 4; 0.0001493 | 4,370 / 4,096 / 0 / 274 / 19; 0.0000418 | 4,370 / 4,096 / 0 / 274 / 19; 0.0000418 |
| fork 2 | 9,620 / 9,616 / 0 / 4 / 4; 0.0000986 | 5,530 / 5,248 / 0 / 282 / 19; 0.0000479 | 5,530 / 5,376 / 0 / 154 / 19; 0.0000422 |
| fresh 2 | 7,925 / 7,332 / 589 / 4 / 4; 0.0001493 | 4,370 / 4,096 / 0 / 274 / 19; 0.0000418 | 4,370 / 4,096 / 0 / 274 / 19; 0.0000418 |
| fork 3 | 9,620 / 9,616 / 0 / 4 / 4; 0.0000986 | 5,530 / 5,376 / 0 / 154 / 19; 0.0000422 | 5,530 / 5,376 / 0 / 154 / 19; 0.0000422 |
| fresh 3 | 7,925 / 7,332 / 589 / 4 / 4; 0.0001493 | 4,370 / 4,096 / 0 / 274 / 19; 0.0000418 | 4,370 / 4,096 / 0 / 274 / 19; 0.0000418 |
| fork 4 | 9,620 / 9,616 / 0 / 4 / 4; 0.0000986 | 5,530 / 5,376 / 0 / 154 / 19; 0.0000422 | 5,530 / 5,376 / 0 / 154 / 19; 0.0000422 |
| fresh 4 | 7,925 / 7,332 / 589 / 4 / 4; 0.0001493 | 4,370 / 4,096 / 0 / 274 / 19; 0.0000418 | 4,370 / 4,096 / 0 / 274 / 19; 0.0000418 |
| fork 5 | 9,620 / 9,616 / 0 / 4 / 4; 0.0000986 | 5,530 / 5,376 / 0 / 154 / 19; 0.0000422 | 5,530 / 5,376 / 0 / 154 / 19; 0.0000422 |
| fresh 5 | 7,925 / 7,332 / 589 / 4 / 4; 0.0001493 | 4,370 / 4,096 / 0 / 274 / 19; 0.0000418 | 4,370 / **0** / 0 / 4,370 / 19; 0.0002261 |
| control 1 | 9,618 / **0** / 9,614 / 4 / 4; 0.0012042 | 5,529 / **0** / 0 / 5,529 / 19; 0.0002840 | 5,529 / **0** / 0 / 5,529 / 19; 0.0002840 |
| control 2 | 9,618 / 9,614 / 0 / 4 / 4; 0.0000985 | 5,529 / 5,376 / 0 / 153 / 19; 0.0000421 | 5,529 / 5,376 / 0 / 153 / 19; 0.0000421 |

## 7. Repetitions and variance

| Condition | N | Hits (read > 0) | Cache read: mean / median / sd / min–max (tokens) | Read share of input (hits) | First-call cost USD: mean / median / sd / min–max |
|---|---|---|---|---|---|
| Anthropic fork | 5 | 5 | 9,610.4 / 9,616 / 12.5 / 9,588–9,616 | 99.7–99.96 % | 0.0000992 / 0.0000986 / 0.0000014 / 0.0000986–0.0001018 |
| Anthropic fresh | 5 | 5 | 7,332 / 7,332 / 0 / 7,332–7,332 | 92.5 % | 0.0001493 / 0.0001493 / 0 / — |
| OpenAI fork (two trials) | 10 | 9 | 4,812.8 / 5,376 / 1,691.9 / 0–5,376 | 94.9–97.2 % | 0.0000675 / 0.0000422 / 0.0000761 / 0.0000422–0.0002841 |
| OpenAI fresh (two trials) | 10 | 9 | 3,686.4 / 4,096 / 1,295.3 / 0–4,096 | 93.7 % | 0.0000602 / 0.0000418 / 0.0000583 / 0.0000418–0.0002261 |
| Anthropic control (perturbed tool) | 2 | 1 (control 2 read control 1's entry) | 0 on the first perturbed request | — | 0.0012042 (first) |
| OpenAI control (perturbed tool) | 4 | 2 (each trial's control 2 read control 1's entry) | 0 on each first perturbed request | — | 0.0002840 (first) |

- N = 5 fork and 5 fresh children on Anthropic (one parent) and 10 and 10 on OpenAI (two parents, one per trial): the obligation's N ≥ 5 per arm per provider is met. Paid cells meet CONVENTIONS §9.2's N ≥ 3.
- Not-scorable: 0. Every call returned usage.
- OpenAI misses: one of ten forks (trial 1, fork 1, sent about 2 s after the parent's request started) and one of ten fresh children (trial 2, fresh 5). The replication's fork 1 hit, so the miss is not tied to the first fork. One miss each is consistent with K4's 8 of 9 OpenAI hits (K2 F3) and with routing that promises no hit (§10).
- Anthropic's stable tier (12 tool declarations plus the stable system block) is the 7,332 tokens the fresh children read; the context and history the fork inherits add 2,256 tokens (9,588 − 7,332).

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? | Evidence (rows) |
|---|---|---|---|
| Spawn mode (fork versus fresh) | fork / fresh | yes: fork reads the parent's whole prefix; fresh reads the stable tier only, on both providers | §6 fork and fresh rows |
| One word in one tool description (control) | unchanged / changed | yes: a changed tool declaration reads nothing on the first request, on both providers | §6 control 1 rows |
| Repeating an identical tail (identical fork tasks; identical controls) | first / later sibling | yes: later identical siblings also read the first sibling's tail (Anthropic forks 2–5 read 9,616 including fork 1's 28-token task; OpenAI 5,376 against 5,248; control 2 read control 1's write) | §6 |
| Anthropic B4 marker at the inherited end | always present on forks | not isolated (no fork arm without B4) | — |
| OpenAI `prompt_cache_key` | one per conversation, constant | not isolated (no keyless arm) | — |

## 9. Cost per paid batch

| Batch | Provider / model | Calls | Input tok (sum) | Cached-read tok | Output tok | Provider-reported cost | Computed cost (tokens × list price) | measure_kind | Pricing source + retrieved |
|---|---|---|---|---|---|---|---|---|---|
| L1 | Anthropic / `claude-haiku-5-5` | 13 | 116,553 (of which 22,175 cache write, 52 uncached) | 94,326 | 52 | not reported by the API | **0.003746** | estimate | `https://platform.claude.com/docs/en/about-claude/pricing.md`, 2026-10-26T03:01:03Z |
| L2 (two trials) | OpenAI / `gpt-5-nano` | 26 | 132,126 (of which 36,382 uncached) | 95,744 | 494 | not reported by the API | **0.002496** (0.001277 + 0.001219) | estimate | `https://developers.openai.com/api/docs/pricing`, 2026-10-26T03:01:04Z |

Total paid spend of the leg: **0.006242 USD** (estimate), 13 % of the planned worst case 0.048370 and 0.6 % of the approved reserve draw of 1.00.

## 10. Limitations and threats to validity

- **Small and cheap.** Two cheap models, one host, one afternoon, one or two parents per provider. The figures support a mechanism and a direction, not a C0 commitment (meta-plan §6.2).
- **Synthetic prompts.** Fictional, generated inputs; the stable tier dominates (about 76 % of the fork's input on Anthropic), so the fork's advantage over a fresh child is smaller here than for a parent with a long history. The cost advantage scales with the inherited context and history (§11).
- **Identical sibling tails.** All five forks carried the same task, so forks 2–5 also read fork 1's task entry. Real siblings with different tasks would each write their own task (Anthropic about 28 tokens each here), which changes the fork cost by about 0.0000035 USD per child at these prices.
- **Timing.** Every child started within about 15 seconds of its parent, well inside both providers' lifetimes. A background fork queued longer than the lifetime would miss (F5); not measured.
- **OpenAI routing.** Hits are not guaranteed; two misses in twenty child calls cannot estimate a miss rate. Each trial sent 13 calls in about 13 s, a burst rate above the documented 15 requests per minute (F5) though only 13 requests in total; whether that contributed to the two misses cannot be told from these data (OBS-W1-003).
- **Not isolated.** The Anthropic B4 marker and the OpenAI cache key were held constant (§8). Latency figures are incidental and `provisional`.
- **Prices.** Computed at list prices read on 2026-10-26; providers did not report cost.

## 11. Result and scope

- **Shows (mechanism, measured; live-executed on two providers):** a fork whose first request reuses the parent's recorded chunks byte-for-byte reads essentially the parent's whole prefix from the provider cache (Anthropic 9,588–9,616 of 9,620 input tokens, 5 of 5; OpenAI 5,248–5,376 of 5,530, 9 of 10), while a fresh child of the same plan reads only the stable tier (Anthropic 7,332 of 7,925, 5 of 5; OpenAI 4,096 of 4,370, 9 of 10). A one-word change in one tool declaration reads nothing. The pre-paid chunk-list check predicted every one of these outcomes.
- **Cost (first call, list price):** Anthropic fork 0.0000992 against fresh 0.0001493 (0.66×, because the fresh child must write its own context and task at the write premium while the fork writes only its task) and against 0.000964 for the same fork uncached at base input (an 89.7 % saving); OpenAI median fork 0.0000422 against median fresh 0.0000418 (about 1.0×; no write premium on this model, and the fork's 1,160 extra tokens are read at the cached rate), and 0.0002841 for an uncached fork (an 85 % saving per hit). A miss costs the uncached price.
- **Does not show:** misses after the cache lifetime; behaviour with different sibling tasks; the B4 marker's contribution; models with explicit OpenAI breakpoints (GPT-5.6 and later); any task outcome.

## 12. Hygiene

| Check | Result |
|---|---|
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` (default scope) | see the note's closing checks (run at the end of the unit) |
| Raw captures redacted (Authorization, x-api-key, api-key, cookie headers; env dumps) | yes: no headers are stored; `grep -c -i 'authorization\|x-api-key\|bearer'` over every `out/*/results.json` and `identity.json` returned 0 (2026-10-26T03:23Z) |
| Spike tree imports nothing from outside `spikes/W1-fork-cache/` except declared deps | yes: `node:` built-ins and `fetch` only |
| Child process environment | `launch.mjs` passes only `PATH`, `HOME` and the provider's key |
| Operator veto | `docs/planning/work/W1/STOP-PAID` checked absent before each paid run (heartbeats 03:20:43Z, 03:21:19Z, 03:22Z) |

Started 2026-10-26T03:17:48Z; finished 2026-10-26T03:23:13Z (summary written).

## 13. Proposed resource-log rows

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
W1,inference_usd,0.003746,USD,estimate,"anthropic/claude-haiku-5-5; 13 calls (spike W1-fork-cache L1, 1 parent, 5 fork, 5 fresh, 2 control); usage x list price (https://platform.claude.com/docs/en/about-claude/pricing.md retrieved 2026-10-26T03:01:03Z); reserve draw approved by the coordinator",2026-10-26T03:23:13Z
W1,inference_usd,0.002496,USD,estimate,"openai/gpt-5-nano; 26 calls (spike W1-fork-cache L2, two trials of 1 parent, 5 fork, 5 fresh, 2 control); usage x list price (https://developers.openai.com/api/docs/pricing retrieved 2026-10-26T03:01:04Z); reserve draw approved by the coordinator",2026-10-26T03:23:13Z
```
