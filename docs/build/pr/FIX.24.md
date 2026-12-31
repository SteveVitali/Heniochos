# FIX.24 — The production run's reasoning control, request-body bound, price table and envelope

- **Contract:** `docs/tickets/109e_FIX.24__production-run-controls.md` (chain row 109e). Ruling 1 and worker rulings 1 to 5 for FIX.24 bind beside it.
- **Base:** `stevenvitali/heniochos-spec1-t105d` at `77cdf3a5`.
- **Branch:** `stevenvitali/heniochos-spec1-fix-24`. PR stacked (opened by the coordinator at landing).
- **ADR:** ADR-461.
- **Requirement ids stamped:** none.
- **Layer:** fixture-verified. No paid, provider or non-loopback call was made in any process.
- harness: claude-code/claude-opus-5-6/xhigh

## Summary

The shipped `bin` could not be told four things that LV-10's paid runs need: to ask for no reasoning, to cap the size of a request, which price table to record costs from, and to hold a run to less than USD 2.00. An operator can now state all four in the installation's document, under `runs`. A document without them reads and runs as before.

**What the reviewer should know:**

1. **A guard changes.** `tooling/test/scripted-slot.test.mjs` proved that nothing in production binds the model client's wrapper slot, so no scripted client could be used there. It now admits exactly one binding: `controlledClient`, inside `productionRun`. Any second binding, other place or other form still fails, and the script's own names stay barred. Nine new in-memory mutants hold that. ADR-461 amends ADR-392 decision 4 for it.
2. **Both shipped definitions take the envelope,** not only the coding one. The `bin` refuses every `coding` start today, since its entry hands no test command on (see Deferrals), so a `bin` run meets the conversation definition.
3. **A changed envelope or price table strands an open run.** It is refused `definition_unavailable` at its resume until the old setting is back. That is intended, since a run never takes a limit it was not started under. The start-up sweep does not report it, which is already REC.2's.
4. **The contract was wrong on one point, and ADR-461 corrects it.** A run without a price table does not end `budget_unpriced`: the guard charges from the tariff, so the run completes with its call recorded as unpriced. AC3's mutant is therefore killed on the call's own cost record.
5. **I ran one command the ticket's rules did not allow.** Beside a probe that was asked for, I asked the packed `bin` for a `conversation` run, against "No production run is placed". No run was made: its store held no run, event or receipt, and no sandbox process was seen. The child exited by itself, and its files are gone.

## What changed

- **`packages/reference-agent/src/`**
  - `engine.ts`: the four members, their closed schemas, `controlsOf` (which also calls `budget`'s and `model`'s own checks), and `configured`, which binds the envelope and the digests into both shipped definitions. A host's own `definitions` beside either is refused.
  - `production.ts`: `controlledClient` with `asking` and `bodyBounded`, and `productionRun` handing on the table and the wrapper.
  - `target-manifest.ts`: the version and its digest.
- **`bin/heniochos-cli.mjs`:** its header comment only, in the same six lines.
- **`README.md`:** "The run controls", and the sentence on the wrapper in "The start".
- **Landed test files** (lines as they now stand; every other line is unchanged):
  - `test/composed-world.ts:272-278`, `:364-365`, `:426`, `:452-474`, `:486-489`, `:496`, and its imports: `production` and `document`, both off by default, and `bodies()`.
  - `test/headless-bin.test.ts:271-299`, and its imports and child helper (`:79`, `:96`): FIX.11a's configured case becomes the first of two rows, its title and assertions unchanged. The second row is a document that states the four members.
  - `test/production.test.ts:338-471` and `:217-221`, with its imports and `:54-58`: the invalid members, and one row for an unknown member of `runs`.
  - `tooling/test/scripted-slot.test.mjs:1-27` (its header and names), `:80-106`, `:110`, `:124-131` (the scan), `:165-178` (its cases) and `:219-245` (the nine mutants): note 1.
