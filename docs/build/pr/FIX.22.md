# FIX.22 — A composed run closes what it leaves open, and settles a stop nobody answered as one

- **Contract:** `docs/tickets/109c_FIX.22__composed-run-closing.md` (chain row 109c). Rulings 1 and 2 for FIX.22 bind beside it.
- **Base:** `stevenvitali/heniochos-spec1-fix-21` at `373ea183`.
- **Branch:** `stevenvitali/heniochos-spec1-fix-22`. PR stacked (opened by the coordinator at landing).
- **ADR:** ADR-458.
- **Requirement ids stamped:** none.
- **Versions:** `effects` 0.6.1 to 0.6.2 (one additive export), `sdk` 0.21.1 to 0.21.2 (behaviour). No range moves.
- **Layer:** fixture-verified. No paid, provider or non-loopback call was made in any process.
- harness: claude-code/claude-opus-5-6/xhigh

## Summary

Two records on a composed run did not say what had happened.

- **A run's end left records open.** A run that ended with a tool call still running, or with a call whose outcome nobody knew, wrote nothing about either. Now its last commit group settles and lists them, just before the run's terminal event.
- **A stop nobody answered was recorded as answered.** A file edit that ignored the kernel's stop was later settled `acknowledged: true`, although the kernel had recorded a hard stop. Now such a call settles `unknown{stop_unacknowledged}` before the run goes on.

**What the reviewer should know:**

1. **The run's terminal is always attempted.** If the closing records cannot be read or built, or make the group too large for the store, the run's own group is written alone. No other refusal is retried: a lost lease still suspends the run.
2. **`EffectGate` is unchanged.** `effects` gains one function, `closeWith`, which hands the closing group to the caller's own append, so the store's error keeps its code. The kernel is not touched.
3. **Credentials.** A dispatch still held at the end has its placement's credentials revoked `run-closed` before the last group. The wait is bounded by the stop grace.
4. **REQ-RUN-317 is still not met on the composed run.** An idempotent call that ignored its stop is not run again. It needs its own fix before T121 (ADR-458 decision 11).

## What changed

- **`packages/effects/src/gate.ts`:** `closeWith` (:1952) over `closeOver` (:1788) and `leftOpen` (:1820), which `EffectGate.close` now uses too. A close waits for the settles already sent, and the gate commits nothing while it writes.
- **`packages/sdk/src/defaults/composed-run.ts`:** `closingBefore` (:2540) passes a terminal's group through the gate, for the fresh writer (:2293) and the resumed one (:2054). `closedThrough` (:2578) holds the two fallbacks. `revokeHeld` (:793) bounds the revoke.
- **`packages/sdk/src/defaults/run-broker.ts`:** `closeDispatch` (:591). `settled` is unchanged.
- **`packages/sdk/src/defaults/run-tools.ts`:** `graced` (:318) gives a stopped call the kernel's grace, on the run's timer. The settle (:737) says `acknowledged` only where the call answered in time and its executor did not say otherwise.
- **Tests:** `effects`' `settlement.test.ts` (four cases), `sdk`'s new `composed-closing.test.ts` (eight), and `composed-tools.test.ts` (three) and `composed-mcp.test.ts` (one). `composed-support.ts` gains `shortGraces`.

**Changes to landed cases** (the five rulings 1 and 2 name; every other assertion kept):

| case | old reading | new reading |
|---|---|---|
| `reference-agent/test/legs/lv02-conditions.ts:299`, :346 | no resolution of the `unknown` | none made while the run ran; `run_close` is the closing group's |
| `reference-agent/test/lv02-kill.test.ts:33` | state `settled_unknown` | state `unresolved` |
| `reference-agent/test/lv10-prechecks.test.ts:223` | `gate.ts` lines 1761 to 1818 | lines 1781 to 1847 |
| `sdk/test/composed-held-attempt.test.ts:73` | the step's close directly before the turn's | the closing record between them |
| `reference-agent/test/legs/lv05-custody.ts:607` (`killCell`) | no `effects.*` record after the kill's dispatch | none but the closing group's own |

No other landed case changed.

## What each run now reads

