# FIX.23 — An answer or a cancel sent while a held run is closing

- **Contract:** `docs/tickets/109c_FIX.23__answer-while-closing.md` (chain row 109c). Rulings 1 and 2 for FIX.23 and worker ruling 1 for FIX.23 bind beside it.
- **Base:** `stevenvitali/heniochos-spec1-t105b` at `649291d6`.
- **Branch:** `stevenvitali/heniochos-spec1-fix-23`. PR stacked (opened by the coordinator at landing).
- **ADR:** ADR-456.
- **Requirement ids stamped:** none.
- **Version:** `sdk` 0.21.0 to 0.21.1, a patch.
- **Layer:** fixture-verified. No paid, provider or non-loopback call was made in any process.
- harness: claude-code/claude-opus-5-6/xhigh

## Summary

When an engine restarts and resumes a run that is waiting for an approval, the resumed run leaves again at once and then spends a short time closing its servers and its egress broker. During that time the engine still held the run but could no longer act on it. A client that answered then was refused, or was told its approval was taken when nothing would act on it. A cancel sent then was lost.

Now such a call waits for the close to finish, and is then taken once, through the takeover ADR-339 already defines for a run that no engine drives.

**What the reviewer should know:**

1. **The change is in three files of `sdk`.** `kernel`, `authority`, `ledger`, `egress` and `contracts` are unchanged, and there is no new refusal code, export or dependency.
2. **A waiting call has no timer of its own.** It ends when the run's close ends, when the caller aborts it, or when the engine drains. A sidecar that never answers its stop would hold the call, as it already holds `runs/resume`. ADR-456 lists everything a close waits on, and none of it waits on the waiting call.
3. **A second defect is fixed with it.** A refused `runs/resume` made the engine forget a run it was still driving; its next approval was then denied.
4. **LV-02's `appr` job had a second cause for its stops,** in test code, and it is fixed too. The test child reported its aim and ran on, so a late kill landed on a run that had already parked. It now holds at its request. This amends ADR-434 decisions 7 and 11.
5. **Six findings are recorded and not fixed** (`LEDGER.md`, OPEN FINDINGS, owner REC.2). The one a client can meet: after a restart, `approvals/list` shows nothing for a parked run until a `runs/resume`.

## What changed

- **`packages/sdk/src/defaults/composed-run.ts`:** the signal (`DriveSignal`, :429) that says whether a run's drive can act on an answer or a cancel now, and where it shuts (`shutAt`, :673).
- **`composed-resume.ts`:** a resumed run's signal opens only when no approval is pending (:316). Two checks end a takeover that the drain has overtaken (:76, :134).
- **`composed-engine.ts`:**
  - `composedHost` (:237) keeps a run's drive and a resume's late handle apart, so a refused resume drops nothing;
  - `routed` (:875) takes an answer or a cancel in place, or has it wait its turn;
  - the drain's mark (:1170) is read by every takeover for an answer or a cancel, after its claim and after its build, and by `keep` (:673).
- **`packages/reference-agent/test/`** (tests only): `lv02-engine.child.ts`, `legs/lv02-kill.ts` and `legs/lv02.test.ts`.

## What a client now reads

Every call below was sent while the run was closing. "Takeovers" counts the run's resumes, the first one included.

| sent | before | now | takeovers | the run ends |
|---|---|---|---|---|
| an approve, or a deny | `unavailable`, `ledger_unavailable` | `success` | 2 | `completed` |
| an approve before the lease's release | `success`, and nothing drove the run on | `success` | 2 | `completed` |
| two approves | not run | `success`, then `already_resolved` | 2 | `completed` |
| an approve, then a cancel | not run | `success`, `success` | 2 | `cancelled`, the approval recorded |
| a cancel, then an approve | not run | `success`, then `closed` | 2 | `cancelled` |
| a cancel | `outcome-unknown`, or `run_not_driven` | `success` | 2 | `cancelled`, with its reason |
| an approve of a `shell` call | not run | `recovery_unsupported`, nothing appended | 1 | stays at its ask; its deny is then taken |
| an approve and a cancel, as the engine drains | not run | `unavailable`, `host_shutdown`, both | 1 | stays at its ask, and the drain completes |

**LV-02, over real child processes,** with the first answer sent from the takeover's last commit: refused in five replicates of five before the fix (T105b's reading), accepted in five of five now.

## Acceptance criteria

| AC | layer | cases | mutants, all killed |
|---|---|---|---|
| AC1 an answer in the span | fixture-verified | the approve and the deny, held at the close and at the release; the `shell` call | M1, the route reads the hold alone |
| AC2 an answer before the release | fixture-verified | held at the count and at the release | M2 and M2b, the signal opens too early |
| AC3 a driven run, and the hold | fixture-verified | a later ask in place; two refused resumes; a stopped run's signal | M3a, the hold dropped; M3b, never opens; M3c, does not shut |
| AC4 calls that wait together | fixture-verified | two answers; an answer with a cancel, in both orders; a resume that is refused or crashes; an abort | M4, not one at a time; M7, the abort not heard |
| AC5 a cancel | fixture-verified | held at the release and at the close; taken in place after a zero count | M5a, reads the hold alone; M5b, the drive not read again |
| AC6 the drain | fixture-verified | both calls waiting; four takeovers in progress; a start still building | M6a to M6d, each check removed |
| AC7 LV-02 | fixture-verified | `legs/lv02.test.ts`, five replicates | M8, AC1's; the hold's own (below) |
| AC8 nothing else changes | fixture-verified | the contract's landed files, before and after | – |
| AC9, and the universal AC | engineered | ADR-456, the LEDGER's lines, the run ledger's gap table | – |

