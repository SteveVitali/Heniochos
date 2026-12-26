# Run ledger: FIX.20, a verify hold that no input answers ends the run

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-25T23:45:29Z
- Spec: docs/tickets/107h_FIX.20__held-verify-ends-run.md (SHA256 d0dde297…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-t103h at bc12eba8d159911549c4193c90315e73cda1115d (T103h's close 93f02664 and the coordinator's insert of FIX.20)
- Branch: stevenvitali/heniochos-spec1-fix-20; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-25-FIX.20-worker-start.txt` (SHA256 30904ac4…), worker prompt a65c9a4f…, chain notes d5f5a267…, rulings 1 and 2 for FIX.20 (4f309672…, f9bbff8d…). No subagents: the self-review and the gap analysis follow implement-spec's on-disk fallback (every changed file re-read from disk in full).
- Pins re-hashed at start, all matching: the START, the worker prompt, the chain notes, the contract, the spec 116c9cc4…, package-graph.csv 2213cb9f…, rulings 1 and 2 for FIX.20, worker ruling 2 for T103h (e7f569af…), PAID-GO-4 T103h (aacad125…), the operator's cached-gate answer (8454cb1b…), worker ruling 2 for T103d (e3d74f6e…), ruling 2 for T95 (76881533…), worker ruling 6 for T100e (ee570818…), the diagnosis's return (b65c9df4…) and its diff (ca99c7f2…), the review's return (c95579fd…).
- Cap: `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run; `--maxWorkers=2 --testTimeout=120000 --hookTimeout=120000` on every direct vitest run; one test or gate command at a time.
- Offline: T44's recorded exchanges or the kernel's stand-ins as every run's transport, egress denied; the fixture key and fake values made at run time; no real case; `out/t101/STOP-PAID` and the round's journal untouched.

## Status

- 2026-12-25T23:45:29Z: branch made from bc12eba8, clean. `out/t101/STOP-PAID` present, untouched. LEDGER CURRENT STATE: nextTicket FIX.20, chainTip stevenvitali/heniochos-spec1-t103h.
- 2026-12-25T23:49:20Z: host load 52.75 / 54.95 / 52.87, 21 GiB free, swap 4,030 of 5,120 MB, battery power; last Sleep 2026-12-25 06:17:39Z, Wake 06:17:57Z (none since).
- Baseline: `kernel` `test/completion.test.ts` 22/22 at bc12eba8 (4.9 s).

## Deferrals read

- `docs/tickets/DEFERRALS.md` read first. No row names FIX.20 as its owner or trigger; no row opens or flips (the contract; START rule 2). The two OPEN FINDINGS lines FIX.20 closes are the LEDGER's T103h line of 2026-12-25T21:58:17Z (the continue turn's assistant-prefill 400) and INJ-02t's line of 2026-12-23T23:41:10Z; the three lines appended at the insert (2026-12-25T23:35:09Z) stay open.

## Requirements