| composed run | the terminal's group, in order | end | the `exec` placement's revokes |
|---|---|---|---|
| cancelled over a command no stop ends | `unknown{run_closed}`, `unresolved{run_close}`, turn closed, cancelled | `cancelled` | `settled`, then `run-closed` |
| the wall-clock ceiling over a running `shell`, on a fresh and on a resumed run | the same, ending `ledger.run.budget_exhausted` | `budget_exhausted{run_wall_ms}` | `settled`, then `run-closed` |
| completed on a resume over a call recovery left `unknown` | `unresolved{run_close}` first, completed last | `completed` | – |
| the gate cannot read the record at the close | the run's own group alone | `completed` | – |
| the store refuses the grown group as over its limit | turn closed, cancelled | `cancelled` | – |
| the store refuses the group for a lost lease | none | suspended `superseded`, as before | – |
| the revoke is never answered | the four records of the first row | `cancelled` | asked once, not answered |

| stopped call | its settle | the kernel's interrupt |
|---|---|---|
| an `edit` that answers no stop | `unknown{stop_unacknowledged}`, once, before the interrupt | `hard` |
| a command that ends by itself after the grace | `unknown{stop_unacknowledged}` | `hard` |
| an MCP request that times out as the stop lands | `unknown{stop_unacknowledged}` | `cooperative` |
| an `edit` that answers within the grace | `timeout{cooperative, acknowledged: true}` | `cooperative` |

## Acceptance criteria

| AC | layer | cases | mutants, all killed |
|---|---|---|---|
| AC1 a run's end settles and lists what it left | fixture-verified | `composed-closing` 62, 63, 69 | the terminal appended past the gate (two cases) |
| AC2 a completed resume lists its `unknown` | fixture-verified | 64 | the resumed terminal past the gate |
| AC3 `closeWith` over the gate alone | fixture-verified | `settlement`, four cases | the wait dropped; the closing flag dropped; the error wrapped; the flag kept after a failed write |
| AC4 the terminal is always attempted | fixture-verified | 65, 66, 67, 68 | the preparation's error passed through; `group_over_limit` passed through; the revoke's wait unbounded; any refusal retried alone |
| AC5 a held dispatch's revoke | fixture-verified | 62, 63, 69 | the revoke dropped, fresh and resumed |
| AC6 an `edit` that answers no stop | fixture-verified | `composed-tools` 62, 63 | the landed settle; the grace on the host's timer; the call left while its command runs; late only with no command running |
| AC7 the kept answer | fixture-verified | `composed-mcp` 71; `composed-tools` 57 and 64 | the rewrite restored; every stop recorded unacknowledged |
| AC8 nothing else changes | fixture-verified | the forced matrix | – |
| AC9 the fixture reports | fixture-verified | LV-02's and LV-05's fixture jobs, re-run, compared and restored | – |
| AC10, and the universal AC | engineered | ADR-458, the versions, the records, the run ledger's gap table | – |

- **Each mutant** was built, ran against its named case alone, and failed it on the case's own assertion. The source and the build were restored and checked by SHA256; none was committed.
- **Two cases go beyond the contract's list:** `composed-tools` 63 and 64. No landed composed case read a call that answers within the grace, which AC7 expects one to.

## The fixture reports (AC9)

No claim, cell, reading or outcome moved. Only store record counts did, each by this fix's own closing records: LV-02 `mid` by 3, `b3` by 6 (over FIX.20's reading of 677) and `c02c` by 1; LV-05 `j1`, `j2` and `j3` by 2 each. The committed reports are unchanged.

## Verification

The final gate ran on `26aa05ae`, the final tree, from 2026-12-30T23:00:27Z to 23:51:42Z. One command ran at a time with `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`, on AC power, with no host sleep. Nothing was rerun, and nothing waited for disk or memory.

| command | result | free before: disk, memory |
|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 50/50, 0 cached, 45.3 s | 22.3 GiB, 22% |
| `TURBO_FORCE=true pnpm test:matrix` (forced) | v24.22.2 pass, 51/51, 0 cached, 20m43.6s; v26.13.0 pass, 51/51, 0 cached, 18m20.1s | 22.3 GiB, 23% |
| `pnpm format:check`, `pnpm lint:glossary` | clean | 22.9 GiB, 32% |
| `pnpm registry:check`, `pnpm schemas:check` | no drift | 22.9 GiB, 32% |
| `pnpm semver` | pass, 0 changes against HEAD; against the base, `effects`' additive export needs the move it has | 22.9 GiB, 32% |
| `TURBO_FORCE=true pnpm lint` | 51/51, 0 cached, 43.5 s | 22.9 GiB, 33% |
| `pnpm api` | no drift | 22.9 GiB, 31% |
| `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` | 59/66, 6 not-run; red only on `scope-104.overlap-scan` (expected); `scope-107.secret-scan`, `plat-100.node-lines` and `plat-410.adoption-graph` passed | 22.9 GiB, 31% |