- **New:** `test/production-controls.test.ts`.
- **One landed case now passes for another reason.** `test/legs/lv05-evidence.test.ts:237` still expects `host_unbound`, but the build now differs as well as the store. The store check has its own cases (`legs/evidence.test.ts:195-198`).

## Acceptance criteria

| AC | layer | cases |
|---|---|---|
| AC1 `runs.reasoning` | fixture-verified | `production-controls`, "runs.reasoning", two cases |
| AC2 the body bound | fixture-verified | "runs.maxRequestBytes", eleven cases |
| AC3 `runs.prices` | fixture-verified | "runs.prices", three cases |
| AC4 `runs.envelope` | fixture-verified | "runs.envelope", ten cases |
| AC5 the checks | fixture-verified | `production`, "the production run's controls, checked", and the unknown `runs` member |
| AC6 the header comment | fixture-verified | `headless-bin`'s static case, and T105's P7, unchanged |
| AC7 the records | engineered | ADR-461, the notes, the version |
| the universal AC | engineered | the run ledger's gap table |

## Mutants

Each ran against its named case only, by a test-name filter, and built under `tsc`. Each failed its case on the case's own assertion. The source was restored and checked by SHA256, and none was committed but the scan's.

| for | mutants, all killed |
|---|---|
| AC1 | the member ignored; asked on `stream` alone; the backend's identity changed |
| AC2 | the bound dropped; one under; one over; an unread form admitted; a backend's own failure swallowed; the wrapper bound for `reasoning` alone |
| AC3 | the table dropped; the digests dropped; the conversation definition's digests left out; the wrapper bound for a table alone |
| AC4 | the envelope ignored; the conversation definition left out; the settings left out; the plan left out, read on the definition and on a run; the conflict's refusal dropped, for both members and for `prices` alone |
| AC5 | `runs` left open; the controls left open; `reasoning` left open; a bound of zero; a bound of NaN; a zero price divisor; a partial retry backoff; `budget`'s refusal unread; `model`'s refusal unread; a capability record without a model; the engine's own check dropped |
| the slot scan | nine forms, committed in memory beside M5 and M6 |

## Verification

The final gate ran on `94fafe9c`, the final tree, from 2026-12-31T07:52:48Z to 08:45:46Z. One command ran at a time with `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`, on AC power, with no host sleep. Nothing was rerun, and nothing waited for disk or memory.

| command, in order | result | free before: disk, memory |
|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 50/50, 0 cached, 26.1 s | 39.5 GiB, 28% |
| `TURBO_FORCE=true pnpm lint` | 51/51, 0 cached, 44.4 s | 39.5 GiB, 26% |
| `pnpm format:check` | clean, here and again at the end | 39.5 GiB, 23% |
| `TURBO_FORCE=true pnpm test:matrix` (forced) | v24.22.2 pass, 51/51, `Cached: 0 cached, 51 total`, 19m15.6s; v26.13.0 pass, 51/51, `Cached: 0 cached, 51 total`, 20m40.3s | 39.5 GiB, 24% |
| `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` | 59/66, 6 not-run; red only on `scope-104.overlap-scan` (expected); `scope-107.secret-scan`, `plat-100.node-lines` and `plat-410.adoption-graph` passed | 32.2 GiB, 28% |
| `pnpm lint:glossary`, `pnpm registry:check`, `pnpm schemas:check` | clean, no drift | 31.7 GiB, 27% |
| `pnpm semver` | pass, 0 changes against HEAD; against the base, `reference-agent` alone: required major, recorded major | 31.7 GiB, 27% |
| `pnpm api` | no drift | 31.7 GiB, 27% |

- **No** `sandbox runtime abort (ADR-408)`, `intern.c`, `SIGABRT` or "attempt 2 of 2" line in any output or in the 212 log copies.
- **The lowest readings** while a command ran: 31.2 GiB of disk and 18% of memory, both in the matrix.
- **The affected files:** a search of every test and tooling file found 124 that use or read a changed file, since `composed-world.ts` and the package's entry reach nearly all of the package's own. 70 ran alone before the gate and passed at their first run. The other 44 leg files, the composition census and the 9 real files ran only in the gate, where the real files skip with their flags unset.