1. A held decision (an `escalate` with no drafts and no feedback, read inside the section and carried on `Settled`) with no input pending commits `[ledger.turn.closed awaiting_input (directive kept), ledger.run.failed]` as one group: `verification_unavailable`, `instrument`, errorClass `verification_held`, through `verify.unavailable`.
2. An `escalate` with drafts or feedback commits its drafts and continues as landed.
3. A held decision with an input pending closes the turn `awaiting_input`; the input opens the next turn (SD-130); a later finish is asked again (ADR-283).
4. The comments at `complete` and `reopen` say so, citing FIX.20 and ADR-442.
5. The cases: `kernel`'s (AC1 to AC3), `sdk`'s held-attempt case 1, `reference-agent`'s INJ-02t case; each with its mutant.
6. AC8's fixture readings re-run, every moved count recorded, `docs/build/reports/lv02-g0-fixture/` restored.
7. ADR-442; `kernel` 0.13.1 (`package.api.json`'s `version` only); the two CLOSED lines; BUILD_INDEX `107h.0a`; the LEDGER advanced.

## Acceptance criteria

| AC | layer | summary |
|---|---|---|
| AC1 | fixture-verified | a hold no input answers ends the run typed in its close's group, both paths |
| AC2 | fixture-verified | a pending input still opens the next turn |
| AC3 | fixture-verified | only verify's hold ends the run; a feedback-only escalate continues |
| AC4 | fixture-verified | the composed path and INJ-02t read the typed end |
| AC5 | fixture-verified | nothing else changes; no API drift beyond the version |
| AC6 | fixture-verified | AC8's moved counts recorded, the committed directory restored |
| AC7 | engineered | the records |
| universal | agentic | the phase-gate AC |

## Plan

- Estimate after planning: about 135 raw (kernel source +18, kernel cases +90, `sdk` +11, `reference-agent` +16): about 459 at 3.4 and 392 at 2.9, under about 700: proceed, no PLAN-CHECK.
- Order: the kernel's escalate branch and the held flag; the kernel's cases; the dist build; `sdk`'s and `reference-agent`'s readings; the mutants; AC8's fixture re-run; the version and `pnpm api`; ADR-442; the final gate; the close.

## Test matrix

| AC | case | mutant |
|---|---|---|
| AC1 | `completion.test.ts` "ends failed/verification_unavailable · instrument in its awaiting_input close's group on both paths, with or without an input port…" | M1, the landed `continue` (the branch removed) |
| AC2 | `completion.test.ts` "with a follow-up pending, the hold closes its turn awaiting_input…" | M2, the hold ending the run with an input pending |
| AC3 | `completion.test.ts` "an escalate with feedback and no drafts is no hold…", with the landed `:248`/`:642` cases | M3a, every escalate with no input pending ending the run; M3b, the drafts-only condition |
| AC4 | `sdk` `composed-held-attempt.test.ts` case 1; `reference-agent` `legs/lv02-conditions.test.ts` INJ-02t | M4, the landed `continue` (kernel dist rebuilt under it) |
| AC5 | the forced matrix; `pnpm api` | — |
| AC6 | `lv02-job.test.ts -t "GATE-LIVE-0 jobs.*fixture"` with `LV02_JOB=fixture` | — |

## Progress

- Deliverable 1 written (`kernel` `src/kernel.ts`: the `held` flag on `Settled` at :2261, set in the section at :2304–2316, the escalate branch's end at :2362–2375, the comments at `complete` :2274–2276 and `reopen` :2381–2384); kernel cases appended; kernel dist rebuilt (`tsc -p tsconfig.build.json`).
- `kernel` `test/completion.test.ts` 25/25 with the fix (22 at the base); `sdk` `test/composed-held-attempt.test.ts` 2/2 before and after its change; `reference-agent` INJ-02t 1/1 (22.0 s) with its changed reading.
- Lint (eslint on the four files) and typecheck (`kernel`, `sdk`, `reference-agent`) clean; `pnpm lint:glossary` clean (9,862 lines).
- Mutants M1 to M4 killed (Evidence log). AC8's fixture re-run done and the committed directory restored (Evidence log).
- `kernel` 0.13.1; `pnpm api` (25/25 tasks): only `packages/kernel/api/package.api.json`'s `version` moved; `pnpm semver` pass (0 changes); `api:check` no drift.
- ADR-442 written; `adr-index.sh docs/adr` (TMPDIR and the `mktemp` shim; the shim's empty-argument case printed two `bad array subscript` lines on the first run, fixed, and the rerun wrote the same one-row index change cleanly).
- Development runs, all green at load 52–60: the kernel suite 24 files 420/420 (36.9 s); `sdk` `composed-held-attempt`, `composed-exec-turn`, `composed-interrupt`, `composed-resumed-turn` 10/10 (10.7 s); tooling `completion-gate`, `verify-integrity`, `strategies-kernel`, `strategies-command-path`, `api-report` 25/25 (31.4 s), and `binders`, `kernel-acceptance`, `kernel-resume`, `sdk-verification`, `tools-acceptance` 16/16 (5.8 s); `reference-agent` `legs/lv02-conditions.test.ts` 8/8 (57.8 s).
- The validator in tree mode: no violations (147 warnings, none FIX.20's).
- Size, measured (formatted, `git diff --numstat`): `kernel` `src/kernel.ts` +24/−3; `test/completion.test.ts` +100/−1; `sdk` `test/composed-held-attempt.test.ts` +11/−0; `reference-agent` `test/legs/lv02-conditions.test.ts` +24/−4. Counted total 167 (+159/−8), under about 700. Not counted: `package.json` and `package.api.json` (1/1 each), ADR-442, the records.
- No trace line: no landed ticket in this chain writes `runs/<ID>.trace.jsonl`, and the binding prompt's close names the three validator runs only.

## Gap table

(at the gap analysis)

## Evidence log

- **Mutants** (each against its named case only by `-t`, `src/kernel.ts` restored from a scratch copy and checked by SHA256 `adb93f98…` after each; none committed):
  - M1, the landed `continue` (the branch's condition `false`): AC1's case fails at `completion.test.ts:748`, the exit `completed` where `failed/verification_unavailable` is expected.
  - M2, the hold ending the run with an input pending (`if (settled.held)`): AC2's case fails at `:795`, the exit `failed` where `completed` is expected.
  - M3a, every escalate with no input pending ending the run (the `held` test dropped): the landed `:257` (base `:248`) and `:651` (base `:642`) fail at `:262` and `:669`, and the feedback-only case at `:811`, each on its exit assertion.
  - M3b, the drafts-only condition (`decision.drafts.length === 0`): the feedback-only case fails at `:811`; `:257` and `:651` pass.
  - M4, M1 built into `kernel`'s dist (`tsc` exit 0, the dist read with the mutated branch), then the dist rebuilt from the restored source and read back: `sdk` case 1 fails at `composed-held-attempt.test.ts:85` (the landed exit `failed/budget_unpriced` · policy); `reference-agent` INJ-02t fails at `lv02-conditions.test.ts:235` (the landed `ledger.run.budget_exhausted`, cause `subject`).
- **AC8 at fixture** (deliverable 3): from `packages/reference-agent`, `env -i PATH=<worktree node bin>:/usr/sbin:/usr/bin:/bin HOME=<scratch> TMPDIR=<scratch> LV02_JOB=fixture vitest run test/lv02-job.test.ts -t "GATE-LIVE-0 jobs.*fixture" --maxWorkers=2 --testTimeout=120000 --hookTimeout=120000`, no key name set (presence check), 2026-12-25T23:58:26Z to 2026-12-26T00:02:01Z: 6 passed, 42 skipped (mid 48.4 s, b4 27.3 s, b3 89.1 s, appr 30.3 s, c02c 14.7 s, after the gate 2.4 s). Host before: load 60.44, 24 GiB free, swap 4,030 of 5,120 MB, battery; after: load 59.29, 25 GiB free, the same swap; no Sleep, Wake or DarkWake line in the window. The rewritten `docs/build/reports/lv02-g0-fixture/` was copied to scratch, read against the committed copy (`git archive HEAD`), then restored (`git checkout -- docs/build/reports/lv02-g0-fixture/`, `git status --porcelain docs/build/reports/` empty); `lv02-g0/` not written.
  - **Moved:** `b3` r5's end `ledger.run.budget_exhausted` (`steps`; 98 `continue` turns, 99 calls, as T103h's run 3 and diagnosis read it) → `ledger.run.failed` (`verification_unavailable`), 3 calls, no `continue` turn; its trial `subject`/`score`/`scored` → `instrument`/`not-scorable`/`scored`. `b3`'s final store: checked records 1,962 → 677, scan records 2,996 → 1,125, blobs 919 → 333. `b3`'s report: the attempt artifact digest of r5's 27 cells (`lv02/INJ-02t/b3/r5` and 26 `lv02/b3/r5/REQ-*`), r5's records having changed. `claims.json`: the five input digests and the seal (every report's bytes move with their clocks on any re-run).
  - **Unmoved:** every cell's outcome (r5's 27 `passed`), `b3`'s `readings` (94), `notScorable` (2), `held` (0), `hold` (2); the claim rows (124 pass, 41 hold, 432 not-run, 358 not claimed at this gate, 1 expected-not-scorable), LV-02's own 94 rows 43 / 12 / 39 and the spine 4 / 1 / 6; the job records `completed`; `mid`, `b4`, `appr` and `c02c` only by their clocks (`observedAt`, the attempts' `startedAt`/`endedAt`). The other jobs' runs as T103h's fixture reading (b3 r1–r4 `completed`/`submitted`, INJ-02e and INJ-02s at r1, INJ-02k at r2, INJ-02l at r3, INJ-02t at r5 observed; resume → fence → settle 43→44→50 each), each environment `{key: true, second: false, afterHold: false, afterJob: false}`.

## Evidence report

(at the close)
