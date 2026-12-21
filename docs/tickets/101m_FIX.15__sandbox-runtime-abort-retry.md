# FIX.15 — The sandbox runtime's abort, retried once in the real-backend test harnesses

- **Sequence:** 101m of 148 (fix 15) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** FIX.14, with the tickets that landed the harnesses it changes: T61 (the macOS backend and `sandbox`'s macOS test support, ADR-215 to ADR-217), T77a (the precedent: a test-only retry, logged, ADR-258), T89a (`tooling/test/verify-protected.test.mjs`, ADR-286), T91 (`tooling/test/verifier-sandbox.test.mjs`, ADR-290), T94b (`tooling/test/sdk-macos.test.mjs`, ADR-299), T94d (`tooling/test/sdk-composed-macos.test.mjs`, ADR-303), T94n.3 (the containment file's harness, ADR-345) and T97a (S6's live scenarios over `sandbox`'s test support, ADR-380)
- **Run:** `implement-spec spec=docs/tickets/101m_FIX.15__sandbox-runtime-abort-retry.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 600 changed lines excl. generated/fixtures (the coordinator's drafter START for this insert; ADRs, records and the API reports not counted; read at up to 1.75 times its figure, about 1,050, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.15 is a fix at chain row 101m, directly after FIX.14 and before HUMAN-H2, so before T101.

**What it does.** Under host load, the macOS sandbox runtime sometimes aborts a sandboxed command before the command answers. The command dies by `SIGABRT`, and its standard error is one line (in full at T94a, whose `last stderr` keeps 300 characters, `test/macos/cases.ts:62`; as the first line in the containment file's records, `sdk-composed-containment.test.mjs:197`; no record keeps standard output): "Assertion failed: (bytes_end <= buffer_end), function is_interned, file intern.c, line 63." Each such abort fails a landed real case that the ticket under test never touched, and under the operator's addendum 9 it costs a whole gate rerun.

FIX.15 classifies that abort as a typed host fault and runs the one command once more, in the real-backend test harnesses only. Each such attempt is printed and kept. A second abort still fails the case. It changes test code only: no package source, sandbox backend, bound, spec text or check changes.

**How it was routed.**
- The LEDGER's 2026-11-29 watched OPEN FINDINGS line (owner: the coordinator, who routes a fix if it recurs) and its 2026-12-12 recurrence line (owner: the coordinator, who routes the recurrence).
- The operator's answer, batch 2 item 3, "Small retry fix (Recommended)": "a fix insert that classifies an abort inside the sandbox runtime, before the sandboxed program answers, as a typed host fault with one bounded retry in the real-backend test harnesses only; a second abort still fails" (`docs/planning/work/_coordinator/2026-12-16-operator-answers-batch-2.txt`, SHA256 9d5353083d7c7f119394bc15e7bf246e15ec38aadee4ec191db06ece2aeccc4c; a gitignored work file).
- The coordinator's drafter START for this insert (`docs/planning/work/_coordinator/2026-12-16-FIX.15-drafter-start.txt`, SHA256 cf58825d22354d0aca0f322119a0018366121b8fb961586d4af2baf1c2a40cd1; a gitignored work file), naming ADR-258 as the precedent.

**Before this ticket in the chain.** FIX.13 (ADR-406) and FIX.14 (ADR-407) land before it. Both change `reference-agent`'s test code (FIX.14 also adds a pre-registration record), and neither touches a file below. This contract was drafted at 2f4057c0 (FIX.13's insert, whose code is FIX.11a's close, 719d92bd). The worker re-reads every anchor at its base.

- **Re-anchored at FIX.14's close** (38579e9b, by the coordinator at this insert; FIX.15 ruling 1, point 6):
  - **The cited files.** Of the 11 files this contract cites by full path, 11 are unchanged between 2f4057c0 and 38579e9b. FIX.13 and FIX.14 changed only `reference-agent`'s `test/` files (10 in all), none of them a path this contract names:
    - **FIX.13** changed `packages/reference-agent/test/legs/dry-run.ts` and `packages/reference-agent/test/legs/driver.ts`, and added `packages/reference-agent/test/legs/net-grant.test.ts`. **FIX.14** changed `dry-run.ts` (one comment sentence), `packages/reference-agent/test/legs/preregistration.ts`, `evidence.ts`, `preregister.test.ts`, `preregistration.test.ts`, `evidence.test.ts`, `claim-report.test.ts` and `packages/reference-agent/test/dry-run-scan.test.ts`, and added one record under `docs/build/reports/`. None runs a real `/usr/bin/sandbox-exec` child, and none is a harness, helper or case this contract names, so every anchor below stands as drafted at 2f4057c0. FIX.14's case swap changes no real-backend file: `sdk-composed-containment.test.mjs` still holds its 27 cases.
  - **The versions there:** `contracts` 0.36.0, `compose` 0.5.0, `ledger` 0.19.0, `sdk` 0.20.0, `authority` 0.13.0, `sandbox` 0.8.0, `reference-agent` 0.12.0. None moves in this ticket.
  - **ADR-408** is free at 38579e9b (ADR-406 is FIX.13's, ADR-407 FIX.14's).
  - **The host-resource cap** in force when its START is written binds this ticket's worker, as its START gives.

**What happened** (read at 2f4057c0; notes.md § 1 gives each record):
- **Five gate runs held the abort:**
  - T94a's run 2, Node v24: `sandbox`'s `ac9.read-outside-preset-is-the-ask-deny` (`docs/build/runs/T94a.md:159`);
  - T97c.1's run 2, v26: curl under `retried` (`T97c.1.md:23`);
  - FIX.7's run 1, v26: `/bin/echo {"executed":1,"failed":0}`, the validator's test command (`FIX.7.md:155`);
  - T100d's run 1, LV-11 plat-100 on v26: `/usr/bin/nc -v -z -w 5 127.0.0.1 <port>` (`T100d.md:26`);
  - T100e's matrix rerun, v24: the validator's `/bin/echo` again (`T100e.md:185`).
  
  Every case after the first was T97b's counterpart case in `tooling/test/sdk-composed-containment.test.mjs` (:1521).
- **The same signature each time.** Each command died by `SIGABRT` with that line as its first standard error line. No record shows output of the command's own (none keeps standard output, and the containment file's keep only the first standard error line), and the commands range from `/bin/echo` to `nc` and curl. Each case passed at the whole-gate rerun, so the abort is the host's, not the program's.
- **Today a harness can only fail the case.** The containment file keeps every signal death and fails its case with the facts (ADR-345 decision 1, "An abort is a stop"; D-T94n.3-1's reading 3). `sandbox`'s cases fail their check with `signal:SIGABRT` (`test/macos/support.ts:218`).

**The fix, in one line:** a test-only module in `sandbox`'s macOS test support classifies the runtime's abort exactly and retries that one command once, at once, beneath the sandbox core's single-use guard. The six real-backend harnesses that run plain `exec`s take it, each attempt printed and kept, and a second abort reaches the harness as it does today.

## Load (read these — do not re-read others)

- **The spec:** REQ-PLAT-416 (`docs/2_canonical_spec.md:1417`; reruns retain original results and consume explicit budgets).
- **The ADRs:** ADR-258 (the precedent, decision 2), ADR-345 (decision 1, its Consequences item 3 and its revisit trigger), ADR-215, ADR-217, ADR-286 (decision 13), ADR-290, ADR-299, ADR-303 (decision 4), ADR-380 and ADR-095 (`rerunCell`'s explicit budget).
- **The run ledgers:** `docs/build/runs/T94a.md:155–162`, `T97c.1.md:23` and :67, `FIX.7.md:155–156`, `T100d.md:26`, `T100e.md:185`.
- **The harnesses:**
  - `tooling/test/sdk-composed-containment.test.mjs`: the header :1–22, `rows` and `groups` :120–123, `beforeEach` and `afterEach` :133–159, `wrapped` :161–207, `bound` :208–211, `realSandbox` :212–222, `real` :243–306, `takeover` :631, the counterpart case :1521–1559, NFT-5's short run :2046, `tsEval` :2095–2148;
  - `tooling/test/sdk-composed-macos.test.mjs` (`real()`'s `sandbox` :76–81), `tooling/test/sdk-macos.test.mjs` (`placed` :216–225, `onBackend` :226–234, `sh` :235–254), `tooling/test/verifier-sandbox.test.mjs` (`realBackend` :198–215) and `tooling/test/verify-protected.test.mjs` (`realBackend` :147–162);
  - `sandbox`'s `test/macos/support.ts` (`backend` :176–187, `outcome` :218), `test/fakes.ts` (`Spawner` :174–178, `FakeProviderOptions` :206–218, `fakeProvider` :227), `test/interactive.test.ts` (`handleOver` :67–84, the guard's case :172–190), and `test/kit.ts` (S1's closure, `adopt`).
- **For the path (read only):**
  - `sandbox`: `src/sandbox.ts:385–410` (the core's `open` reads `provider.setup` and `provider.resume` at call time), :440–517 (the guard last, then `h.exec`), :211–235 (the core keeps `deps.macos`);
  - `sandbox`'s macOS backend: `src/macos/backend.ts:671–721` (`exec`: the fence rows and the result), :939 (a plain provider object), :1026–1075 (`setup`, `resume`); `src/macos/spawn.ts:121–130` (the exit's three kinds); `src/macos/fence.ts:36–56` and :95–133 (`Execution`);
  - `sdk`: `src/defaults/run-sandbox.ts:68–109` (one provider object, shared by the core and the composition);
  - `authority`: `src/decide.ts:414` (`singleUse`), `src/point.ts:567–590` (the guard's `use`, `reused`);
  - `contracts`: `src/compute/seams.ts:27–49` (`ExecResult`, `ExecHandle`), `src/generated/types.ts` (`ExecCompletion`, `WriteSet`).
- **The records:** the LEDGER's OPEN FINDINGS lines of 2026-11-29, 2026-12-12 (both) and 2026-12-14; D-T94n.3-1; `docs/tickets/00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.

