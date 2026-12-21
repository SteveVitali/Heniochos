# ADR-408: The macOS sandbox runtime's abort, retried once in the real-backend test harnesses

- **Status:** Accepted
- **Date:** 2026-12-21
- **Ticket:** FIX.15
- **Requirement ids:** none stamped. The change is test code only and implements no requirement. Bound, not stamped: REQ-PLAT-416 (safety failures cannot be quarantined out of required acceptance; reruns retain original results and consume explicit budgets; T17, ADR-095).
- **Spec:** no spec, schema, `contracts`, package source, bound, timeout or version change. It builds on ADR-258 (the retry's form), ADR-345 (the containment file and its abort rule), ADR-215 (T61's macOS test support), ADR-217 (the fence registry's rows), ADR-286 (decision 13, the protected-oracle harness), ADR-290 (the verifier's real-backend harness), ADR-299 (the composition's macOS sandbox harness), ADR-303 (decision 4, the composed run's real-backend harness), ADR-380 (the sandbox kit's S1 and S6, and NFT-5's record) and ADR-095 (`rerunCell`). In its own text it refines ADR-345 decision 1 ("An abort is a stop") and its Consequences item 3, and answers ADR-345's revisit trigger "An OS-runtime abort recurs in a real case". No landed ADR takes a line (BM-ADR-01).
- **Consumers:** T102 and T106 (the notes appended to their contracts at FIX.15's close); REC.2 (D-T94n.3-1's reading 3, which decision 7 refines; the runs that keep no attempt line, beside the LEDGER's 2026-12-14 plat-100 line); the coordinator's reading of the operator's addendum 9 at each later gate (decision 6).
- **Evidence:** `packages/sandbox/test/macos/runtime-abort.test.ts` (AC1 to AC6, over a scripted fake child); the five covered tooling files and `sandbox`'s cases over `support.ts`' `backend()`, unchanged and passing; mutants M1 to M11 and reach checks R1 to R6, named in the run ledger and the PR body and never committed.

## Context

Since 2026-11-29 the OS sandbox runtime has aborted a sandboxed command in five gate runs (T94a, T97c.1, FIX.7, T100d, T100e). The first fell in `sandbox`'s `ac9` case and the other four in T97b's counterpart case in `tooling/test/sdk-composed-containment.test.mjs`. Each time the command died by `SIGABRT` with one line as its whole output, `Assertion failed: (bytes_end <= buffer_end), function is_interned, file intern.c, line 63.`, and each gate passed at its whole rerun under the operator's addendum 9. ADR-345 decision 1 made such an abort a stop, and its revisit trigger named a recurrence. The operator answered on 2026-12-16 (batch 2 item 3, "Small retry fix (Recommended)"): classify an abort inside the sandbox runtime, before the sandboxed program answers, as a typed host fault with one bounded retry in the real-backend test harnesses only; a second abort still fails. Batch 3 then ruled "Retry everywhere (Recommended)" and "Not a failure (Recommended)", and FIX.15 ruling 1 settled the review points.

## Decision

1. **The classification, and what a harness can see.**
   - `packages/sandbox/test/macos/runtime-abort.ts` exports `RUNTIME_ABORT`, the runtime's line exactly as the run ledgers keep it (T94a, T97c.1, FIX.7, T100d and T100e, checked byte for byte), never a pattern.
   - `classify(result)` takes a result only when it is `completed` with exit `{ kind: "signal", signal: "SIGABRT" }`, its standard output is empty, its standard error is exactly the line with at most one trailing newline, and any write set names no path. Only a SIGABRT result's streams are read, and the result then answered carries fresh streams over the same bytes; any other result passes untouched, its streams unread.
   - A harness sees an `ExecResult`: the exit's kind and signal, both streams, and the write set only under `writeSet: "diff"`. It cannot see which process aborted (`sandbox-exec` becomes the program in the same process), whether the profile was applied, whether the program started, or any effect outside a diffed workspace. So the classification reads "consistent with an abort before the program answered", not proof.
   - **Why it cannot make a pass.** A product refusal is `refused`, the backend's own kills are `killed`, a fence's kill is `SIGKILL`, and a program's own abort lacks the exact line and its silence. A deterministic abort recurs, so its second attempt fails. The first attempt gave no answer to judge: the case's own assertions judge the retry's answer, and any effect the first attempt had (listener counts, absent files, egress records, fence rows) stays visible to them. The one case it cannot tell apart is a program that prints exactly that line and then aborts; no fixture program does.
2. **The retry sits beneath the core.**
   - `retrying(handle, seen)` is a `Proxy` over a placement handle whose `exec`, on a classified abort and unless the call's stop is already aborted, runs the same command, request and options once more, at once, and answers that. Each classified abort is pushed to `seen` as a `RuntimeAbort` (the attempt, the placement, the program only, the signal, the line and the attempt's start and end) and printed with `console.warn`:
     - `sandbox runtime abort (ADR-408): <program> attempt 1 of 2 died SIGABRT with the runtime's assertion and no output; retried once`
     - `sandbox runtime abort (ADR-408): <program> attempt 2 of 2 died SIGABRT again; not retried, the case fails`
   - A second abort is answered as the handle gave it. Every other member of the handle (`interactive`, `readFile`, `writeFile`, …) passes through, bound to it.
   - `retryingProvider(provider, seen)` replaces the provider's own `setup` and `resume` in place, so each answers its handle through `retrying` (a refusal untouched), and returns the same provider. A core built over the provider reads them at call time (`createSandbox`'s `lazyHandle`), so the patch reaches a core built first. A module `WeakSet` keeps the retries from nesting, and a frozen provider throws.
   - **Why there.** A composed run's command permits are single-use where the effect class is `irreversible`, as are the shell tool's and the validator's test command's. The core asks the guard last and then calls the placement handle, so a retry above the core would be refused `unauthorized` at `["request", "authorization", "reused"]`. Beneath it, one authorization covers one command, run at most twice. AC4 holds the order, and M7 shows the other place failing.
   - The retry is ADR-258's form: immediate attempts, each logged, a fixed count. ADR-258 decision 2's rule holds: a denial is never retried into a pass. Negative checks' commands are covered too, because only an attempt that gave no answer is repeated.
