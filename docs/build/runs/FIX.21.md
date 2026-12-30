# Run ledger: FIX.21, a ceiling's typed exit when the broker refuses a lease the guard could not size

- Harness: claude-code/claude-opus-5-6/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-30T12:51:38Z
- Spec: docs/tickets/109c_FIX.21__lease-ceiling-exit.md (SHA256 ede4521a…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-fix-23 at 7cded7c6a23b520bea4a1a7463dff8396fc826f8 (FIX.23's close 59ec0136 and the coordinator's insert of FIX.21)
- Branch: stevenvitali/heniochos-spec1-fix-21; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-30-FIX.21-worker-start.txt` (SHA256 93b92b1d…), worker prompt a65c9a4f…, chain notes cda8eb43…, ruling 1 for FIX.21 (dd906db1…). No subagents: the self-review and the gap analysis follow implement-spec's on-disk fallback (every changed file re-read from disk in full).
- Pins re-hashed at start, all matching: the START, the worker prompt, the chain notes, the contract, the spec 116c9cc4…, package-graph.csv 2213cb9f…, and the seven rulings and answers the START lists.
- Cap: `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run; `--maxWorkers=2 --testTimeout=120000 --hookTimeout=120000` on every direct vitest run; one test or gate command at a time.
- Offline: the composed cases send their model requests through the sidecar's broker to a loopback stub; fake credentials made at run time; `out/t101/STOP-PAID` and the round's journal untouched.

## Deferrals read

- `docs/tickets/DEFERRALS.md` read first. D-T101e-5, D-T90b-1 and D-T87a-5 take a note at the close and no flip (START rule 2). No row opens or flips.

## Requirements

1. Pa1, confirmed by probes before building, recorded in ADR-457.
2. The short key recorded by `renewLease` through the guard's renewal seams, only for a refused call.
3. The exit in `afterResponse`, in place of `budget_unpriced` and nowhere else.
4. Nothing else changes.
5. The cases, each with its mutant, and the two landed `sdk` ends moved.
6. ADR-457.
7. `budget`'s version, as `pnpm api` and `pnpm semver` size it.

## Acceptance criteria

| AC | layer | summary |
|---|---|---|
| AC1 | fixture-verified | a token-ceiling and a cost-ceiling run each end `budget_exhausted` naming their dimension at the call the lease could not cover |
| AC2 | fixture-verified | other refusals keep today's end; a forwarded call cut or failed with no usage keeps its own |
| AC3 | fixture-verified | the dimension is the short key's; with two, the guard's before-call order |
| AC4 | fixture-verified | INJ-10w's form: three refusals, the interrupt, then `budget_exhausted{cost_usd}` |
| AC5 | fixture-verified | nothing else changes |
| AC6 | engineered | the records |
| universal | agentic | the phase-gate AC |

## Pa1's readings

Probes over the landed source at 7cded7c6, before any source edit: a scratch test file, run from `packages/sdk/test` and removed after each run, that wrapped `renewLease` and `createExecutionGuard` at the module boundary and only observed. Every reading is as ruling 1 for FIX.21, points 2 and 3, expects.

| # | What was asked | What it read |
|---|---|---|
| 1 | a refused call (`model_calls: 1`), after `first` | the account's open reservations: the guard's own alone, no `lease-`; one attempt in flight; the renewal null; the broker's 403 `budget_exhausted` |
| 2 | a covered call held at the stub while the background ask finds the next lease short | the account shows a `lease-` reservation `dispatched` beside the guard's; the ask answered null; one attempt in flight |
| 3 | the usage each hands to `afterResponse` | the same for a refused call and for a forwarded one cut before its first event: `channel` `provider`, input and output `missing`, `not_reported` |
| 4 | the held call's own end today | a cancel: `cancelled`; a host stop: `suspended`, `host_shutdown`; the guard's verdict under both is `failed/budget_unpriced`, which the kernel sets aside |
| 5 | whether a live lease can leave `exposure` | no: `meter.ts:1003` lists every reservation not released, one drawn to nothing included (read) |

- **A `model_calls` ceiling does not give reading 2.** Under 12 calls the background ask at call 11 answered null with a lease live, but its size covered the call and the meter refused the reservation. So the held cases use a token ceiling and a request that grows.

## Plan

- Estimate after planning: about 45 raw in source and 140 in cases, 185 in all: about 629 at 3.4 and 537 at 2.9, under about 1,750: proceed, no PLAN-CHECK.
- Order: the short key and the exit with their `budget` cases and mutants; the checkpoint commit and its measure; the composed cases and the two moved ends; the version; ADR-457; the final gate; the close.

## Test matrix

`budget`'s cases are in `packages/budget/test/renewal.test.ts`, "the ceiling a lease falls short of". Each mutant was built (the build checked), run against its named case alone, and the source and the build restored by SHA256.

| AC | case | mutant, and what its case then read |
|---|---|---|
| AC1 | "ends the refused call on its total_tokens ceiling …" (one row for each of the five dimensions) | M1, the guard's mapping removed: `failed/budget_unpriced` |
| AC2 | "records nothing for a lease refused for another reason …" (the meter, a lost granter, a declining one, eight conflicts) | M2a, every unrenewed lease recorded: `budget_exhausted` |
| AC2 | "records nothing while a lease of the run is live …" | M2b, the live-lease check removed: `budget_exhausted{total_tokens}` |
| AC2 | "drops the record at a grant, and at its own attempt's charge …" | M2c, the record not bound to its attempt: the next call read `budget_exhausted`; M2f, a grant does not drop it: the same; M2g, the exit given to a priced call: a stop in place of `admit` |
| AC2 | "records nothing with no attempt in flight, with two, or where the exposure is not read" | M2d, an unread exposure taken as no lease; M2e, two attempts in flight taken as one: `budget_exhausted` in both |
| AC3 | the total_tokens row above | M3a, a fixed dimension: `cost_usd` |
| AC3 | "names the first of several short keys …" (each suffix of the order, the vector both ways round) | M3b, the vector's own order: `cost_usd` in place of `model_calls` |

## Progress

- 2026-12-30T13:00:59Z: the checkpoint, after deliverables 2 and 3 with their `budget` cases green (135/135) and the ten mutants above killed. **Measured: 236 changed lines** (`guard.ts` 31, `renewal.ts` 50, `renewal.test.ts` 155). Under 450, and every reading as the contract expects: recorded, and the run goes on. Unforced `pnpm lint` 51/51, `pnpm typecheck` 50/50 and `pnpm format:check` clean.