## In scope — deliverables

1. **The classifier and the retry** (`sandbox`, new `test/macos/runtime-abort.ts`; test code). Its exports:
   - **`RUNTIME_ABORT`:** the runtime's line, exactly `Assertion failed: (bytes_end <= buffer_end), function is_interned, file intern.c, line 63.`
   - **`RuntimeAbort`:** one kept attempt, `{ attempt: 1 | 2, placement, program, signal: "SIGABRT", stderr, startedAt, endedAt }`.
     - `program` is `argv[0]` for an `argv` command and `/bin/sh` for a `shell` one. The record never holds the rest of the command, its environment or its output.
     - The two instants are `Date.now()` before the attempt and as its answer arrives, before its streams are read.
   - **`classify(result)`.** A result is the runtime's abort only when all of these hold:
     - `kind` is `completed`, and `completion.exit` is `{ kind: "signal", signal: "SIGABRT" }`;
     - standard output is 0 bytes;
     - standard error, decoded as UTF-8, is exactly `RUNTIME_ABORT`, with at most one trailing `\n`;
     - `completion.writeSet`, when present, names no path.
     
     Only a `SIGABRT` result's streams are read, and the result returned in its place carries fresh streams over the same bytes. Every other result passes untouched, its streams unread.
   - **`retrying(handle, seen)`.** A `Proxy` over a placement handle. Its `exec` runs the command. On a classified abort, unless `options.signal` is already aborted, it runs the same `command`, `request` and `options` once more through the same handle, at once (no wait, the same `timeoutMs`), and returns that answer.
     - Each classified abort is pushed to `seen` and printed with `console.warn` as one line:
       - after the first: `sandbox runtime abort (ADR-408): <program> attempt 1 of 2 died SIGABRT with the runtime's assertion and no output; retried once`;
       - after a second: `sandbox runtime abort (ADR-408): <program> attempt 2 of 2 died SIGABRT again; not retried, the case fails`.
     - A second abort is returned as the handle answered it, with fresh streams.
     - Every other member (`interactive`, `readFile`, `writeFile` and the rest) passes through bound, in the containment file's `bound` form (:208–211).
   - **`retryingProvider(provider, seen = [])`.**
     - It replaces the provider's own `setup` and `resume` in place (`Object.assign`). Each returns its handle through `retrying`, and a refusal untouched. It returns the same provider.
     - In place, because a composition's core keeps the provider it was built with and calls `setup` and `resume` on it at call time (`sandbox.ts:211–235`, :385–410).
     - A frozen provider throws there. A provider it has already patched is not patched again (a module `WeakSet`).
   - **`abortedRows(rows, seen)`.** The ids of the fence registry's executions that were retried attempts. For each attempt-1 record it takes the one execution of the record's placement whose `at` lies in `[startedAt, endedAt)` and that has `exited` (half-open: the immediate retry's own `starting` row can share `endedAt`'s millisecond, `backend.ts:684–690`). When there is none, or more than one, it names none for that record.
   - **Imports:** types only, from public entries (`@heniochos/contracts`, `@heniochos/contracts/compute`, `@heniochos/sandbox`), so `sandbox`'s standalone kit (S1) holds with the module in the kit's closure.
