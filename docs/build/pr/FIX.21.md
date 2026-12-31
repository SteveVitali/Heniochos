# FIX.21 — A ceiling's typed exit when the broker refuses a lease the guard could not size

- **Contract:** `docs/tickets/109c_FIX.21__lease-ceiling-exit.md` (chain row 109c). Ruling 1 for FIX.21 and worker ruling 1 for FIX.21 bind beside it.
- **Base:** `stevenvitali/heniochos-spec1-fix-23` at `7cded7c6`.
- **Branch:** `stevenvitali/heniochos-spec1-fix-21`. PR stacked (opened by the coordinator at landing).
- **ADR:** ADR-457.
- **Requirement ids stamped:** none.
- **Version:** `budget` 0.4.1 to 0.4.2, a patch.
- **Layer:** fixture-verified. No paid, provider or non-loopback call was made in any process.
- harness: claude-code/claude-opus-5-6/xhigh

## Summary

A run's model calls each need a lease on its budget, sized at a tenth of what remains. When a tenth no longer covers one call, the broker refuses the call. The run then ended `failed`, `budget_unpriced`, which does not say that it had met its token or cost ceiling.

Now such a run ends `budget_exhausted` and names the ceiling.

**What the reviewer should know:**

1. **This is a budget check, and nothing is loosened.** The run ends at the same call as before, the refused call is charged as before, and no lease is sized differently. Only the name of the end changes.
2. **The change is in two files of `budget`.** `kernel`, `sdk`, `egress` and `contracts` keep their source, and there is no new refusal code, export or dependency.
3. **`observed` can be far below `limit`.** The lease falls short at a tenth of what remains. In the fixture a 73,000-token ceiling ends the run at 9,517.
4. **One race is accepted** (worker ruling 1, ADR-457). If the provider's answer to a forwarded call reaches the broker before that call's own background renewal has read the account, and the next lease is short, the run's end is named for the ceiling and not for what ended the call. Forced, this happened for a provider error, a host stop and a cancel. Not forced, it was not seen in 50 provider errors. A host stop caught this way ends a run that could have been resumed; such a run, resumed, ended on the same ceiling at its first call.

## What changed

- **`packages/budget/src/renewal.ts`:** where a lease's size does not cover the call, `shortOf` (:108) finds the dimension that fell short, and the renewal hands it to the guard, only while no lease of the run is live (`noneLive`, :133). The size rule is unchanged.
- **`packages/budget/src/guard.ts`:** the guard keeps that dimension with its one attempt in flight (:1400) until the attempt is charged or a lease is granted. `unpricedStop` (:811) answers `budget_exhausted` for it in place of `budget_unpriced`, and nowhere else.
- **Tests:** `budget`'s `renewal.test.ts` (ten cases); `sdk`'s new `composed-ceiling.test.ts` (five) and one more in `composed-interrupt.test.ts`; `lease-support.ts` gains a provider error's answer at the stub, and `enveloped`, moved from the interrupt's file.

**Changes to landed cases** (ruling 1, point 7; each under `model_calls: 1`, every other assertion kept):

| case | old end | new end |
|---|---|---|
| `sdk/test/composed-lease.test.ts:118`, the refused call | `failed`, `budget_unpriced` | `budget_exhausted{model_calls}`, limit 1, observed 1 |
| `sdk/test/composed-interrupt.test.ts:122`, the third refusal's interrupt | `failed`, `budget_unpriced` | the same; its terminal's kind is now `ledger.run.budget_exhausted` |

No other landed case changed.

## What each run now reads

| run on the brokered fixture route | end | limit | observed |
|---|---|---|---|
| a token ceiling, call 2 refused | `budget_exhausted{total_tokens}` | 73,000 | 9,517 |
| a cost ceiling, call 2 refused | `budget_exhausted{cost_usd}` | USD 0.07 | USD 0.000007 |
| INJ-10w's form: three refusals in one call, then the turn's interrupt | `budget_exhausted{cost_usd}` | USD 0.02 | 0 |
| a cancel of a covered call, after its background ask found the next lease short | `cancelled`, unchanged | – | – |
| a host stop, the same | suspended `host_shutdown`, unchanged | – | – |
| a provider's 500, the same | `failed`, `budget_unpriced`, unchanged | – | – |

In the first two, one call is forwarded and one refused with the broker's 403, no call follows, and no reservation is left open.

## Acceptance criteria