- **The `sdk` cases** are in `packages/sdk/test/engine-answer-closing.test.ts` (24).
- **Each mutant** was built, ran against its named case alone, and failed it on the case's own assertion. The source was restored and checked by SHA256; none was committed.
- **The hold's mutant:** with the job's kill delayed by 500 ms and the children on the host's clock, all five snapshots end at the request with the hold, and all five end parked without it.

## Verification

The final gate ran on `90f5a157`, the final tree, from 2026-12-30T11:27:15Z to 12:35:44Z. One command ran at a time with `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`, on AC power, with no host sleep. Nothing was rerun, and nothing waited for disk or memory.

| command | result | free before: disk, memory |
|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 50/50, 0 cached, 35.5 s | 22.5 GiB, 29% |
| `TURBO_FORCE=true pnpm test:matrix` (forced) | v24.22.2 pass, 51/51, 0 cached, 24m40.0s; v26.13.0 pass, 51/51, 0 cached, 26m26.9s | 22.5 GiB, 30% |
| `pnpm format:check`, `pnpm lint:glossary` | clean | 28.0 GiB, 33% and 32% |
| `pnpm registry:check`, `pnpm schemas:check` | no drift | 28.1 GiB, 32% and 33% |
| `pnpm semver` | pass, 0 changes | 28.1 GiB, 33% |
| `TURBO_FORCE=true pnpm lint` | 51/51, 0 cached, 1m18.4s | 28.1 GiB, 32% |
| `pnpm api` | no drift | 27.4 GiB, 34% |
| `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` | 59/66, 6 not-run; red only on `scope-104.overlap-scan` (expected); `scope-107.secret-scan`, `plat-100.node-lines` and `plat-410.adoption-graph` passed | 27.4 GiB, 35% |

- **No** `sandbox runtime abort (ADR-408)`, `intern.c`, `SIGABRT` or "attempt 2 of 2" line in any output or in the 206 log copies kept beside the matrix and LV-11.

**The watched times** (v24 / v26; the full list is in the run ledger):

| file or case | v24 | v26 |
|---|---|---|
| `sdk` `engine-answer-closing.test.ts` (new) 24/24 | 71.6 s | 72.0 s |
| `legs/lv02.test.ts` (changed) 17/17 | 138.2 s | 118.7 s |
| its new `appr` case, five replicates | 20.0 s | 15.9 s |
| `legs/lv02-predicates.test.ts` 6/6, the 94-row case | 189.2 s | 222.0 s |
| `legs/lv02-matrix.test.ts` 12/12 | 114.2 s | 119.6 s |
| `sdk-composed-containment.test.mjs` 27/27 | 62.0 s | 63.6 s |
| the fence across two takeovers; T97b's death case; T94n.8's oracle case | 3,497; 1,274; 1,136 ms | 3,980; 1,507; 1,072 ms |
| krn-221; the census | 101.4; 31.2 s | 87.1; 39.0 s |
| suites: `reference-agent` (798 passed, 112 skipped); `sdk` (632, 1 skipped); the root tooling (747) | 969.9; 461.9; 482.5 s | 1,190.4; 524.7; 372.5 s |
| suites: `sandbox` (201); `evals` (51) | 14.9; 3.0 s | 13.6; 2.9 s |

- **LV-02's `appr` cases:** each passed on both lines, and no job stopped. In the 24 jobs whose snapshots' last record was read (18 alone, 2 in the test files before the gate and 4 in the gate), all 120 end at the request.
- **The contract's landed list,** before the first source edit and after the last: `sdk` 87/87 both times; `reference-agent` 93/93, then 94/94 with this ticket's case. No landed assertion changed.
- **ci:** none-declared (locally-green).
- **Host-path grep** before each commit: none.

## Lint and format exceptions

None: no lint directive, `prettier-ignore` or `@ts-expect-error` is added.

## Deferrals

- **Opened:** none. **Closed:** none.
- **OPEN FINDINGS:** T105b's approval defect is closed. The 2026-12-24 `appr` line takes a note. Six new lines, owner REC.2: a parked run's approvals not listed after a restart (also T115's); erasure's stop of a closing run; a sweep's run or a start that outlives a drain; an exited run's content port; an export that can deadlock with a resume; and the kernel's timer on a deadline more than about 24.8 days away.

## Size

Changed lines since the base, with the records, the version and the API report left out:

| file | added | removed |
|---|---|---|
| `sdk` `src/defaults/composed-engine.ts` | 195 | 62 |
| `sdk` `src/defaults/composed-run.ts` | 45 | 1 |
| `sdk` `src/defaults/composed-resume.ts` | 19 | 3 |
| `sdk` `test/engine-answer-closing.test.ts` | 625 | 0 |
| `sdk` `test/live-safety.test.ts` | 2 | 0 |
| `reference-agent` `test/lv02-engine.child.ts` | 66 | 1 |
| `reference-agent` `test/legs/lv02.test.ts` | 17 | 0 |
| `reference-agent` `test/legs/lv02-kill.ts` | 2 | 0 |

The total is 971 added and 67 removed, 1,038 in all, against about 1,750. The checkpoint measured 629, under its stop at 700.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