2. **The harnesses take it** (test code; every harness that starts real `sandbox-exec` through a plain `exec`):
   - **`sandbox`'s `test/macos/support.ts`:** `backend()` (:176–187) returns `retryingProvider(createMacosBackend(…))`. Through it: `cases.test.ts` (T61's `LOCAL_CASES`, where the 2026-11-29 abort fell), `environment`, `generation`, `fence`, `probe` (its placement commands, `probe.test.ts:168–279`; the probe itself stays out), `case-variants` and `handle-opens`, and `kit.test.ts`'s S2 adoption and S6 live scenarios (`live.ts`).
   - **`tooling/test/sdk-composed-containment.test.mjs`:**
     - `realSandbox` (:212–222) calls `retryingProvider(s.value.provider, retriedAborts)` before it wraps the core;
     - `retriedAborts` is the case's list, reset in `beforeEach` beside `deaths`;
     - `rows` (:120–122) leaves out `abortedRows(…, retriedAborts)`, so each count over `rows` or `groups` keeps its landed meaning;
     - the teardown (:148–159) still reads the registry whole and signals every recorded group, the left-out ones too;
     - the header's abort sentence (:20–22) says that a classified first abort is retried once beneath the core and recorded, and that a second is the stop it was.
     
     `takeover` (:631) and `tsEval` (:2095) take their sandbox through `realSandbox`, so they are covered.
   - **`tooling/test/sdk-composed-macos.test.mjs`:** `real()`'s `sandbox` (:76–81) applies `retryingProvider(s.value.provider)` when `s.ok`, before the probe's spread copy.
   - **`tooling/test/sdk-macos.test.mjs`:** `placed()` (:216–225) applies `retryingProvider(built.value.provider)`, so both its core and `onBackend` (:226–234), which sets up on that provider, reach it.
   - **`tooling/test/verifier-sandbox.test.mjs` and `tooling/test/verify-protected.test.mjs`:** `realBackend()` (:198–215 and :147–162) returns `retryingProvider(createMacosBackend(…))`.
3. **What stays out, by name.** Each fails under addendum 9 as now, and ADR-408 records why:
   - **the admission probe's no-op** (`backend.ts`' `probe`, `/usr/bin/true`): its failure reaches a harness only as the report's `level: "none"` with `noop-failed`, never as a signal or a stream, so classifying it would need a backend change;
   - **interactive starts** (`handle.interactive.start`): `tooling/test/mcp-sandbox.test.mjs` (T82a) and `sandbox`'s session cases. The client writes before the exit is known, so a start is not repeatable;
   - **NFT-5's timed samples** (`packages/sdk/test/nft5.ts`, which the containment file's short run uses at :2046): a retry would hide a sample's time;
   - **runs that start no real command:** `packages/sdk/test/handle-pre-image.test.ts`, which starts no command, and every fixture-backend run.
4. **The cases:** a new `sandbox` `test/macos/runtime-abort.test.ts`, importing `./no-network.js` first (AC1 to AC6).
   - **The fake child** is a `Spawner` (`test/fakes.ts:174–178`, the form `fakeProvider`'s `spawn` option takes) over a list of steps. Each step writes its standard error bytes, and any standard output, then raises a signal or exits. Its result has the form `runSandboxed` gives a child's death (`spawn.ts:121–130`): `{ kind: "signal", signal }` for a raised signal, `{ kind: "code", code }` for an exit.
   - It keeps each call's `command`, `request` and `signal` (a `Spawner`'s third argument, which `fakeProvider` passes as `o?.signal`, `test/fakes.ts:239–242`). No process is spawned and no `sandbox-exec` runs (design point 6).
