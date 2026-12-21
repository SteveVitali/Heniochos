# FIX.15 — The sandbox runtime's abort, retried once in the real-backend test harnesses

- **Spec:** `docs/tickets/101m_FIX.15__sandbox-runtime-abort-retry.md` (SHA256 `0a82a502…`, the START's pin), unedited; the close appends the ledger lines' § 6 notes to T102's and T106's contracts.
- **Branch:** `stevenvitali/heniochos-spec1-fix-15`, base `stevenvitali/heniochos-spec1-fix-14` at `ef737164` (FIX.15's insert, on FIX.14's close `38579e9b`). PR stacked (opened by the coordinator at landing).
- **Run:** one worker context, under the coordinator's START (`_coordinator/2026-12-21-FIX.15-worker-start.txt`, SHA256 f10c7550…) and the worker prompt. No ruling was asked for.
- **Commits:** the change (the module, the cases, the six harnesses, ADR-408 and its index row, this body and the run ledger), then the close (`docs(build): close FIX.15`), which carries the LEDGER's CLOSED line and CURRENT STATE, BUILD_INDEX row `101m`, the T102 and T106 notes and D-T94n.3-1's note.
- **ADR:** ADR-408. In its own text it refines ADR-345 decision 1 ("An abort is a stop") and its Consequences item 3 and answers ADR-345's revisit trigger; it extends the harness forms of ADR-215, ADR-286, ADR-290, ADR-299, ADR-303 and ADR-380 in ADR-258's form, keeping ADR-258 decision 2; it cites ADR-217 and ADR-095. No landed ADR takes a line.
- **Requirement ids:** none stamped. Bound, not stamped: REQ-PLAT-416 (ADR-408 decision 7).

## Summary

Since 2026-11-29 the OS sandbox runtime has aborted a sandboxed command in five gate runs (T94a, T97c.1, FIX.7, T100d, T100e): the command died by `SIGABRT` with one line as its whole output, `Assertion failed: (bytes_end <= buffer_end), function is_interned, file intern.c, line 63.`, and each gate passed only at its whole rerun under addendum 9. On the operator's answer (batch 2 item 3, "Small retry fix (Recommended)"), FIX.15 classifies exactly that result as a typed host fault and runs the one command once more, at once, beneath the sandbox core's single-use guard, in the real-backend test harnesses only. Each such attempt is printed and kept; a second abort fails as before. Test code only: no package source, bound, timeout, check, spec or version changes.

- **The module** (`packages/sandbox/test/macos/runtime-abort.ts`, new), six exports:
  - `RUNTIME_ABORT`, the line exactly (90 bytes), checked byte for byte against `T94a.md:159`, `T97c.1.md:23` and `:67`, `FIX.7.md:155`, `T100d.md:26` and `T100e.md:185`;
  - `RuntimeAbort`, one kept attempt (the attempt, the placement, the program only, `SIGABRT`, the line, its start and end);
  - `classify(result)`: `completed` by `SIGABRT`, empty standard output, standard error exactly the line with at most one trailing newline, no path in a write set. Only a SIGABRT result's streams are read, and the answer then carries fresh streams over the same bytes; any other result passes untouched;
  - `retrying(handle, seen)`: a `Proxy` whose `exec`, on a classified abort and unless the call's stop is aborted, reruns the same command, request and options once and answers that, pushing and printing each classified attempt; every other member passes through, bound;
  - `retryingProvider(provider, seen)`: the provider's own `setup` and `resume` patched in place (a refusal untouched), the same provider returned, a `WeakSet` against nesting, a frozen provider throwing;
  - `abortedRows(rows, seen)`: for each attempt-1 record, the one exited execution of its placement with `at` in `[startedAt, endedAt)`, else none.
  
  It imports types only, from `@heniochos/contracts`, `@heniochos/contracts/compute` and `@heniochos/sandbox`, so the sandbox kit's S1 holds.
- **The harnesses** (each with its import and a comment):
  - `packages/sandbox/test/macos/support.ts`: `backend()` returns `retryingProvider(b)`, so every `sandbox` case over it (and S2, S3 and S6 of the kit) takes the retry;
  - `tooling/test/sdk-composed-containment.test.mjs`: `retriedAborts` (reset in `beforeEach`); `realSandbox` patches `s.value.provider` before `made` and the wrap; `registry()` reads the fence registry whole and `rows()` leaves out exactly `abortedRows(…, retriedAborts)`; the teardown signals and checks every group in the whole registry; the header's abort sentence rewritten;
  - `tooling/test/sdk-composed-macos.test.mjs`: `real()`'s `sandbox` patches the provider when `s.ok`, before the probe's copy;
  - `tooling/test/sdk-macos.test.mjs`: `placed()` patches `built.value.provider` (its core and `onBackend` both reach it);
  - `tooling/test/verifier-sandbox.test.mjs` and `tooling/test/verify-protected.test.mjs`: `realBackend()` returns `retryingProvider(backend)`.
- **Left out by name** (ADR-408 decision 5): the admission probe's no-op, interactive starts, NFT-5's timed samples, runs that start no real command.
- **The cases** (`packages/sandbox/test/macos/runtime-abort.test.ts`, new, `./no-network.js` first): a scripted `Spawner` fake child (no process, no `sandbox-exec`), 22 cases for AC1 to AC6.

## The landed assertions this change touches

None changes. Every case of the five tooling files and of the `sandbox` files over `support.ts`' `backend()` passes unchanged (§ Verification). The containment file's counts keep their meaning because `rows` leaves out only a retried attempt's own execution, and the teardown still reads the registry whole. `cases.test.ts` holds 19 cases at the base (18 `LOCAL_CASES` and its names case), not the contract's 20: an anchor drift, recorded in the run ledger.

## Acceptance criteria

| AC | layer (required → achieved) | status | evidence |
|---|---|---|---|
| AC1 one retry, recorded | engineered → engineered | met | `runtime-abort.test.ts` "runs the command once more at once after a classified abort … (AC1)": exit 0 and `ok\n`; two calls with `ECHO`, the request and the signal by identity; one record (attempt 1, the placement, `/bin/echo`, `SIGABRT`, the line, `startedAt <= endedAt`); the attempt-1 line printed once. M4, M6 |
| AC2 a second abort still fails | engineered → engineered | met | "returns a second abort as the handle answered it … (AC2)": the abort with its line on a fresh stream, two calls, records 1 and 2, both lines. M5 |
| AC3 nothing else is retried | engineered → engineered | met | "answers %s unchanged, once, keeping and printing nothing (AC3)", 11 rows: (a) to (j), (c) twice (SIGSEGV, SIGKILL); the first result by identity where it was not a SIGABRT, its bytes otherwise; one call; nothing kept or printed. M1, M2, M3, M10, M11 |
| AC4 beneath the guard | engineered → engineered | met | "runs the retry beneath the core's single-use guard … (AC4)": a `createSandbox` core over `fakeProvider({ spawn })` with the `reused` guard double, then `retryingProvider(p)`; exit 0, the guard asked once, two calls. M7 (`unauthorized`), M8 |
| AC5 the retried attempt's rows | engineered → engineered | met | "names %s (AC5)", 7 rows: own only; two in the window none; another placement none; outside the window none; not exited none; attempt 2 none; the boundary row at `endedAt` own. M9a, M9b |
| AC6 the provider, in place | engineered → engineered | met | "patches the provider itself … (AC6)": the same provider, twice applied; `interactive` (identity), `readFile` and `writeFile` kept on `setup`'s and `resume`'s handles; abort, abort, answer makes two calls; a `setup` refusal by identity; a frozen provider throws `TypeError`. M8 |
| AC7 every landed real case unchanged | fixture-verified → fixture-verified | met | the changed files one at a time after the wiring, and the gate on both Node lines (§ Verification); S1 by `publicApiFindings` (no finding) and the kit's own S1; `static.test.ts` 12/12; R1 to R6 each failing on the reach throw (§ Reach checks) |
| AC8 versions | engineered → engineered | met | `pnpm api` changed no `api/` file; `pnpm semver` 0 changes; no version, peer range or lockfile line moved |
| AC9 style gate | engineered → engineered | met | `pnpm format:check` and `TURBO_FORCE=true pnpm lint` exit 0 (§ Verification); § Lint and format exceptions |
| AC10 records | engineered → engineered | met | ADR-408 and its index row; at the close the LEDGER's CLOSED line, the T102 and T106 notes, D-T94n.3-1's note, BUILD_INDEX `101m`, CURRENT STATE; every ADR-408 line of the gate named below |
| universal | engineered → engineered | met | verification green; every new behaviour killed by a mutant; no id stamped; ADR-408; dates from the clock |

## Mutants

Each was an exact-replacement edit in scratch, run with `-t` on its named case only; the file was restored by copy and its SHA256 checked equal before the next. Each mutated module loaded, and its cases ran to an assertion failure. None is committed.

| mutant | edit | killed by | failure |
|---|---|---|---|
| M1 | `classify` takes any signal | AC3 (c), SIGSEGV and SIGKILL | the answer is not the first result |
| M2 | standard error "contains" the line | AC3 (e) | retried into `ok` |
| M3 | standard output ignored | AC3 (d) | retried into `ok` |
| M4 | no retry | AC1 | the answer is the abort |
| M5 | two retries | AC2 | a third call answered `ok` |
| M6 | nothing kept or printed | AC1 | `seen` is `[]` |
| M7 | AC4's harness applies `retrying` to the core's handle instead | AC4 | `{ refused: "unauthorized" }` (the guard's `reused`) |
| M8 | the patch goes on a copy | AC4 and AC6 | AC4 answers the abort; AC6's identity |
| M9a | `abortedRows` takes every match | AC5, two in the window | `["own", "twin"]` |
| M9b | the window closed at `endedAt` | AC5, the boundary row | `[]` |
| M10 | the stop guard dropped | AC3 (j) | retried into `ok` |
| M11 | the write-set guard dropped | AC3 (i) | retried into `ok` |

## Reach checks

`retrying`'s `exec` was edited (scratch) to throw `ADR-408 reach` on its first call; one named case per covered file ran with `-t`; the file was restored from its copy and checked with `cmp` (identical) before the next. Each case passes with the file restored, so each failure is the throw reaching that case's command through the patched provider.

| check | case | result |
|---|---|---|
| R1 | the containment file's network cell ("denies a dial to the test's own loopback listener …") | failed: the `shell` effect answered `tool_error`, not `ok` |
| R2 | `sdk-composed-macos`' admitted run | failed: the run's outcome `failed`, not `completed` |
| R3 | `sdk-macos`' variant case ("picks read-only-workspace …") | failed on `Error: ADR-408 reach` |
| R4 | `verifier-sandbox`'s first case | failed: `not-scorable` (`verifier_infrastructure`), not `scored` |
| R5 | `verify-protected`'s first case | failed: the in-box command has no exit |
| R6 | `sandbox`'s `ac9.read-outside-preset-is-the-ask-deny` in `cases.test.ts` | failed on `Error: ADR-408 reach` |

## Deferrals and findings

- **OPEN FINDINGS:** the 2026-11-29 watched line and its 2026-12-12 recurrence take one CLOSED line at the close (ledger lines § 5). The 2026-12-12 FIX.4 line and the 2026-12-14 death-case line are untouched.
- **`DEFERRALS.md`:** no row opens or flips. D-T94n.3-1 takes a note at the close (ledger lines § 8); REC.2 rules its reading 3.
- **Notes for later contracts:** T102's and T106's, appended at the close as the ledger lines' § 6 gives them.

## Versions

None moves. `sandbox` stays 0.8.0 and every other package keeps its version and ranges; no `api/` report or target manifest changes, and `pnpm-lock.yaml` is unchanged.

## Verification

The final gate ran once on the final tree, after the last code edit and before the change commit, 2026-12-21, on AC power, with no host sleep in any window: pmset's last Sleep and Wake lines read 2026-12-21 09:13:38 and 09:20:21 −0500 before and after every command. Each turbo command ran with `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`, one at a time, with a scratch `HOME`. Before the gate, `tooling/test/api-report.test.mjs` passed 6/6.

| command (cap) | window (UTC) | readings before → after (load, swap in use, free disk) | result |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 17:04:03 to 17:04:39 | 5.34, 1,092 MB, 39 GiB → 9.13, 1,092 MB, 38 GiB | 50/50, exit 0 |
| `TURBO_FORCE=true pnpm test:matrix` | 17:04:41 to 17:23:52 | 9.04, 1,092 MB, 38 GiB → 11.08, 1,084 MB, 36 GiB | exit 0: v24.22.2 51/51 pass (9m28s), v26.13.0 51/51 pass (9m40s) |
| `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` | 17:23:54 to 17:36:39 | 11.08, 1,084 MB, 36 GiB → 11.05, 1,076 MB, 33 GiB | exit 1, "lv11: 59/66 pass, 6 not-run": red only on scope-104 (`corpus-not-supplied`, as at the base). plat-100.node-lines, scope-107.secret-scan, plat-410.adoption-graph, krn-224 and arch-109.glossary-lint passed |
| `pnpm format:check` | 17:36:41 to 17:36:56 | 11.05 → 9.53 | exit 0, "All matched files use Prettier code style!" |
| `TURBO_FORCE=true pnpm lint` (whole tree) | 17:36:57 to 17:37:51 | 9.53 → 9.90 | 51/51, exit 0 |
| `pnpm api`, then `git status` | 17:37:53 to 17:38:04 | 9.90 → 8.75 | exit 0; no `api/` file changed |
| `pnpm api:check`, `pnpm semver`, `pnpm registry:check`, `pnpm schemas:check` | 17:38:06 to 17:38:34 | 8.29 → 7.19, 1,076 MB, 33 GiB | each exit 0: "api: no drift"; "semver: pass (0 change(s) against HEAD)"; "registry: no drift"; "schemas: no drift" |

**`sandbox runtime abort (ADR-408)` lines: none.** No gate command's output, and none of the 45 snapshots a background copier took of the `.turbo/` logs during the matrix and LV-11, held `sandbox runtime abort (ADR-408)`, `intern.c` or `SIGABRT`. No development run printed one either. So no attempt was retried and no rerun was due.

**The changed files on each Node line (v24 / v26), all passing:**
- `sandbox`: `test/macos/runtime-abort.test.ts` 22/22, 27 / 20 ms; `cases.test.ts` 19/19, 3,881 / 4,056 ms; `environment` 6/6, 201 / 240 ms; `generation` 2/2, 89 / 66 ms; `fence` 5/5, 1,695 / 1,652 ms; `probe` 9/9, 402 / 325 ms; `case-variants` 11/11, 184 / 175 ms; `handle-opens` 9/9, 160 / 101 ms; `static` 12/12, 220 / 267 ms; `kit.test.ts` 2/2, 8,987 / 8,924 ms (S6's live scenarios 4,828 / 4,500 ms).
- `tooling`: `sdk-composed-containment.test.mjs` 27/27, 44,131 / 51,643 ms; `sdk-composed-macos` 3/3, 2,594 / 3,450 ms; `sdk-macos` 5/5, 1,268 / 1,171 ms; `verifier-sandbox` 2/2, 424 / 428 ms; `verify-protected` 3/3, 524 / 879 ms.

**The watched cases (v24 / v26), all passing, no signal death:** in the containment file, the intermittent case 959 / 1,069 ms, the fence across two takeovers 2,621 / 3,993 ms, T97b's death case 983 / 1,220 ms, its counterpart 1,327 / 1,225 ms, and the network cell 1,193 / 1,809 ms. `standalone.test.mjs` 87,571 / 101,092 ms; `secret-census-run.test.mjs` 5,369 / 4,390 ms; `adoption-graph` 67/67, 33,446 / 26,607 ms; `package-rules` 14/14, 5,261 / 3,510 ms; `api-report` 6/6, 37,434 / 31,509 ms. No revisit trigger fired.

**Swap and disk.** Swap stayed between 1,076 and 1,092 MB of 2,048 MB, and free disk between 32 and 39 GiB, so there was no disk wait. Load ran from 5.3 to 11.1 at the readings (16.5 as a five-minute average during the matrix), from other work on the host. Nothing interrupted the gate.

**Development runs** (HOME scratch, one at a time): at the base, `sandbox`'s suite 179/179 and the five tooling files 27, 3, 5, 2 and 3 of the same; after the wiring, each changed `sandbox` file alone (19, 6, 2, 5, 9, 11, 9, 12, 2 and 22 cases) and each changed tooling file alone, all passing, the containment file twice (37.67 s and, after `rows`' one-read refactor, 38.64 s); `adoption-graph` 67/67 and `package-rules` 14/14 after the wiring; the S1 probe (`publicApiFindings` over the kit's closure) no finding; `pnpm lint:glossary` clean.

## Size

Measured with `git diff --numstat` against the base, as insertions plus deletions. ADR-408, its index row, this body and the run ledger are not counted, and no factor is applied to a measured count.
- **The module, 168:** `packages/sandbox/test/macos/runtime-abort.ts`.
- **The cases, 321:** `packages/sandbox/test/macos/runtime-abort.test.ts`.
- **The harnesses, 56:** `tooling/test/sdk-composed-containment.test.mjs` 31, `packages/sandbox/test/macos/support.ts` 7, `tooling/test/sdk-composed-macos.test.mjs` 5, `tooling/test/verifier-sandbox.test.mjs` 5, `tooling/test/verify-protected.test.mjs` 5, `tooling/test/sdk-macos.test.mjs` 3.
- **Total 545,** under the budget of 600 and the read figure of about 1,050. The checkpoint (the module, the case file through AC5, the containment wiring) measured 468, under its stop-past figure of about 850, so the work went on with no cut. The contract priced 241 raw (about 819 at 3.4 and 699 at 2.9).

## Lint and format exceptions

None: no ESLint directive, `prettier-ignore` or `@ts-expect-error` is added. `console.warn` in the test module is allowed by the style config (`no-console` binds product source only).

## Known limits

- **The classification is consistent with an abort, not proof of one** (ADR-408 decision 1): a harness cannot see which process aborted. A program that prints exactly the line and then aborts would be retried once; no fixture program does.
- **Where the run discards the test process's output** (LV-11's plat-100, a kit child's standard error), a retried attempt keeps no line (ADR-408 decision 7; the 2026-12-14 plat-100 line, REC.2).
- **A second abort on a denial check** reads as "not 0" in `sdk-macos`' `sh()` and `sandbox`'s `outcome()`, so the "attempt 2 of 2" line is read as a signal death (ADR-408 decision 6); tightening those readings is REC.2's or a later fix's.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