**The watched times** (v24 / v26; the full list is in the run ledger):

| file or case | v24 | v26 |
|---|---|---|
| `production-controls.test.ts` (new) 26/26; its slowest case | 13.1; 3.0 s | 13.9; 3.1 s |
| `production.test.ts` 64/64; `headless-bin.test.ts` 10/10 (changed) | 1.0; 5.5 s | 1.0; 6.0 s |
| `tooling/test/scripted-slot.test.mjs` 13/13 (changed) | 0.2 s | 0.2 s |
| `lv10-prechecks.test.ts` 14/14, P2 and P7 among them | 20.6 s | 19.1 s |
| `legs/lv05-evidence.test.ts` 9/9; `legs/lv05-custody.test.ts` 5/5 | 228.0; 41.6 s | 250.0; 45.5 s |
| `legs/lv02.test.ts` 17/17; its slowest `appr` case | 94.8; 13.8 s | 117.1; 19.8 s |
| `sdk-composed-containment.test.mjs` 27/27 | 38.6 s | 39.3 s |
| the fence across two takeovers; T97b's death case; T94n.8's oracle case | 2,578; 823; 861 ms | 2,231; 843; 1,012 ms |
| krn-221; the census | 58.0; 19.9 s | 55.2; 19.3 s |
| suites: `reference-agent` (892 passed, 112 skipped); the root tooling (756) | 917.6; 227.4 s | 1,004.5; 224.1 s |
| suites: `sdk` (650, 1 skipped); `sandbox` (201); `evals` (51) | 342.3; 9.9; 1.7 s | 378.9; 8.9; 1.7 s |

- **ci:** none-declared (locally-green).
- **Host-path grep** before each commit: none.

## Lint and format exceptions

One directive, in a test: `test/production-controls.test.ts:182`, `eslint-disable-next-line require-yield -- the backend fails before its first part`. The case's stand-in backend must be a generator that throws before it yields. No `prettier-ignore` or `@ts-expect-error` is added.

## Deferrals

- **Opened:** none. **Closed:** none.
- **Noted, no flip:** D-T105-1 and D-T96b-3 (each met in part), and D-T101e-4.
- **OPEN FINDINGS:** three new lines.
  - The comment on `sdk`'s wrapper slot (`packages/sdk/src/defaults/model-route.ts:53`) says no document binds it. REC.2 owns it.
  - The shipped `bin` accepts `--test-arg` but refused the `coding` start that gave one (one probe). The coordinator owns it, then REC.2.
  - The leg jobs bind each HOST cell to their own job's build under the name LV-01, while SR-03 binds it to an LV-01 run at the same gate. No LV-01 run at GATE-LIVE-0 ran this build. The coordinator owns it before T105f's insert, then T121.

## Size

Lines changed since the base, with the records and the generated API report left out:

| file | added | removed |
|---|---|---|
| `test/production-controls.test.ts` (new) | 354 | 0 |
| `src/engine.ts` | 285 | 8 |
| `test/production.test.ts` | 155 | 1 |
| `src/production.ts` | 102 | 8 |
| `tooling/test/scripted-slot.test.mjs` | 80 | 11 |
| `test/composed-world.ts` | 42 | 4 |
| `test/headless-bin.test.ts` | 34 | 16 |
| `README.md` | 13 | 2 |
| `bin/heniochos-cli.mjs` | 5 | 5 |
| `src/target-manifest.ts` | 2 | 2 |
| `package.json` | 1 | 1 |

The total is 1,073 added and 58 removed, 1,131 in all, against about 1,750. The checkpoint measured 480, past its stop of 420, and worker ruling 4 let the work go on uncut to a next stop of 1,250.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