5. **ADR-408**, citing ADR-258, ADR-345, ADR-215, ADR-217, ADR-286, ADR-290, ADR-299, ADR-303, ADR-380 and ADR-095.
   - **In its own text** it refines ADR-345 decision 1 ("An abort is a stop") and its Consequences item 3: a classified first abort in a covered harness is retried once and recorded, and a second is the stop it was. It answers ADR-345's revisit trigger "An OS-runtime abort recurs in a real case". It extends the harness forms of ADR-215 (T61's support), ADR-286, ADR-290, ADR-299, ADR-303 and ADR-380 with the retry, in ADR-258's form (immediate attempts, each logged, a fixed count), and keeps its decision 2's rule that a denial is never retried into a pass: negative checks' commands are covered too, because only an attempt that gave no answer is repeated. No landed ADR takes a line (BM-ADR-01).
   - **It records:**
     - the classification and what a harness can and cannot see (design points 1 and 3);
     - why the retry sits beneath the core (design point 2);
     - what stays out and why (deliverable 3);
     - REQ-PLAT-416's reading, and the runs that keep no attempt line (design point 7);
     - how addendum 9 reads after this ticket (design point 8);
     - D-T94n.3-1's reading 3, which this refines for REC.2;
     - its revisit triggers (a recurrence whose standard error differs from the line; an "attempt 2 of 2" line; a macOS update; REC.2's ruling on D-T94n.3-1).
6. **The records** (AC10).

## Out of scope

- **Any package source change**, in `sandbox`'s backend, its core, `sdk` or anywhere else. That includes a product retry, a seam that reports the probe's own death, and a change to `spawn.ts`' exit mapping.
- **A bound, a timeout or a check.** No per-command `timeoutMs`, vitest case bound, `until` turn count or assertion is widened or relaxed. The retry runs at once, under the same request.
- **Any other failure.** A command that answered is never retried, a denial or a wrong answer included. So are a refusal, a stop, a timeout, a fence kill and any other signal.
- **The two other death-case lines:** the LEDGER's 2026-12-12 FIX.4 line (a missing `Connection refused`, not a signal) and its 2026-12-14 line (a host denial at the dead broker's port). Both are answered commands that this ticket never sees (design point 9).
- **The spec,** and any change to the containment cases' own assertions, `LOCAL_CASES`, S6's own `retried` (ADR-258) or the kits.
- **The tightening of a landed denial reading.** `sdk-macos.test.mjs`' `sh()` (:235–254) and `sandbox`'s `outcome()`-based checks read a non-code exit as "not 0", so an abort on a denial check can pass there (review point 6).

## Acceptance criteria

- [ ] AC1 — **One retry, recorded** (deliverables 1 and 4). The fake child's steps are an abort (`RUNTIME_ABORT` and `\n` on standard error, then `SIGABRT`) and then an answer (`ok\n` on standard output, exit 0):
  - `retrying(handle, seen).exec(c, r, o)` answers `completed` with exit `{ kind: "code", code: 0 }` and standard output `ok\n`;
  - the child was called twice, each time with the same `c` and `r` (by identity) and `o.signal`;
  - `seen` holds one record: attempt 1, the handle's placement, the program, `SIGABRT`, the line, and `startedAt <= endedAt`;
  - `console.warn`, spied, printed the attempt-1 line once.

  **At FIX.14's close it fails:** the module is absent. With the module but no retry (M4), it fails. *(deterministic · layer: engineered)*
- [ ] AC2 — **A second abort still fails** (deliverable 1). The steps are abort, abort, answer:
  - the answer is the second abort: `completed`, exit `{ kind: "signal", signal: "SIGABRT" }`, its standard error reading the line from a fresh stream;
  - the child was called twice, and the third step never ran;
  - `seen` holds attempts 1 and 2, and both lines were printed.

  *(deterministic · layer: engineered)*
- [ ] AC3 — **Nothing else is retried** (deliverable 1). Each row is one step followed by an answer step. In each, `exec` answers the first step's result unchanged (exit, standard output and standard error bytes), the child is called once, `seen` stays empty and nothing is printed:
  - (a) **the program's own abort:** `SIGABRT` with `my own abort\n` on standard error;
  - (b) **an abort without the line:** `SIGABRT` with empty standard error;
  - (c) **the line under another signal:** `SIGSEGV`, and `SIGKILL` (a fence's kill);
  - (d) **the line with output:** `x` on standard output;
  - (e) **the line with another line:** `x\n` before it on standard error;
  - (f) **the backend's own kill:** exit `{ kind: "killed", by: "timeout" }` with the line;
  - (g) **an exit:** `{ kind: "code", code: 134 }` with the line (a shell's report of its child's abort);
  - (h) **a refusal:** `{ kind: "refused", code: "stale_fence" }`;
  - (i) **a write:** the line with a write set that names one created path;
  - (j) **a stop:** the abort with `options.signal` already aborted.

  *(deterministic · layer: engineered)*
- [ ] AC4 — **Beneath the guard** (deliverables 1 and 2; design point 2). The setup:
  - a core is built by `createSandbox` over `fakeProvider({ spawn })`, with the child's steps abort then answer;
  - its `authorizations` double answers `reused` for a second use of an authorization, as `test/interactive.test.ts:172–190` does;
  - the core is built first, then `retryingProvider` is applied to the same provider, in the order the composition harnesses use.
  
  Then the core handle's `exec(c, execRequest())` answers exit 0, the double was asked once, and the child was called twice. *(deterministic · layer: engineered)*
- [ ] AC5 — **The retried attempt's rows** (deliverable 1; the containment file's counts):
  - one attempt-1 record over rows that hold its exited execution, the retry's and an earlier one: `abortedRows` names exactly the record's own;
  - two exited executions of the placement inside the window: it names none;
  - an execution of another placement, or one outside the window: none;
  - an attempt-2 record: none;
  - the record's own execution beside the retry's exited one whose `at` equals the record's `endedAt`: it names the record's own.

  *(deterministic · layer: engineered)*