- **No** `sandbox runtime abort (ADR-408)`, `intern.c`, `SIGABRT` or "attempt 2 of 2" line in any output or in the 153 log copies kept beside the matrix and LV-11.
- **Memory** read 17% free twice during the matrix's first five minutes, and the run went on.

**The watched times** (v24 / v26; the full list is in the run ledger):

| file or case | v24 | v26 |
|---|---|---|
| `sdk` `composed-closing.test.ts` (new) 8/8 | 9.7 s | 7.6 s |
| `sdk` `composed-tools.test.ts` 15/15; `composed-mcp.test.ts` 10/10; `composed-held-attempt.test.ts` 2/2 (changed) | 22.6; 12.0; 3.6 s | 22.7; 11.0; 3.0 s |
| `effects` `settlement.test.ts` (changed) 20/20 | 0.3 s | 0.2 s |
| `legs/lv02-conditions`; `lv02-kill`; `legs/lv05-custody`; `lv10-prechecks` (changed) | 27.5; 11.5; 48.8; 20.9 s | 22.6; 10.5; 38.8; 17.9 s |
| `legs/lv10.test.ts`; `lv10-cancel`; `lv10-guards`; `lv10-spend` | 36.3; 27.7; 11.7; 11.8 s | 27.8; 25.0; 9.6; 10.2 s |
| `legs/lv02.test.ts` 17/17; `legs/lv02-predicates.test.ts` 6/6 | 101.9; 154.2 s | 88.7; 140.4 s |
| `sdk-composed-containment.test.mjs` 27/27 | 41.2 s | 37.2 s |
| the fence across two takeovers; T97b's death case; T94n.8's bad patch | 2,514; 943; 993 ms | 2,286; 1,016; 947 ms |
| krn-221; the census | 89.0; 27.6 s | 67.6; 20.2 s |
| suites: `reference-agent` (798 passed, 112 skipped); `sdk` (650, 1 skipped); the root tooling (747) | 934.4; 362.4; 298.0 s | 835.0; 339.9; 245.2 s |

- **ci:** none-declared (locally-green).
- **Host-path grep** before each commit: none.

## Lint and format exceptions

None: no lint directive, `prettier-ignore` or `@ts-expect-error` is added.

## Deferrals

- **Opened:** none. **Closed:** none. **Notes, no flip:** D-T40-2, D-T94n.3-1, D-T69-6, D-T105-1.
- **OPEN FINDINGS:** T105a's lines on REQ-RUN-342 and on the contradicting stop are closed; its line on REQ-RUN-317 takes a note and stays open; one new line, owner REC.2: on the composed run the kernel's deadline for an MCP tool is the envelope's `toolCallMs`.

## Size

934 changed lines since the base (847 added, 87 removed), with the records, the versions, the README and the API reports left out: source 372, cases 562. The checkpoint after part A measured 695.

| file | added | removed |
|---|---|---|
| `packages/effects/src/gate.ts` | 128 | 44 |
| `packages/effects/src/index.ts` | 1 | 0 |
| `packages/effects/test/settlement.test.ts` | 98 | 0 |
| `packages/reference-agent/test/legs/lv02-conditions.ts` | 7 | 2 |
| `packages/reference-agent/test/legs/lv05-custody.ts` | 6 | 1 |
| `packages/reference-agent/test/lv02-kill.test.ts` | 2 | 2 |
| `packages/reference-agent/test/lv10-prechecks.test.ts` | 1 | 1 |
| `packages/sdk/src/defaults/composed-run.ts` | 68 | 20 |
| `packages/sdk/src/defaults/run-broker.ts` | 13 | 0 |
| `packages/sdk/src/defaults/run-tools.ts` | 84 | 14 |
| `packages/sdk/test/composed-closing.test.ts` (new) | 289 | 0 |
| `packages/sdk/test/composed-held-attempt.test.ts` | 6 | 2 |
| `packages/sdk/test/composed-mcp.test.ts` | 32 | 0 |
| `packages/sdk/test/composed-support.ts` | 9 | 0 |
| `packages/sdk/test/composed-tools.test.ts` | 103 | 1 |

🤖 Generated with [Claude Code](https://claude.com/claude-code)
