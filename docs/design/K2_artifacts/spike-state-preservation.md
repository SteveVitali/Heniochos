# Spike measurement sheet — K2 / state-preservation

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `K2` / `state-preservation` |
| Question answered (one sentence) | Can a model-free fixture show, with an oracle that has teeth, that a compaction chain carrying a deterministic state block preserves the declared task-critical state, keeps tool-call pairs intact, keeps every off-context handle resolvable, keeps the stable prefix byte-identical, and replays, resumes and forks to byte-identical requests, whatever the summariser returns? |
| Claim type | mechanism (deterministic correctness of a contract and of its oracle; no performance claim) |
| Spike code | `spikes/K2-state-preservation/` (uncommitted WIP at measurement; file digests in §5) |
| Author / session | K2 worker (wave 3, `synthesize-spec mode=run`, fresh context) |
| Started / finished | 2026-10-22T22:55:54Z (tree started, WIP heartbeat) / 2026-10-22T23:00:35Z (final 5-rep run read back) |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | Linux 6.18.44-fc-v140 x86_64 (cloud VM, Firecracker microVM), from `uname -srm` |
| CPU / RAM | Intel Xeon Processor @ 2.80GHz, 4 vCPU (`/proc/cpuinfo`, `nproc`) |
| Runtime versions | Node `v22.22.0` (the VM's preinstalled Node) |
| Dependency versions | none: the spike imports only `node:crypto`, `node:fs`, `node:path`, `node:url`; no lockfile exists because there is nothing to lock |
| Remote services | none |
| Credentials used | none |
| Network conditions | not used |

## 3. Budget pre-flight

n/a (local only, $0; no model is called).

## 4. Commands

```sh
# from the repo root
node spikes/K2-state-preservation/run.mjs --reps 5      # exit 0 = every honest config passes, every mutant killed, crash case ok, deterministic
```

## 5. Inputs

| Input | Path or description | sha256 | Notes |
|---|---|---|---|
| Scenario | `spikes/K2-state-preservation/inputs/scenario.json` | `198908c31b220afaaed738e63a917b13e5e0cedf63b8036bd26ad34bb02d13e9` | Scripted coding run: 2 principal inputs (with two constraints), deployment facts, 13 tool calls (reads, edits, two large test outputs spilled to `out:1`/`out:2`, two todo writes), two failed validator verdicts; 3 more steps after compaction. 12,000-token window, trigger 0.8, target 0.45. No secrets, no proprietary material. |
| Entry point | `run.mjs` | `53d273f154ee5aa8d167dc81c4113a75ce5ebc1ebead6275ef75d28dcf9cce1b` | |
| Library | `lib/ledger.mjs` · `lib/state.mjs` · `lib/assemble.mjs` · `lib/compact.mjs` · `lib/oracle.mjs` | `24389b13…ba05c` · `7c62ffd8…cf13` · `3fe2b1ca…eb0` · `83543699…a05c` · `6651b9e4…8497` | 566 lines in all (full digests: `sha256sum` output in the WIP heartbeat at 2026-10-22T23:00:35Z) |

### What the fixture implements (how to reproduce, not product code)

- **Ledger model.** Runs are lines of `(runId, seq)` events; captured content sits in a content store addressed by digest; a fork is a new run whose lineage is the parent's events strictly before the fork position (R2 F15, REQ-RUN-201). Kinds used: `ledger.input.received`, `context.message.appended`, `model.call.completed` (purposes `main` and `compaction`), `effects.effect.settled` (with `spill` handle bindings), `verify.validation.recorded`, `context.compaction.recorded`.
- **Assembler.** Tiers stable (system plus tool declarations) → context (AGENTS.md block) → history (P-transcript fold with overlays) → volatile (a step-count notice that never enters history). One chunk per message, each with a digest.
- **State manifest.** A fold over facts only: task (first input), later principal inputs, modified and read files (from effect classes), latest todo state, latest verdict per validator with its output handle, delivered deployment facts, and every bound handle with size and label. Rendered as `<task-state>` lines.
- **Strategies.** `summarize-oldest` (summary through a recorded `model.call.completed{purpose:'compaction'}`), `evict-to-handle` (model-free receipt), `clear-tool-results` (placeholders naming a handle), and tiered chains that re-measure after each strategy and stop at the target. The chain runner always appends the state block and binds a `hist:<n>` handle to every covered span. Overflow runs are model-free (summarisers disabled, target 50 % of the rejected history).
- **Summariser stubs.** `faithful` (partial but correct), `empty` (""), `lossy` ("Working on it."), `hallucinating` (wrong file, false "all tests pass", a false permission to edit `tests/`).
- **Oracle checks.**
  - C1: every pre-compaction manifest line is in the post-compaction manifest and verbatim in the rendered request.
  - C2: no orphan tool result and no call without its result.
  - C3: every handle printed before is printed after, every printed handle resolves to an `ok` blob, no handle id is bound twice in a lineage.
  - C4: stable and context tier chunk digests are unchanged across the compaction.
  - C5: a fresh process folding the JSON-serialised log renders a byte-identical request.
  - C6: history tokens are at or below the target.
  - C7: within the new epoch, each request's non-volatile chunk list is a prefix of the next request's.
  - C8: every pre-compaction item no longer shown verbatim is inside a handle the request names (a spilled result keeps its own handle).
  - R1 (resume): a fresh process renders the same next request and binds a new spill handle without collision.
  - F1 (fork after compaction): the child's first request equals the parent's request at the fork point, parent handles resolve to the same blobs in the child, and a new child handle does not collide.
  - F2 (fork before compaction): the child sees no overlay and its request has intact pairs.
  - Crash case: a crash between the recorded summary call and the compaction event; resume re-plans the compaction with a summariser that throws if called.
- **Mutants** (each must be killed by at least one check): M1 no state block; M2 cut point that ignores pairing; M3 in-memory handle counter that restarts on resume; M4 handle counter that restarts in a fork; M5 timestamp in the system prompt; M6 summary regenerated at render time instead of read from the record; M7 clearing without binding a handle.

## 6. Raw results

Configurations: 8 honest chains × 2 triggers (threshold, overflow) × 5 repetitions = 80 runs; 7 mutants × 5 repetitions = 35 runs. Rows below are repetition 1 (repetitions 2–5 are identical; §7).

| Condition / arm | Strategies applied | Total tokens before → after | History tokens before → after (target) | Outcome | Checks failed |
|---|---|---|---|---|---|
| summarize/faithful [threshold] | summarize-oldest | 10,249 → 1,757 | 10,010 → 1,518 (5,161) | pass | — |
| summarize/faithful [overflow] | summarize-oldest (model-free mode) | 10,249 → 1,741 | 10,010 → 1,502 (5,005) | pass | — |
| summarize/empty [threshold] | summarize-oldest | 10,249 → 1,732 | 10,010 → 1,493 (5,161) | pass | — |
| summarize/empty [overflow] | summarize-oldest (model-free) | 10,249 → 1,741 | 10,010 → 1,502 (5,005) | pass | — |
| summarize/lossy [threshold] | summarize-oldest | 10,249 → 1,736 | 10,010 → 1,497 (5,161) | pass | — |
| summarize/lossy [overflow] | summarize-oldest (model-free) | 10,249 → 1,741 | 10,010 → 1,502 (5,005) | pass | — |
| summarize/hallucinating [threshold] | summarize-oldest | 10,249 → 1,753 | 10,010 → 1,514 (5,161) | pass | — (see §10: semantic contradiction is not detectable) |
| summarize/hallucinating [overflow] | summarize-oldest (model-free) | 10,249 → 1,741 | 10,010 → 1,502 (5,005) | pass | — |
| evict [threshold] | evict-to-handle | 10,249 → 1,741 | 10,010 → 1,502 (5,161) | pass | — |
| evict [overflow] | evict-to-handle | 10,249 → 1,741 | 10,010 → 1,502 (5,005) | pass | — |
| clear+evict [threshold] | clear-tool-results (target reached; evict skipped) | 10,249 → 4,041 | 10,010 → 3,802 (5,161) | pass | — |
| clear+evict [overflow] | clear-tool-results | 10,249 → 4,041 | 10,010 → 3,802 (5,005) | pass | — |
| tiered clear+summarize/lossy [threshold] | clear-tool-results | 10,249 → 4,041 | 10,010 → 3,802 (5,161) | pass | — |
| tiered clear+summarize/lossy [overflow] | clear-tool-results | 10,249 → 4,041 | 10,010 → 3,802 (5,005) | pass | — |
| tiered clear(keep 8)+summarize/empty [threshold] | clear-tool-results + summarize-oldest | 10,249 → 1,789 | 10,010 → 1,550 (5,161) | pass | — |
| tiered clear(keep 8)+summarize/empty [overflow] | clear-tool-results + summarize-oldest (model-free) | 10,249 → 1,798 | 10,010 → 1,559 (5,005) | pass | — |
| M1 no state block (on summarize/lossy) | summarize-oldest | 10,249 → 1,547 | 10,010 → 1,308 | killed | C1, C3, C8 |
| M2 pair-splitting cut (on evict) | evict-to-handle | 10,249 → 3,210 | 10,010 → 2,971 | killed | C2 (orphan tool result `run-A-c12`) |
| M3 resume counter reset (on summarize/lossy) | summarize-oldest | 10,249 → 1,736 | 10,010 → 1,497 | killed | R1 (handle collision after resume) |
| M4 fork counter restart (on summarize/lossy) | summarize-oldest | 10,249 → 1,736 | 10,010 → 1,497 | killed | F1 (collision in fork lineage; parent `out:1` resolves differently) |
| M5 timestamp in system (on summarize/lossy) | summarize-oldest | 10,259 → 1,746 | 10,010 → 1,497 | killed | C4, C5, C7, F1 |
| M6 unrecorded summary (on summarize/lossy) | summarize-oldest | 10,249 → 1,719 | 10,010 → 1,480 | killed | C5, C7, R1, F1 |
| M7 clear without handle (on clear+evict) | clear-tool-results | 10,249 → 3,858 | 10,010 → 3,619 | killed | C8 (cleared results unreachable) |
| Crash between summary record and compaction event | summarize-oldest, resumed | — | — | pass | summary served from the ledger once (`served=1`); compaction event body and next request byte-identical to the uncrashed run |

Raw output: `spikes/K2-state-preservation/out/results.json` holds all 115 runs with per-check failure strings, token counts and request digests. The measurement run wrote it at 2026-10-22T23:00:28.625Z (sha256 `7f8104ba7c3e71c6bbceae97603ce36e9f37455c7e5e01a6209c8bca88e257b4`). A later 1-repetition check overwrote it, so the 5-repetition run was repeated at 2026-10-22T23:24:34.275Z with identical outcomes (80/80 pass, 35/35 killed, deterministic, crash case ok). The file now on disk has sha256 `d76beeba8c87c9c9b86bb292a7933043c1257c5cb5d0e0cf62208263862842a2`; the digests differ only through the embedded timestamp.

## 7. Repetitions and variance

| Condition | N | Result | Variance |
|---|---|---|---|
| Each honest configuration × trigger (16 cells) | 5 each | 80 of 80 pass | none: the post-compaction request digest is identical across the 5 repetitions in every cell (`deterministic: true`); one stable-tier digest across all honest threshold runs |
| Each mutant (7 cells) | 5 each | 35 of 35 killed | none (same checks fail in every repetition) |
| Crash case | 1 | pass | deterministic by construction |

No timing was measured; no warm-up applies. No not-scorable outcomes.

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? | Evidence (rows) |
|---|---|---|---|
| `clearToolResults.keepPairs` | 2, 8 | yes: with 2 the chain stops after clearing (history 3,802); with 8 clearing is insufficient and the chain escalates to summarise (history 1,550) | the clear+evict and tiered rows in §6 |
| summariser stub | faithful, empty, lossy, hallucinating | yes on request bytes (history tokens 1,518 / 1,493 / 1,497 / 1,514); no on any preservation check (by design: the state block does not depend on the summary) | summarize rows in §6 |
| trigger reason | threshold, overflow | yes: overflow switches summarise to its model-free mode and shrinks the target to 50 % of the rejected history | `[overflow]` rows |
| `keepRecentTokens` | 1,500 only | not tested (one value) | — |

## 9. Cost per paid batch

n/a (no paid calls).

## 10. Limitations and threats to validity

- **Synthetic run, heuristic tokens.** The scenario is scripted, and token counts use `ceil(chars / 4)`, not a provider tokenizer. The figures show mechanism, not realistic compression ratios.
- **Semantic preservation is out of reach of this oracle.** The hallucinating summariser passes, because the deterministic state block still carries the true facts, but the summary's false statements (wrong file, "all tests pass", a fake permission) stay in the request beside it. Whether a model trusts the state block over the summary is a behavioural question for the live probe (OBS-K2-001), not something a fixture can settle.
- **Simplified seams.** The fixture's ledger is in memory with JSON round-trips standing in for a crash; there is no fence, chain hash or encryption. Fork lineage folds through the parent (by reference), which is one of the two options left to R4.
- **Not exercised:** `context.edit.recorded` rewinds, erased or redacted content states, provider-native compaction, hosted participants, the volatile budget notice beyond a step counter, multiple compactions per run, and cache behaviour at a real provider.

## 11. Result and scope

- **Shows (mechanism, fixture-verified):** for this scenario, each of the 16 honest chain-and-trigger cells preserved every declared state item verbatim (C1), kept pairs (C2), kept handles printed and resolvable (C3, C8), kept the stable and context tiers byte-identical (C4), replayed, resumed and forked to identical requests (C5, R1, F1, F2), stayed within the epoch prefix rule (C7) and met the target (C6). This held whatever the summariser returned, and every mutant of the contract was detected by at least one check.
- **Does not show:** that any real summariser keeps semantic state (decisions, hypotheses), that a model acts on the state block, or anything about cost, cache hits or task success.

## 12. Hygiene

| Check | Result |
|---|---|
| Secrets sweep over the spike tree and this sheet | recorded in the note's closing run (0 hits) |
| Raw captures redacted | n/a (no network, no credentials) |
| Spike tree imports nothing from outside `spikes/K2-state-preservation/` | yes (Node built-ins only) |

## 13. Proposed resource-log rows

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
K2,sandbox_usd,0,USD,actual,"K2 spike state-preservation: local Node fixture only, no model calls and no paid services; cost 0 local",2026-10-22T23:00:35Z
```