- [ ] AC6 — **The provider, in place** (deliverable 1):
  - `retryingProvider(p)` returns `p`;
  - the handles `p.setup` and `p.resume` give keep the original's `interactive`, `readFile` and `writeFile`;
  - a refusal from `setup` is returned as it is;
  - applied twice, a handle still makes at most two calls on abort, abort, answer;
  - a frozen provider throws.

  *(deterministic · layer: engineered)*
- [ ] AC7 — **Every landed real case, unchanged** (deliverable 2). Each assertion stays as landed (§ Notes, "Landed assertions reading the changed paths"):
  - every case in the five changed `tooling/test` files and in the `sandbox` files over `support.ts`' `backend()` passes unchanged;
  - `sandbox`'s standalone kit (S1, `tooling/kits/standalone.mjs`) passes with the new module in the kit's closure;
  - `test/macos/static.test.ts` passes unchanged.

  The reach checks R1 to R6 (§ Notes) show that each changed harness routes its commands through the retry. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — **The versions.** No package version or peer range moves: `sandbox` stays at 0.8.0 and the rest stay as FIX.14 leaves them. `pnpm api` moves no report, `pnpm semver` sizes nothing, and `pnpm-lock.yaml` does not change. *(deterministic · layer: engineered)*
- [ ] AC9 — **The style gate.** `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0. New and changed code follows `docs/contributing/style.md`. Its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class. Each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`. *(deterministic · layer: engineered)*
- [ ] AC10 — **The records** (deliverables 5 and 6). At the close:
  - **ADR-408**, as deliverable 5 gives it;
  - **the LEDGER's CLOSED line** for the 2026-11-29 watched finding and its 2026-12-12 recurrence, in FIX.7's CLOSED line's form, citing `(<change>; ADR-408)` (ledger lines § 5);
  - **the notes** appended to T102's and T106's contracts, if the coordinator takes them at the insert (ledger lines § 6);
  - **`DEFERRALS.md`:** no row opens or flips; D-T94n.3-1 takes the note in ledger lines § 8, no flip;
  - **the PR** names every `sandbox runtime abort (ADR-408)` line that its gate runs printed, with the case, the Node line and the program.

  *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The fault is the host's, and the fix is in test harnesses, so no requirement is fixed and none is stamped. § Notes names the id this ticket binds but does not stamp.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:** test code only. No part, export or graph edge changes. The tooling files import a `sandbox` test module, as they import `sdk`'s (`sdk-composed-containment.test.mjs:23–88`).
- **enforced safety by default.** Each check comes with the case that fails without it:
  - **the exact classification:** AC3, with M1 to M3;
  - **one retry, and only one:** AC1 and AC2, with M4 and M5;
  - **each attempt kept:** AC1, with M6;
  - **beneath the guard, in place:** AC4, with M7 and M8;
  - **the counts kept:** AC5, with M9;
  - **no retry after a stop or a write:** AC3 (j) and (i), with M10 and M11;
  - **unchanged:** every landed assertion of AC7, the containment teardown's group check, the signal-death checks of `real` and `tsEval`, and the fence case's assertion that its only signal deaths are the fences' `SIGKILL`s.
