# FIX.4 — The plaintext export's capturing run

- **Spec:** `docs/tickets/099a_FIX.4__disclosure-owner-index.md` (SHA256 `03646272…`, the START's pin), unedited.
- **Branch:** `stevenvitali/heniochos-spec1-fix-4`, base `stevenvitali/heniochos-spec1-t98a` at `ff77e98a` (FIX.4's insert, on T98a's close `834d2407`). PR stacked (opened by the coordinator at landing).
- **Commits:**
  - the change (`fix(sdk): charge a plaintext export to the run that captured its selection (FIX.4, ADR-386)`, `964730e6`): `sdk`'s two `src` files, `test/engine-disclosure.test.ts`, `sdk` 0.17.5 with its package report, ADR-386 and the ADR index;
  - then the close (`docs(build): close FIX.4`): the run ledger, this body, DEFERRALS, BUILD_INDEX and LEDGER.
- **ADR:** ADR-386 records the index's list per scope in header-commit order under one serial order, the capturing run read from the records with the forms not taken, the two refusals and the principal check, the census, the 2fb3e4ef settlement, and what it leaves (D-FIX.4-1's `owners`, D-FIX.4-2's readings). It refines ADR-363 (decisions 1, 5, 7 and 11) and ADR-311's owner index, and amends none.
- **Requirement ids:**
  - **REQ-DX-110** (spec :4472), stamped as a part; it stays indexed to T94. The composed engine's plaintext export reserves its disclosure budgets on the account of the run that captured its selection, of the caller's principal, never on a later run's, in a scope several runs share; a selection no one run captured is refused before anything is reserved (ADR-386 decisions 1 to 3). Its layer: fixture-verified (AC1 to AC8); no LV cell is claimed, and the LV-01 leg (D-T70-1, T101) stays its owner's.
  - **Bound, not stamped:** REQ-SEC-716 (:1778, T43's; the budgets reserved before a disclosure is prepared, now on the capturing run's account), REQ-RUN-221 (:1505, T33's) and REQ-RUN-487 (:1632, T71's; the shared scopes the census reads), and REQ-PLAT-528 (:2566, T83's; the export reservation, unchanged and after `take`).

## Summary

The composed engine charged a plaintext `content/export` to the last run of the selection's erasure scope. Runs share a scope (one conversation; a child or fork with its parent or source), so an export of a completed run's results was charged to whichever run committed a header last: silently to another run's account and slot, or, after a start refused after its header, to an account that never opened, answering `success` with no item (`stopped: disclosure_budget_exhausted`), T97c.1's observation (D-T97c.1-3). Now the export is charged to the run that captured its selection.

- **The index** (`composed-engine.ts`). `owning` maps each erasure scope to every run of it, each once, in header-commit order. The commit hook's `index` calls run in one serial order, a promise chain (`indexing`). The start-up scan keeps the store's order, confirmed as creation order (`ledger/src/sqlite.ts:453`, `ORDER BY id`; `ledger/src/memory.ts:128`, a map's insertion order). `owners` is unchanged.
- **The resolver** (`composed-engine.ts`'s registry input). It awaits the index's pending work, then reads each of the scope's runs' committed records under the export call's signal, collecting digests with `ledger`'s public `referencedDigests`, and stops at the first run that references every selected digest.
- **The rule** (`run-disclosure.ts`, `capturingRun`, exported from the module and not from `src/index.ts`). The first covering run is charged if it is the caller's principal's. Otherwise the export is refused, with nothing reserved, recorded or decrypted:
  - another principal's covering run, a call with no principal, or an item no record references: `forbidden`, "an export needs current read authority over every item", at `["selection"]`;
  - every item referenced, but by no one run: `bounds_exceeded` at `["selection"]`;
  - a scope with no indexed run: the landed `forbidden`, with no path.
- **`take` and `ending`** (`run-disclosure.ts`). `ending` records the authenticated call's principal beside its slot. `take` calls the resolver after the landed one-scope and empty-selection checks and before the slot, so nothing is held before it answers. `open`, `revoke`, `erase`, `revokeAll` and `resuming` are unchanged.
- **Unchanged:** `owners` and every owner check (D-FIX.4-1); `engine-content.ts`; every other package; every `sdk` public export.

## Deviations

None. Every deliverable is built as the contract gives it, and no coordinator ruling moved one; the named cut (AC2's child form, AC3's shared item) was not taken. The points the contract left to the worker are recorded in ADR-386 (decision 5):
- the helper is `capturingRun`, and the serial index is a promise chain;
- the start-up order is the store's, as confirmed;
- the commands are `/fixture/bin/only-a`, `/fixture/bin/both` and `/fixture/bin/only-b`, each echoing its own path;
- the legs sit in `engine-disclosure.test.ts`, whose mocks pass through, so there is no new file and no `TESTS` entry;
- AC2's child form is kept: the ledger admits a header-only child naming A as its `parent`, in another conversation, and the case asserts its scope is A's.

AC4's other-principal run X is started by `composed-support.ts`' `runScripted` with its `edit` setting `spec.principal` to `principal-2`. That is a direct `startComposedRun` over the engine's store, the contract's form. `ending` reads `call.principal?.subject.principal`: `subject` is required on the principal's type, so the optional read is on `call.principal`, which the three stub cases' empty call lacks. `build-trace.py record` was not run, as at every earlier ticket in this build: it reads the session transcripts and task records the START keeps this run from reading.

## The landed assertions this change touches

Only the three `owning` stubs change (AC6), each to `async (refs) => ok({ run: { scope: SCOPE, run: refs[0]?.erasureScope }, principal: "principal-1", conversation: "c-1" })`, naming the same run. Every assertion of their cases is unchanged. Each file that reads the changed paths passes unchanged over `sdk` 0.17.5 (AC7):
- **`sdk`:** `test/engine-disclosure.test.ts`' 15 landed cases, its two-scope `bounds_exceeded` among them (two engine runs, so two scopes); `test/engine-export.test.ts`; `test/engine-erasure.test.ts`; `test/engine-access.test.ts`; `test/engine-governance.test.ts`; `test/composed-secret-use.test.ts`; `test/eval-path.test.ts`; `test/composed-engine.test.ts`; and every other `sdk` case: 556 passed and 1 skipped (the env-gated `broker-overhead.test.ts` case, as landed), 6 of them new, on each Node line.
- **`reference-agent`:** `test/headless-gate.test.ts` and `test/headless.test.ts`, with every other case: 202/202 on each Node line.
- **The kits:** T97c.1's census (`tooling/test/secret-census-run.test.mjs`, `secret-census: clean`, op-t97c1-1 delivered), `tooling/test/sdk-composed-containment.test.mjs` and `tooling/test/sdk-composed-macos.test.mjs`, in the forced matrix's tooling leg.

`engine-support.ts`, `composed-support.ts`, `erasure-support.ts` and `governance-support.ts` are unchanged.

## Acceptance criteria

| AC | layer | evidence |
|---|---|---|
| AC1 | fixture-verified | A (`only-a`) completes; R, with the user layer's `secret.use` grant at `exposure: "process-env"`, exits `feature_unavailable` with `ledger.run.created` on its stream and an empty `acct-R`. A's export of its two settled results (its shell result and its verifier's) answers `delivery: "plaintext"`, `items: 2`, and the destination holds them. `acct-A` gains exactly `reserve` and `release` of `disclosure-<decision>`, and `acct-R` gains nothing. At base: `items: 0` |
| AC2 | fixture-verified | A completes. Beside `parkedBeside(e, A)`, A's export is on `acct-A` with the parked run's account unchanged. Beside a header-only child (`parent: { run: A }`, another conversation, its scope asserted equal to A's), the same, both others unchanged. At base: `items: 0` |
| AC3 | fixture-verified | A runs `only-a` then `both`; B runs `both` then `only-b`; both complete. `referencedDigests` over each run's payloads: A-own in A's records only, the shared item in both under one digest, B-own in B's only. A-own is charged to A, B-own to B and the shared item to A, the other account unchanged in each. At base: A's leg charged to `acct-B` |
| AC4 | fixture-verified | in AC3's world, [A-own, B-own] is refused `bounds_exceeded` at `["selection"]`, and A-own with a zero digest `forbidden` with the reason at `["selection"]`. The counts of decisions, system records, `acct-A` and `acct-B` are unchanged, and nothing is delivered. In a world of its own, X (`principal-2`) runs, then `parkedBeside(e, X)`, and `principal-1`'s export of X's results is refused `forbidden` with the reason. Decisions, system and X's `principal-2` account are unchanged, and nothing is delivered. At base: neither leg refused, and the other-principal export records a decision and a system record |
| AC5 | fixture-verified | the table over `capturingRun`, its reads recorded. Unreferenced: `forbidden` at `["selection"]`, reading r1 and r2. No run: `forbidden` with no path, no read. Split: `bounds_exceeded` at `["selection"]`. Two referencing: r1, reading r1 only. Another principal's covering run: `forbidden`, reading r3 and not r4. No principal: `forbidden`, no read |
| AC6 | fixture-verified | the three stubs reshaped, every assertion unchanged; the seven mutants below |
| AC7 | fixture-verified | the files above pass unchanged; fake credentials only; § Host safety |
| AC8 | fixture-verified | § Verification |
| AC9 | engineered | ADR-386 |
| AC10 | engineered | D-T97c.1-3 flipped DONE (§ 5.3's form, the close's full stamp) and D-FIX.4-2 opened, in the close commit |

**AC3's items.** The digests are keyed per world, so they differ from run to run. One probe run read:
- A-own (`only-a`'s output): `hmac-sha256:89b1707e…`, referenced by A's records only;
- the shared item (`both`'s output): `hmac-sha256:b52a04db…`, referenced by both runs' records;
- B-own (`only-b`'s output): `hmac-sha256:288b1d0f…`, referenced by B's records only.

The case asserts these relations on every run.

## Mutants

Each was applied to `sdk`'s `src` alone. Then `sdk`'s `dist` was rebuilt (`tsc -p tsconfig.build.json`, exit 0, so the mutated module builds and loads). The file was run with a `-t` filter naming the mutant's cases (HOME a scratch root). The source was then restored byte-exact (`cmp`) and `dist` rebuilt before the next mutant. None is committed. The final pass ran at 2026-12-12T08:53:42Z to 08:54:15Z, against the test file as committed.

| mutant | diff | failing cases | the failure |
|---|---|---|---|
| M1, the index back to last write wins | `const listed = owning.get(at) ?? [];` → `const listed: OwningRun[] = [];` | AC1, AC2, AC3 | AC1 and AC2: the export refused (`undefined` result) where it should deliver; AC3: A-own refused |
| M2, the resolution back to the scope's last run | `return ok(runs.at(-1))` before `capturingRun` | AC1, AC2, AC3 | AC1 and AC2: `items: 0`; AC3: A-own charged to `acct-B` |
| M3, the scope's first run, no coverage check | `return ok(runs[0])` before `capturingRun` | AC3 (B leg), AC4 | AC3: B-own charged to `acct-A`; AC4: the unreferenced leg not refused |
| M4, "any" for "every" | `wanted.every(…)` → `wanted.some(…)` | AC4 (span) | the span delivered, not refused `bounds_exceeded` |
| M5, a not-found answer falling back to the last run | the final `: unread` → `: ok(runs[runs.length - 1])` | AC4 (unreferenced), AC5 | AC4: the forged item taken on the last run, B (a decision, two system records and two entries on `acct-B`); AC5: r2 where `forbidden` |
| M6, the principal check removed | `run.principal === principal ? ok(run) : unread` → `ok(run)` | AC4 (other principal), AC5 | AC4: delivered, X's account 7 → 9 entries; AC5: r3 where `forbidden` |
| M6b, the resolver given the capturing run's principal | the engine's input finds the covering run first and passes its principal as the caller's | AC4 (other principal) | delivered, X's account 7 → 9 entries |

M1 and M2 fail on each case's first `chargedTo`: AC2's parked leg, and AC3's A-own leg. A probe copy, with those legs removed and restored byte-exact after, showed both mutants also failing AC2's child leg and AC3's shared leg on their own `chargedTo` assertions. So every leg the contract names for M1 and M2 is killed.

## Host safety

- **No network:** `engine-disclosure.test.ts` imports `./no-network.js` first, as landed. No run reached a non-loopback address.
- **No provider call and no real `sandbox-exec`:** every case runs on `engineWorld`'s fixture backend, with scripted exchanges and fake credentials only. The real kits ran only in the gate's matrix, as landed.
- **Isolation:** each case runs on `engineWorld`'s per-test temporary root, and nothing reads the real home. Every test, mutant and gate run of mine set `HOME` to a scratch root. There is no wall-clock sleep in the cases: every wait is `runScripted`'s exit or the engine's own.
- **Processes:** only my own, each ended; no Docker, no account, no publication.

## Deferrals

- **Flipped DONE:** D-T97c.1-3, in § 5.3's form, with the close's full stamp (the row already held 2026-12-12). AC1 shows a completed run's export delivered after a start refused after its header, and AC1 and AC3 show the reserve and release on the exporting run's own account, never a later run's. ADR-386 names what it leaves.
- **Opened (kind D, REC.2):** D-FIX.4-2, ADR-386's readings (1) to (7). Reading (7) names AC2's child form as kept, and the named cut was not taken, so it adds no reading.
- **Untouched:** D-FIX.4-1.

## Versions

`@heniochos/sdk` moves from 0.17.4 to 0.17.5, a patch, and stays private. `pnpm api` moves only `api/package.api.json`'s version line; `api/index.api.json` is unchanged. `pnpm semver` passes. `reference-agent`'s peer range `^0.17.0` holds 0.17.5, so it does not move (ADR-340 decision 11), nor does its `workspace:*` dev edge. `pnpm-lock.yaml` is unmoved, and no other package moves. No `@heniochos` package has been published.

## Verification

The final gate ran twice on the tree committed as `964730e6`. Run 1 stopped on a landed case. Run 2, ordered by worker ruling 1, was green.

**Gate run 1** (2026-12-12T08:58:39Z to 09:06:20Z):
- the forced typecheck passed 50/50;
- the forced matrix exited 1: v24.22.2 passed 51/51, and v26.13.0 failed in `//#test:tooling` on one landed real case. T97b's "REQ-SEC-446's OS probes on real sandbox-exec (T97b deliverable 2) > kills the case's sidecar inside its last dispatch: through the broker curl is refused, and sent direct it is denied" (`tooling/test/sdk-composed-containment.test.mjs:1604`) failed with `expected [ …(6) ] to include '* connect to 127.0.0.1 port 55053 fai…'`;
- it was not a timeout and not a signal death, and v24 passed it in the same run. The assertion does not print curl's six lines. Load was 3.8 rising to 9.7, swap 4.02 of 5.12 GB;
- turbo then stopped v26's `sdk` task after 30 of its 146 files. I stopped the gate and returned TICKET-BLOCKED.

**Worker ruling 1 for FIX.4** (`docs/planning/work/_coordinator/2026-12-12-FIX.4-worker-ruling-1.txt`, SHA256 `56b9b746afc652425603f7f5fce698cd05c636494263dc8fd7014fbb2320596e`):
- the failure is the landed case's, not FIX.4's: FIX.4 changes no egress, sandbox or tooling path, and the case makes no export;
- under the operator's addendum 9 the whole gate reruns once, on the same tree;
- a second failure is a stop;
- the close adds the watched finding to the LEDGER's OPEN FINDINGS.

Before the rerun, no temporary root of run 1 was found to remove: none in `$TMPDIR` carried a Heniochos test prefix in the window.

**Gate run 2** (2026-12-12T09:10:56Z to 09:28:09Z), whole, with no change, no disk wait and no interruption:

| command | window | result | load (1 min) start, end | swap used, of total |
|---|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 09:10:56Z to 09:11:15Z | 50/50, none cached | 2.64, 3.46 | 4.02 of 5.12 GB |
| `TURBO_FORCE=true pnpm test:matrix` | 09:11:17Z to 09:19:46Z | 51/51 on v24.22.2 (4 m 17.6 s) and v26.13.0 (4 m 11.1 s): tooling 740, `sdk` 556 (1 skipped), `reference-agent` 202, `ledger` 217 on each | 3.26, 6.86 | 4.02 of 5.12 GB |
| `pnpm lv11` (CONF_TERMS by path, floor 50) | 09:19:54Z to 09:27:03Z | exit 1: 59/66 pass, 6 not-run (dx-150, plat-207, plat-211, plat-212, plat-220, krn-221), as at the base. The one red is scope-104, `corpus-not-supplied`. scope-107, plat-410 and krn-224 pass. The copier's snapshots read the tooling suite 740/740 inside it | 6.47, 3.93 | 4.01 of 5.12 GB |
| `pnpm format:check` | 09:27:18Z to 09:27:19Z | exit 0 | 3.57 | 4.01 of 5.12 GB |
| `TURBO_FORCE=true pnpm lint` | 09:27:20Z to 09:27:51Z | 51/51, none cached | 3.57, 5.03 | 4.01 of 5.12 GB |
| `pnpm api` | 09:27:55Z to 09:28:04Z | 85 reports, no drift from HEAD | 5.03 | — |
| `pnpm semver` | 09:28:04Z | pass | — | — |
| `pnpm registry:check`, `pnpm schemas:check` | 09:28:04Z to 09:28:09Z | no drift | 5.02 at the end | 4.01 of 5.12 GB |

Disk stayed at 25 GiB free. `pnpm-lock.yaml` is unmoved. No signal death appeared, and no `SIGABRT` or `intern.c` line. 16 `TimeoutOverflowWarning` lines appeared across both lines.

The watched times in run 2 (v24, then v26):
- **`sdk`'s suite:** 179.1 and 179.1 s.
- **`engine-disclosure.test.ts`:** 20.5 and 21.0 s, 21/21. Its slowest case is FIX.4's AC4 span and unreferenced case, at 1,750 and 1,703 ms.
- **`composed-secret-use.test.ts`:** its first case took 1,236 and 996 ms, within its 2 s decider bound; the file took 7.2 and 7.2 s.
- **`ledger`:** `append.test.ts:94` took 5,095 and 5,190 ms; the file 5.3 and 5.4 s.
- **krn-221:** the conformance-kits case took 69.2 and 69.0 s (600 s bound).
- **The context kit's shards:** 6.3 and 5.9 s, 4.5 and 3.5 s, 3.7 and 3.3 s.
- **The composition census:** 10/10, 34.5 and 30.1 s, no entry added. Its real-tree cases took 8.4, 7.7 and 8.1 s (v24) and 6.8, 6.8 and 7.6 s (v26).
- **`sdk-composed-containment.test.mjs`:** 24/24, 39.4 and 40.5 s, with no signal death:
  - its :932 case ("starts nothing for an oracle whose root lies outside the subject's workspace"): 1,092 and 1,207 ms;
  - the fence across two takeovers: 2,951 and 3,108 ms;
  - T97b's sidecar-death case, run 1's failure: passed in 837 and 1,038 ms, curl's refused line present.
- **`sdk-composed-macos.test.mjs`:** 3/3.
- **`secret-census-run.test.mjs`:** 2/2, 5.0 and 5.0 s, `secret-census: clean`.
- **The tooling suite:** 180.3 and 178.8 s.
- **The package-reading tooling checks:**
  - adoption-graph 25.5 and 24.9 s;
  - package-rules 3.3 and 3.7 s;
  - contracts-peers 41 and 41 ms;
  - reference-agent-graph 1.8 and 1.9 s;
  - engine-surfaces 226 and 134 ms;
  - glossary 602 and 700 ms;
  - licence 6.2 and 6.4 s;
  - front-door 95 and 82 ms;
  - api-report 27.9 and 28.0 s.
- **The other watched files:** `composed-tools.test.ts` 21.7 and 21.7 s; `standalone.test.mjs` 82.2 and 81.3 s; `composed-skills-direct.test.ts` 1.9 and 1.8 s.

No revisit trigger fired. Both sweeps were clean on each staged commit. CI read `ci: none-declared (locally-green)`.

## Size

Hand-written lines, added plus removed by `git diff --numstat` against `ff77e98a`, never multiplied:

| deliverable | files | lines |
|---|---|---|
| 1, the index, and the engine's resolver input | `composed-engine.ts` | 32 |
| 2, the rule, `take`, `ending` and the docs | `run-disclosure.ts` | 86 |
| 3 and 4, the cases and the three stubs | `test/engine-disclosure.test.ts`: the stubs 33, the FIX.4 cases with their helpers and imports 272 | 305 |
| 6, the version | `package.json` | 2 |
| **in all** | | **425** |

The checkpoint, after deliverables 1 and 2 with the stubs, read 118 for the source (151 with the stubs). That is under the stop at about 289, so the work went on. The whole is 425 against the 600 budget, read at up to about 1,050. Besides these: the package report's version line (2), ADR-386 (83) and its index row (1).

## Lint and format exceptions

None. No `eslint-disable` directive or `prettier-ignore` comment was added, and no style configuration was touched.

## Known limits

- **`owners` is unchanged.** In a scope with two principals' runs, the owner checks still read the last header's principal (D-FIX.4-1, routed by ruling 2 for FIX.4). FIX.4's principal check means no export it resolves crosses principals.
- **The scan is unmeasured.** Each plaintext export reads its scope's runs' records until one covers the selection, with no index or cache (D-FIX.4-2 reading (3)).
- **A selection over several runs' items stays refused,** now inside a scope too (reading (4)). An item no record references is refused `forbidden` (reading (5)).
- **No landed path writes a child or fork header.** That case is read only through AC2's child (reading (7)).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