| AC | layer | cases | mutants, all killed |
|---|---|---|---|
| AC1 the token and cost ceilings | fixture-verified | `composed-ceiling` 81 and 82; `budget`'s row for each of the five dimensions | the guard's mapping removed |
| AC2 every other refusal, and a forwarded call's own end | fixture-verified | `composed-ceiling` 84, 85 and the provider error; `budget`'s cases for the meter, a lost and a declining granter, eight conflicts, a live lease, no attempt or two, an unread account, a grant, a later call | every unrenewed lease recorded; the live-lease check removed; the record not bound to its attempt; a grant that keeps the record; an unread account taken as no lease; two attempts taken as one; the exit given to a priced call |
| AC3 the dimension | fixture-verified | each suffix of the order, with the vector both ways round | a fixed dimension; the vector's own order |
| AC4 INJ-10w's form | fixture-verified | `composed-interrupt`, the `cost_usd` form | the broker's refusal suppressed |
| AC5 nothing else changes | fixture-verified | the forced matrix | – |
| AC6, and the universal AC | engineered | ADR-457, the notes, the version, the run ledger's gap table | – |

- **Each mutant** was built, ran against its named case alone, and failed it on the case's own assertion. The source and the build were restored and checked by SHA256; none was committed.

## Verification

The final gate ran on `48b20dfc`, the final tree, from 2026-12-30T13:22:27Z to 14:11:20Z. One command ran at a time with `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`, on AC power, with no host sleep. Nothing was rerun, and nothing waited for disk or memory.

| command | result | free before: disk, memory |
|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 50/50, 0 cached, 27.1 s | 27.5 GiB, 33% |
| `TURBO_FORCE=true pnpm test:matrix` (forced) | v24.22.2 pass, 51/51, 0 cached, 18m20.2s; v26.13.0 pass, 51/51, 0 cached, 18m30.9s | 27.4 GiB, 30% |
| `pnpm format:check`, `pnpm lint:glossary` | clean | 27.3 GiB, 32% |
| `pnpm registry:check`, `pnpm schemas:check` | no drift | 27.3 GiB, 32% |
| `pnpm semver` | pass, 0 changes | 27.3 GiB, 32% |
| `TURBO_FORCE=true pnpm lint` | 51/51, 0 cached, 48.4 s | 27.3 GiB, 32% |
| `pnpm api` | no drift | 27.3 GiB, 30% |
| `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` | 59/66, 6 not-run; red only on `scope-104.overlap-scan` (expected); `scope-107.secret-scan`, `plat-100.node-lines` and `plat-410.adoption-graph` passed | 27.3 GiB, 31% |

- **No** `sandbox runtime abort (ADR-408)`, `intern.c`, `SIGABRT` or "attempt 2 of 2" line in any output or in the 102 log copies kept beside the matrix and LV-11.

**The watched times** (v24 / v26; the full list is in the run ledger):

| file or case | v24 | v26 |
|---|---|---|
| `sdk` `composed-ceiling.test.ts` (new) 5/5 | 7.6 s | 7.7 s |
| `sdk` `composed-lease.test.ts` (changed) 16/16; `composed-interrupt.test.ts` (changed) 3/3 | 12.4; 1.9 s | 11.9; 2.0 s |
| `legs/lv10.test.ts`; `lv10-cancel`; `lv10-guards`; `lv10-prechecks` | 32.0; 26.4; 11.3; 19.2 s | 31.0; 25.9; 9.7; 18.7 s |
| `legs/lv02.test.ts` 17/17; `legs/lv02-predicates.test.ts` 6/6 | 94.3; 150.4 s | 94.0; 143.3 s |
| `sdk-composed-containment.test.mjs` 27/27 | 34.7 s | 36.9 s |
| the fence across two takeovers; T97b's death case; T94n.8's oracle case | 2,237; 787; 741 ms | 2,264; 1,060; 779 ms |
| krn-221; the census | 57.6; 20.2 s | 58.2; 20.3 s |
| suites: `reference-agent` (798 passed, 112 skipped); `sdk` (638, 1 skipped); the root tooling (747) | 847.9; 327.3; 233.3 s | 864.3; 329.5; 228.5 s |

- **ci:** none-declared (locally-green).
- **Host-path grep** before each commit: none.

## Lint and format exceptions

None: no lint directive, `prettier-ignore` or `@ts-expect-error` is added.

## Deferrals

- **Opened:** none. **Closed:** none. **Notes, no flip:** D-T101e-5, D-T90b-1, D-T87a-5.
- **OPEN FINDINGS:** one new line, owner REC.2: the accepted race, with its closure.

## Size

444 changed lines since the base (413 added, 31 removed), with the records, the version and the API report left out: source 60, cases 384. The checkpoint measured 236.

| file | added | removed |
|---|---|---|
| `packages/budget/src/guard.ts` | 29 | 2 |
| `packages/budget/src/renewal.ts` | 27 | 2 |
| `packages/budget/test/renewal.test.ts` | 155 | 0 |
| `packages/sdk/test/composed-ceiling.test.ts` (new) | 158 | 0 |
| `packages/sdk/test/composed-interrupt.test.ts` | 21 | 17 |
| `packages/sdk/test/composed-lease.test.ts` | 7 | 7 |
| `packages/sdk/test/lease-support.ts` | 16 | 3 |

🤖 Generated with [Claude Code](https://claude.com/claude-code)