- **one ledger identity:** no record kind or schema moves. The kept attempts are test output, not records.
- **secrets:** fake credentials only. A record names its program only.
- **live-first acceptance:** no LV cell is claimed here.
- **reserved strings:** `RUNTIME_ABORT` is the runtime's own line, copied from the run ledgers, and is never shortened to a pattern (review point 4).
- **precedence and the settled-wording table.**
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points** (notes.md §§ 2 to 4 give the evidence; the coordinator rules any other at the insert):
  1. **What a harness sees.**
     - **It sees** an `ExecResult` (`seams.ts:27–34`): the exit's kind and signal name, `ms`, the environment record, both byte streams in full, and the write set only under `writeSet: "diff"`. Every product request uses `"none"` (`tools/src/files.ts:318`, `tools/src/shell.ts:113`, `verify/src/test-command.ts:297`, by reading).
     - **It cannot see** which process aborted. The backend's child is `sandbox-exec`, which becomes the program in the same process, and the exit carries only the signal (`spawn.ts:121–130`). Nor can it see whether the profile was applied, whether the program started, or any effect outside a diffed workspace, such as a connection or a write elsewhere.
     - **So the classification** is "consistent with an abort before the program answered", not proof. Every record fits it as far as it goes (the first standard error line only). A real abort with more output is a miss that fails as today (Stop clauses).
  2. **Why beneath the core.**
     - A composed run's command permits are single-use where the effect class is `irreversible` (`authority/src/decide.ts:414`), as are the shell tool's and the validator's test command's (by reading).
     - The core asks the guard last and then calls the placement handle (`sandbox.ts:440–517`). A retry above the core, at `wrapped`'s level, would be refused `unauthorized` (`reused`, `point.ts:567–590`).
     - So the retry wraps the provider's placement handle, which the guard has already passed. One authorization covers one command, run at most twice. AC4 holds the order, and M7 shows the other place failing.
  3. **Why the classification cannot make a pass.**
     - The other outcomes never match. A product refusal is `refused`, the backend's kills are `killed`, and a fence's kill is `SIGKILL`. A program's own abort lacks the exact line and its silence.
     - A deterministic abort recurs, so its second attempt fails.
     - The first attempt gave no answer to judge. The case's own assertions judge the retry's answer, and any effect the first attempt had stays visible to them: listener counts, absent files, egress records, fence rows.
     - The one case it cannot tell apart is a program that prints exactly that line and then aborts. No fixture program does.
  4. **The containment file's counts.**
     - A retried attempt leaves its own `starting`, `started` and `exited` rows, so it adds a group. The file's exact counts would then fail even though the retry answered: `toHaveLength` at :357, :395, :417, :471, :504, :1106, :1178, :1243, :1341, :1430, :2156, `oracleGroups` (:844), and the deltas :741–744.
     - `rows` leaves out exactly the retried attempt's execution, found by placement, window and `exited`. When the window is ambiguous it leaves out nothing, so a count fails visibly and the printed line names why.
     - The other harnesses' row reads hold as landed: lower bounds (`sdk-composed-macos`' `>= 2`, `verifier-sandbox`'s and `verify-protected`'s `> 0`), refusals that start nothing, or the last row (`generation.test.ts:81`). `fence.test.ts`' `runningGroup` (:79) takes the first recorded group, so a classified abort before its `sleep` still fails that case, as it does today. The containment fence case's `lapseAt` (:612) reads the rows before the record exists and may take an aborting attempt's live group; the fence's `stopped: 1`, its `SIGKILL`-only deaths and the teardown still judge the retried command.
  5. **What stays out,** deliverable 3, and why.
  6. **The fake child, not a process.**
     - On macOS a process that dies by `SIGABRT` is reported by the system's crash reporter, under the user's own Library (by reading, not run here). That would break host safety's "no real home".
     - The classification reads only the `ExecResult`. Its mapping from a real death is landed (`spawn.ts:121–130`) and was observed (T94a's `signal:SIGABRT`).
     - So the child is a `Spawner` whose steps write the line and then raise `SIGABRT`, in that mapped form. This is review point 3.
  7. **REQ-PLAT-416** ("reruns retain original results and consume explicit budgets"), by reading: consistent.
     - The first attempt's facts are kept where the run keeps the test process's output (`pnpm test:matrix`, a package's `pnpm test`, a direct vitest run): the printed line, and `seen` for the case. LV-11's plat-100 discards each Node line's test output (`tooling/matrix/node-lines.mjs:87`; the LEDGER's 2026-12-14 OPEN FINDINGS line, owner REC.2), and a kit child's standard error is ignored and its standard output read only for its report (`tooling/graph/example-run.mjs:211`; krn-221's runs of `sandbox`'s kit, whose S2, S3 and S6 reach `support.ts`' `backend()`). There a retried attempt keeps no line, as ADR-258's attempt lines keep none today; ADR-408 records the gap beside that finding, for REC.2.
     - The budget is explicit and fixed at one, with no default and no override.
     - No answered command, so no safety failure, is ever rerun, and nothing is quarantined.
     - ADR-095's `rerunCell` (`testkit`'s `src/acceptance.ts:223–235`) governs acceptance cells, which this ticket does not touch.
  8. **How addendum 9 reads after FIX.15** (the operator's answer 16, 2026-11-25T16:07:21.972Z, "Name the case, rerun (Recommended)"; ADR-408 records it):
     - **A classified first abort whose one retry answers**, in a covered harness, is not a signal death and not a failure. Its case is judged on the retry's answer, and no gate rerun is due. The worker copies each `sandbox runtime abort (ADR-408)` line (the case, the Node line, the program) into the run ledger's evidence and the PR, as a retained attempt, never as a pass by rerun.
     - **Everything else stays under addendum 9 as it reads now:**
       - a second abort of the same command. An "attempt 2 of 2" line is read as a signal death even where its case passed (review point 6);
       - an abort the classification does not take;
       - an abort on a path left out (deliverable 3);
       - any other signal death.
       
       For each, the whole gate reruns once from its start, the rerun is evidence only, and a second failure is a stop.
     - **In a whole-gate rerun** the same reading holds: a classified first abort whose retry answers is not the rerun's failure; an "attempt 2 of 2" line, or any other signal death, is its second failure, a stop.
     - **Where no line is kept** (design point 7: LV-11's plat-100 and the kit children), an "attempt 2 of 2" line cannot be read, so a second abort there fails only where its case's own check fails, as any abort does today.
  9. **The 2026-12-14 line** (T97b's death case, a host denial through the dead broker's port where `Connection refused` is required) **is not touched.** It is an answered command, never a signal death, so it is never classified. The same holds for the 2026-12-12 FIX.4 line. Both stay with their owners (REC.2, and the coordinator).
     - **An observation for the owners:** that symptom matches ADR-258's intermittent, fail-closed loopback denial more than this abort.
- **Landed assertions reading the changed paths.** Searched at 2f4057c0 for `realSandbox(`, `rows(`, `groups(`, `deaths`, `createMacosBackend(`, `backend(w` and `.provider`. Each passes unchanged:
  - **`tooling/test/sdk-composed-containment.test.mjs`:** all 27 of its cases, including:
    - `real`'s signal-death throw (:282–288) and `tsEval`'s (:2141–2146);
    - the teardown's group and stray checks (:148–159);
    - the counts of design point 4, and the empty registries at :547 and :955;
    - the fence case's `SIGKILL`-only deaths and the park case's none;
  - **`tooling/test/sdk-composed-macos.test.mjs`:** 3 cases;
  - **`tooling/test/sdk-macos.test.mjs`:** 5 cases;
  - **`tooling/test/verifier-sandbox.test.mjs`:** 2 cases;
  - **`tooling/test/verify-protected.test.mjs`:** 3 cases;
  - **`sandbox`:** every case of:
    - `test/macos/cases.test.ts` (20: `LOCAL_CASES`' 19 and its names case), `environment.test.ts` (6), `generation.test.ts` (2; `rows()` at :68–81), `fence.test.ts` (5; `runningGroup` :69–80), `probe.test.ts` (9), `case-variants.test.ts` (11) and `handle-opens.test.ts` (9);
    - `test/kit.test.ts` (2: S2 through `adopt`, S3's `LOCAL_CASES`, S6 through `live.ts`).
  - **Not changed, and not reading these paths:** `tooling/test/mcp-sandbox.test.mjs`, `packages/sdk/test/nft5.ts` and its users, and every `sdk`-suite case (none reaches the real backend; ADR-345 decision 1).
- **The kits that run them:** `pnpm test` per package and `pnpm test:tooling`, inside `pnpm test:matrix` on both Node lines, and the whole tree in the gate; `pnpm api` and `pnpm semver`.
- **Versions** (`pnpm api`, `pnpm semver`; ADR-340 decision 11). FIX.15 moves none: it changes test code only, as ADR-258's retry moved none (its decision 4). No report, target manifest digest, peer range or lockfile moves. If one does, the worker stops (Stop clauses).
- **ADR owned:** ADR-408. It refines ADR-345 decision 1 in its own text, and no landed ADR takes a line (BM-ADR-01).
- **The records:**
  - **OPEN FINDINGS:** the 2026-11-29 watched line and its 2026-12-12 recurrence take one CLOSED line at the close (ledger lines § 5). The 2026-12-12 FIX.4 line and the 2026-12-14 line are untouched.
  - **`DEFERRALS.md`:** no row opens or flips. ADR-408 refines D-T94n.3-1's reading 3 in its own text, D-T94n.3-1 takes a note at the close (ledger lines § 8), and REC.2 rules it with the row (review point 5).
  - **The requirement index (Form A):** nothing is stamped, so no reqindex warning falls on this file.
  - **The notes for later contracts:** no later contract names the abort, so none is owed. The coordinator may append the two in ledger lines § 6 (T102, T106) at the insert or the close (review point 8).
- **Ids bound, not stamped:** REQ-PLAT-416 (T17, ADR-095).
- **Ruled:**
  - the operator's answer, batch 2 item 3 (§ Goal);
  - the coordinator's drafter START for this insert.
- **Review points** (for the reviewers; the coordinator rules at the insert):
  1. **`sandbox`'s own harness is in scope.** Recommended in: the 2026-11-29 abort fell in `LOCAL_CASES`, through `support.ts`' `backend()`, so the line closes only with it. It is the named cut's alternative, at about 4 raw.
  2. **A composition's provider is patched in place.** It is test-only: a plain object (`backend.ts:939`) that the core and the composition share (`run-sandbox.ts:76–108`). A product seam would be package source, which is out.
  3. **The fake child is a scripted `Spawner`, not a process** (design point 6). If a real process is ruled, the case spawns `/bin/sh -c 'ulimit -c 0; printf … >&2; kill -ABRT $$'` and accepts a crash report under the host user's Library on every run.
  4. **The exact line, not a pattern.** A macOS update that moves the line number would make the classification miss, failing safe: the case fails as today, and the miss is a revisit trigger. A pattern would also match lines that have not been seen.
  5. **The CLOSED line, not a note.** What closes is the finding's cost (a gate rerun on a covered path). The host fault itself is the OS's and stays, which the line says. A note in the same form is the alternative. D-T94n.3-1's reading 3 is left to REC.2.
  6. **A second abort on a denial check.** `sdk-macos.test.mjs`' `sh()` and `sandbox`'s `outcome()` readings take a non-code exit as "not 0", so an abort on a denial check can pass silently, today on the first abort and after FIX.15 only on a second. Recommended: the "attempt 2 of 2" line is read as a signal death (design point 8). Tightening those readings is a later fix or REC.2.
  7. **The 2026-12-14 line** (design point 9): untouched, with the observation recorded.
  8. **S6's live scenarios are covered** (`live.ts` over `support.ts`), beside ADR-258's own logged retry there. T102's note says how a retry line reads in its leg.
- **Points left to the worker:**
  - helper names beyond the six exports;
  - whether AC3 is an `it.each`;
  - how `console.warn` is spied;
  - the record's field order;
  - the exact wording of the containment header's sentence.
- **Stop clauses** (stop, commit the work so far green, and return with the evidence):
  - **A package source change,** a bound, a relaxed check or a spec change would be needed.
  - **A landed assertion would change.**
  - **`pnpm api` or `pnpm semver` moves anything.**
  - **A covered harness does not reach the retry:** its provider is frozen, or its core does not take the patched `setup` or `resume` (its R check does not fail). Return PLAN-CHECK with the path.
  - **A real abort occurs during the work.** Keep its lines. If its standard error differs from `RUNTIME_ABORT`, the classification missed: return the record, and never widen the classification without a ruling.
  - **The measured count passes the checkpoint's stop-past figure.**
- **Host safety.**
  - **Loopback only:** each harness's own guard is unchanged, and the new case file imports `./no-network.js` first.
  - **Per-test roots, and no real home:** every root is a per-test temporary root, as each harness makes it.
  - **No wall-clock sleep:** the retry is immediate. The only waits are the harnesses' own bounded waits and vitest's per-case bound.
  - **No new real `sandbox-exec` call:** the new cases use the fake child. The landed real cases run as they do, plus at most one retried command per classified abort, and the R checks run one named case per file.
  - **No provider or paid call,** and fake credentials only.
  - **The cap:** the host-resource cap in force when the worker's START is written binds this ticket's worker, as that START states it. At this drafting it is worker ruling 6 for T100e: `TURBO_CONCURRENCY=2`, `VITEST_MAX_WORKERS=2`.
  - **Command hygiene:**
    - name binaries by absolute path, and check `pwd` inside the worktree;
    - never use `npx` (`npx --no-install` included), a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp` (chain notes, T69);
    - give every validator run `--json` into scratch.
- **Anchors to re-confirm at the base:**
  - the harness lines above, as FIX.14 leaves them (FIX.14 changes `reference-agent`'s test code only);
  - `support.ts`' `backend()`;
  - the core's `open` and guard order;
  - the versions;
  - that ADR-408 is free.
- **Watched gates:** the composition census (krn-224); krn-221 (the kit-run-threw finding, owner REC.2); the SIGABRT finding itself (this ticket's subject; a real abort in its own gate runs is read by design point 8); the 2026-12-14 death-case line (REC.2).
- **Size.** Raw counts, priced at 3.4 times with 2.9 beside it, the harness and the cases apart (notes.md § 6). The 3.4-times price is the one the checkpoint and the stop use, against the read budget of about 1,050. There is no package source, so the harness is priced as the source class.

  | file | raw | at 3.4 times | at 2.9 times |
  |---|---|---|---|
  | `sandbox`'s `test/macos/runtime-abort.ts` (new): header 8, imports 5, the line and the record type 10, `classify` 18, `retrying` 22, `retryingProvider` with its `WeakSet` 12, `abortedRows` 10 | 85 | 289 | 247 |
  | `tooling/test/sdk-composed-containment.test.mjs`: import 1, the case's list and its reset 2, `realSandbox`'s call 1, `rows`' exclusion 3, the teardown's whole read 2, the header's sentence 3 | 12 | 41 | 35 |
  | `sandbox`'s `test/macos/support.ts`: import 1, `backend()` 1, its doc 2 | 4 | 14 | 12 |
  | `tooling/test/sdk-composed-macos.test.mjs`, `sdk-macos.test.mjs`, `verifier-sandbox.test.mjs` and `verify-protected.test.mjs`: import 1, the call 1, a comment 1, each | 12 | 41 | 35 |
  | **harness** | **113** | **384** | **328** |
  | `sandbox`'s `test/macos/runtime-abort.test.ts` (new): header 8, imports 8, the fake child 18, AC1 16, AC2 10, AC3's rows 24, AC4 22, AC5 14, AC6 8 | 128 | 435 | 371 |
  | **cases** | **128** | **435** | **371** |
  | **FIX.15** | **241** | **819** | **699** |

  - **At the measured rates, by class:**
    - **the harness** at FIX.5's 1.6 (source) to FIX.7's 2.5: about 181 to 283;
    - **the cases** at 2.5 (FIX.5's cases, FIX.7) to 3.0 (FIX.11, T100c): about 320 to 384;
    - **together:** about 501 to 667.
  - **Overall:** FIX.9's and FIX.6's 1.8 give about 434; FIX.7's 2.5 about 603; T100d's 2.6 about 627; FIX.11a's, FIX.10's and FIX.12's 2.7 about 651; FIX.11's and T100c's 3.0 about 723.
- **The run mutants** (run, not committed; each fails the case named):
  - **M1:** `classify` takes any signal: AC3 (c) fails, the child called twice.
  - **M2:** `classify` takes standard error that contains the line: AC3 (e) fails.
  - **M3:** `classify` ignores standard output: AC3 (d) fails.
  - **M4:** no retry: AC1 fails, answering the abort.
  - **M5:** two retries: AC2 fails, with three calls and an answer.
  - **M6:** nothing kept or printed: AC1 fails on `seen` and on the line.
  - **M7 (the place):** AC4's harness applies `retrying` to the core's handle in place of `retryingProvider` to the provider. AC4 fails: the second attempt is refused `unauthorized` at `["request", "authorization", "reused"]`.
  - **M8:** `retryingProvider` patches a copy: AC4 fails (the core built first keeps the original) and AC6 fails (`retryingProvider(p) === p`).
  - **M9:** `abortedRows` names every match in the window, or closes it at `endedAt`: AC5's two-execution row, or its boundary row, fails.
  - **M10:** the stop guard dropped: AC3 (j) fails.
  - **M11:** the write-set guard dropped: AC3 (i) fails.
  - **R1 to R6 (the reach checks).** With `retrying`'s `exec` set to throw `ADR-408 reach` on its first call (a scratch edit, reverted and checked byte-exact with `cmp`), one named case in each covered file fails on that throw, run with vitest's `-t`:
    - R1: the containment file's network cell;
    - R2: `sdk-composed-macos`' admitted run;
    - R3: `sdk-macos`' variant case;
    - R4: `verifier-sandbox`'s first case;
    - R5: `verify-protected`'s first case;
    - R6: `sandbox`'s `ac9` case in `cases.test.ts`.
    
    Each is a real case's single run, under the cap.
- **The worker's checkpoint.**
  - **What comes first:**
    - the module (deliverable 1);
    - the case file's header, imports, fake child, AC1, AC2, AC3 and AC5;
    - the containment file's wiring.
    
    That is about 195 raw: about 663 at 3.4 times and about 566 at 2.9. Then the worker measures, and states the measured figure.
  - **The rest** is about 46 raw: the five other harnesses (16), AC4 (22) and AC6 (8).
  - **The stop-past figure.** If the measured count is above about 850, the rest, at the rate the work so far ran, would take the whole past the read budget. Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-file breakdown.
    - 850 is 1,050 × 663 / 819, so the stop catches a rate above about 4.4 times (850 / 195).
    - The measured count is compared as it stands, never multiplied.
  - **The named cut.** On a PLAN-CHECK, AC4 goes out: about 22 raw, about 75 at 3.4 times. M7 is then shown by reading only: the guard is the last pre-check before `h.exec` (`sandbox.ts:440–517`), and AC6 still holds the in-place patch. The PR says so.
  - **No split:** the whole is about 819 at 3.4 times, inside the read budget.
- **Why this is an insert.**
  - The abort has recurred in five gate runs since 2026-11-29, four of them in one landed real case, and each cost a whole gate rerun under addendum 9.
  - The operator chose a small test-only retry over keeping the rule as it is.
  - The legs that follow (T101 to T106) run these harnesses in every gate, so the fix lands before them.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