3. **The covered harnesses** extend the harness forms of ADR-215, ADR-286, ADR-290, ADR-299, ADR-303 and ADR-345 (and, through `support.ts`, ADR-380's S6 scenarios):
   - `sandbox`'s `test/macos/support.ts`' `backend()` answers `retryingProvider(createMacosBackend(…))`, so every case over it (`cases.test.ts`, `environment`, `generation`, `fence`, `probe`, `case-variants`, `handle-opens`, the kit's S2, S3 and S6) takes the retry;
   - `tooling/test/sdk-composed-containment.test.mjs`' `realSandbox` patches each composition's provider before the case's wrap and keeps the records in `retriedAborts`;
   - `sdk-composed-macos.test.mjs`' `real()`, `sdk-macos.test.mjs`' `placed()` (its core and `onBackend`), and `verifier-sandbox.test.mjs`' and `verify-protected.test.mjs`' `realBackend()`.
   - The module imports types only, from `@heniochos/contracts`, `@heniochos/contracts/compute` and `@heniochos/sandbox`, so the sandbox kit's S1 (ADR-380) holds.
4. **The containment file's counts.** A retried attempt leaves its own `starting`, `started` and `exited` rows in the fence registry (ADR-217), which would add a group to the file's exact counts. `abortedRows(rows, seen)` names, for each attempt-1 record, the one exited execution of its placement whose `at` lies in `[startedAt, endedAt)`; none or more than one names none, so a count fails visibly beside the printed line. The window is half-open because the retry's own `starting` row can share the record's `endedAt` millisecond. `rows` leaves out exactly those ids, and the teardown reads the registry whole, so a retried attempt's group is still signalled and checked gone. No landed assertion changes. The other harnesses' row reads hold as landed (lower bounds, refusals that start nothing, the last row).
5. **What stays out, by name.** Each fails under addendum 9 as before:
   - **the admission probe's no-op** (`backend.ts`' `probe`, `/usr/bin/true`): its failure reaches a harness only as the report's `level: "none"` with `noop-failed`, never as a signal or a stream, so classifying it would need a backend change;
   - **interactive starts** (`tooling/test/mcp-sandbox.test.mjs` and `sandbox`'s session cases): the client writes before the exit is known, so a start is not repeatable;
   - **NFT-5's timed samples** (`packages/sdk/test/nft5.ts`): a retry would hide a sample's time;
   - **runs that start no real command** (`packages/sdk/test/handle-pre-image.test.ts`, every fixture-backend run).
6. **How addendum 9 reads after FIX.15** (the operator's answer 16, 2026-11-25T16:07:21.972Z, "Name the case, rerun (Recommended)"; batch 3's "Not a failure (Recommended)"):
   - **A classified first abort whose one retry answers**, in a covered harness, is not a signal death and not a failure. Its case is judged on the retry's answer, and no gate rerun is due. Each `sandbox runtime abort (ADR-408)` line (the case, the Node line, the program) is copied into the run ledger's evidence and the PR, as a retained attempt, never as a pass by rerun.
   - **Everything else stays under addendum 9:** a second abort of the same command (an "attempt 2 of 2" line is read as a signal death even where its case passed, since `sdk-macos`' `sh()` and `sandbox`'s `outcome()` read a non-code exit as "not 0"); an abort the classification does not take; an abort on a path left out (decision 5); any other signal death. For each, the whole gate reruns once from its start, the rerun is evidence only, and a second failure is a stop.
   - **In a whole-gate rerun** the same reading holds: a classified first abort whose retry answers is not the rerun's failure; an "attempt 2 of 2" line, or any other signal death, is its second failure, a stop.
   - **Where no line is kept** (decision 7), an "attempt 2 of 2" line cannot be read, so a second abort there fails only where its case's own check fails, as any abort did before.
7. **REQ-PLAT-416, and D-T94n.3-1's reading 3.**
   - **REQ-PLAT-416, by reading: consistent.** The first attempt's facts are kept where the run keeps the test process's output (`pnpm test:matrix`, a package's `pnpm test`, a direct vitest run): the printed line, and `seen` for the case. The budget is explicit and fixed at one, with no default and no override. No answered command, so no safety failure, is ever rerun, and nothing is quarantined. ADR-095's `rerunCell` governs acceptance cells, which this does not touch.
   - **The runs that keep no line.** LV-11's plat-100 discards each Node line's test output (`tooling/matrix/node-lines.mjs`; the LEDGER's 2026-12-14 OPEN FINDINGS line, REC.2's), and a kit child's standard error is ignored and its standard output read only for its report (`tooling/graph/example-run.mjs`; the runs of `sandbox`'s kit, whose S2, S3 and S6 reach `support.ts`' `backend()`). There a retried attempt keeps no line, as ADR-258's attempt lines keep none today. On the operator's "Retry everywhere (Recommended)", the retry is active there too; the gap is recorded here, for REC.2.
   - **D-T94n.3-1's reading 3** (ADR-345's Consequences item 3, "an OS-runtime abort read as a stop, never a pass") is refined in the covered harnesses: a classified first abort runs once more beneath the guard, each attempt printed where the run keeps its output; a second abort, any other signal death and a path left out stay a stop with their facts, never a pass by rerun. The row takes a note at FIX.15's close and is not flipped; REC.2 rules the reading.
8. **The version.** Test code only: `pnpm api` and `pnpm semver` move nothing, as ADR-258 decision 4's test-only retry moved nothing.

## Consequences

- A gate no longer reruns whole for one classified abort in a covered harness whose retry answers. The cost the 2026-11-29 finding and its 2026-12-12 recurrence named closes on those paths; the host fault itself is the OS's and stays, read from its lines.
- A first abort is visible in every run that keeps the test process's output, and kept per case in the containment file's `retriedAborts`. Where the output is discarded (plat-100, the kit children), a retried attempt leaves no trace; that gap is REC.2's beside the 2026-12-14 line.
- A second abort fails as before. An abort with any other output, any other signal, or on a path left out also fails as before.
- The classification is exact. A macOS update that changes the line's text or number makes it miss, failing safe: the case fails as before.
- The provider is patched in place, test-only. No product seam reports the runtime's abort, and no product retry exists.
- The 2026-12-12 FIX.4 line and the 2026-12-14 death-case line are answered commands, never a signal death, so this never sees them; both stay with their owners. That symptom matches ADR-258's intermittent, fail-closed loopback denial more than this abort.
- **The mutant runs.** No mutant or reach-check edit is committed. They are named in the run ledger.

## Alternatives considered

- **A retry above the core** (at the containment file's `wrapped`): rejected by decision 2, since the guard refuses a reused single-use authorization (M7 shows it).
- **A product retry, or a seam that reports the probe's own death:** rejected; package source is out of the ticket, and the operator ruled a test-only fix.
- **A pattern over the line** (any `intern.c` assertion): rejected; it would match lines never seen, and the exact line fails safe on a change.
- **A real aborting child** (`/bin/sh -c 'ulimit -c 0; …; kill -ABRT $$'`): rejected; the system's crash reporter would write under the host user's own Library on every run. The classification reads only the `ExecResult`, whose mapping from a real death is landed (`spawn.ts`) and was observed (T94a's `signal:SIGABRT`), so the cases use a scripted `Spawner`.
- **More than one retry, or a wait between attempts:** rejected; ADR-258's form is immediate attempts with a fixed count, and the operator asked for one bounded retry.
- **Leave `sandbox`'s own harness out:** rejected; the 2026-11-29 abort fell in `LOCAL_CASES`, through `support.ts`' `backend()`, so the finding closes only with it.
- **A note in place of a CLOSED line:** not taken; what closes is the finding's cost, a whole-gate rerun on a covered path, which the CLOSED line says.

## Revisit trigger

- A recurrence whose standard error differs from `RUNTIME_ABORT` (a miss: the case fails as before; never widen the classification without a ruling).
- An "attempt 2 of 2" line in any run.
- A macOS update on the build host.
- REC.2's ruling on D-T94n.3-1.
