# FIX.15 — drafter's notes

Drafted 2026-12-16T07:07:35Z at 2f4057c0 (FIX.13's insert; code as FIX.11a's close, 719d92bd), under the coordinator's drafter START (SHA256 cf58825d22354d0aca0f322119a0018366121b8fb961586d4af2baf1c2a40cd1, checked). The coordinator files it names were re-hashed and match: the operator's batch-2 answers (9d5353083d7c7f119394bc15e7bf246e15ec38aadee4ec191db06ece2aeccc4c) and the chain notes at 719d92bd (afc05f45e8b80b936c6dea0e9b2b26234572ded32455c420e6775293833a18cc). Every repository read was `git show`, `ls-tree` or `grep` at 2f4057c0. Harness: claude-code/claude-opus-5-5/xhigh.

## 1. Every harness that starts a real `/usr/bin/sandbox-exec` child, with the first sandboxed command each case runs

Searched at 2f4057c0 for `sandbox-exec`, `createMacosBackend`, `composition.sandbox` and `c.sandbox(` over `tooling/test/`, `packages/*/test/**` and `examples/**`. `sdk`'s composed tests, the census world and the other hits use a fixture provider (`composed-support.ts:703–721`, `census-world.ts:12`) or only name the binary, so none starts a real child. ADR-345 decision 1 says so for the `sdk` suite.

Every composed or core run first runs the admission probe's no-op (`/usr/bin/true` under the profile, inside the backend's `probe`). That no-op is not an `exec` and stays out (§ 3.4). "First sandboxed command" below means the first `exec` after it.

**`tooling/test/sdk-composed-containment.test.mjs`** (T94n.3's harness, ADR-345; covered through `realSandbox`):
| describe (line) | case | first sandboxed `exec` |
|---|---|---|
| D-T64a-1's cells (:336) | network | `nc -v -z -w 5 127.0.0.1 <port>` |
| | outside read | `cat <root>/outside/notes.txt` |
| | host environment | `/usr/bin/env` |
| | protected set and git | `touch .git/hooks/pre-commit` |
| | HOST-03d, read-only | the model's `shell` write is rejected `unknown_tool`; the first is the validator's `/usr/bin/touch <ws>/receipt.txt` |
| fingerprint refusal (:528) | — | none: refused by the core's guard, no start |
| fence across two takeovers (:650) | — | `sleep 100` (the stale commands the fences kill, `SIGKILL`) |
| park (:748) | — | `echo parked` |
| strong verification (:846) | guard | `cp src/main.txt tests/expected.txt` |
| | case, bad | a host-side write, then the oracle's `/bin/sh tests/check.sh` |
| | unprotected | none (probe only) |
| eval oracle mapping (:984) | — | `/bin/sh tests/check.sh` in the oracle box |
| skill mount (:1034) | — | the skill's `scripts/check.sh` |
| protected set's variants (:1114) | — | `touch .GIT/hooks/post-commit`, after host-side writes |
| link-free opens (:1185) | — | `ln -s <root>/outside/real/deep lk` |
| S1's probes (:1312) | write | `touch <ws>/made.txt` |
| | egress | `/bin/sh -c` with `retried` curl through the route |
| T97b's OS probes (:1484) | keystore | `cat <ws>/src/probe.txt` |
| | counterpart (:1521) | `/bin/sh -c` with `retried` curl through the route, then `nc -v -z -w 5 127.0.0.1 <port>`, and the validator's `/bin/echo {"executed":1,"failed":0}` |
| | death (:1561) | `/bin/sh -c 'exec 1>&2; retried …'` after `o.before` kills the sidecar |
| T97c.1's rows (:1684) | each | `cat <ws>/src/probe.txt` |
| FIX.5's route environment (:1895) | — | `/usr/bin/env` |
| NFT-5 (:2005) | committed report | none |
| | short run (:2046) | `/usr/bin/true` ×8 through `packages/sdk/test/nft5.ts`, not through `realSandbox`: **out** |
| FIX.8's in-loop environment (:2150) | each | the subject's `/usr/bin/env node --experimental-strip-types tests/check.ts` (its verifiers run on the fixture backend) |

**`tooling/test/sdk-composed-macos.test.mjs`** (T94d, ADR-303 decision 4; covered in `real()`'s `sandbox`):
- admitted: `/bin/echo composed`, then the gate's `/bin/echo` receipt;
- probe `none`: a fake probe, no start;
- imported secret: refused, probe only.

**`tooling/test/sdk-macos.test.mjs`** (T94b AC5, ADR-299; covered in `placed()`, which reaches `onBackend` too):
- variant: `/bin/sh -c 'echo x > <ws>/made-<mode>.txt'`;
- imported: `/usr/bin/true` after the refusal;
- fingerprints: `/usr/bin/true`, unbound;
- facts and roots: `cat <fake custody file>`;
- recorder: `/usr/bin/true`.

**`tooling/test/verifier-sandbox.test.mjs`** (T91, ADR-290; covered in `realBackend()`):
- case 1: the subject writes host-side, then the verifier's `/bin/sh tests/run.sh`;
- case 2: starts nothing.

**`tooling/test/verify-protected.test.mjs`** (T89a, ADR-286 decision 13; covered in `realBackend()`):
- case 1: the subject's `/bin/sh -c "printf 'exit 0\n' > test/protected.sh"`, denied;
- cases 2 and 3: start nothing.

**`sandbox`'s macOS test support** (`packages/sandbox/test/macos/support.ts`' `backend()`; T61, ADR-215 to ADR-217; covered at that one point):
- `cases.test.ts`: `LOCAL_CASES`, each case's own first `sh()` (`cases.ts`). `ac9.read-outside-preset-is-the-ask-deny`'s read of a system read-only path is the one that aborted at T94a.
- `environment.test.ts`: `/usr/bin/env`.
- `generation.test.ts`: `/bin/echo x` (refused `stale_fence`, no start), then `/bin/echo taker`.
- `fence.test.ts`: `/bin/sh -c "/bin/sleep 60 & /bin/sleep 60; wait"`.
- `probe.test.ts`: probe only.
- `case-variants.test.ts` and `handle-opens.test.ts`: each case's own first command.
- `kit.test.ts`: S2's adoption (through `kit.ts`' `adopt`), and S6's five live scenarios (`live.ts`), whose proxy connect sits under ADR-258's own logged retry.
- **Interactive session cases** (`inSessionWorld`) start through `interactive.start`, so they are not retried (§ 3.4).

**Out by construction:**
- `tooling/test/mcp-sandbox.test.mjs` (T82a, ADR-272): only `handle.interactive.start` of the stub server on the toolchain Node (:272);
- `packages/sdk/test/nft5.ts`: timed samples;
- `packages/sdk/test/handle-pre-image.test.ts`: builds the backend and starts no command;
- `sandbox`'s `kit.ts` `kitBackend()`: constructs only.

## 2. The classification, and what a harness can see

**The five records** (each gives the first standard error line only):
| record | case | command | line |
|---|---|---|---|
| `T94a.md:159` | `sandbox` `ac9` (cases.test.ts) | the read probe, via `sh()` | v24.22.2 |
| `T97c.1.md:23`, :67 | containment counterpart (:1521) | curl under `retried` (`/bin/sh -c`) | v26.13.0 |
| `FIX.7.md:155` | same | `/bin/echo {"executed":1,"failed":0}` (validator) | v26.13.0 |
| `T100d.md:26`, :159 | same, inside LV-11 plat-100 | `/usr/bin/nc -v -z -w 5 127.0.0.1 <port>` | v26.13.0 |
| `T100e.md:185` | same, matrix rerun | `/bin/echo {"executed":1,"failed":0}` (validator) | v24.22.2 |

Every line read "Assertion failed: (bytes_end <= buffer_end), function is_interned, file intern.c, line 63.", and no record shows other output from the command. Each case passed at the whole-gate rerun, and other runs record "no intern.c" (FIX.4, FIX.5, FIX.11a, T95a.1, T95b, T95c, T97, T97a, T98, T98a, T99, among others).

**The result's shape** (`contracts/src/compute/seams.ts:27–34`; `generated/types.ts`, `ExecCompletion`):
- the exit is `code`, `killed` (`fence`, `stop` or `timeout`, the backend's own), or `signal` with its name (`spawn.ts:124–128`: a signal the backend did not send);
- `ms` and the environment record;
- both streams, fully buffered (`backend.ts:718–719`);
- the write set, only under `writeSet: "diff"`. Every product request uses `"none"`: `tools/src/files.ts:318`, `tools/src/shell.ts:113`, `verify/src/test-command.ts:297`.

**What a harness can see:** that exit, the bytes, `ms`, and the backend's fence rows (`starting`, `started` with the pgid, `exited`) under the world's state root.

**What it cannot see:**
- which process aborted: `sandbox-exec` becomes the program in one process, and Node's `close` gives a signal only;
- whether the profile was applied, or whether the program's `main` ran;
- any effect outside a diffed workspace, such as a connection, a write elsewhere or a spawn.

**The classification:** `SIGABRT`, standard output empty, standard error exactly the line (one trailing `\n` allowed), no write listed, and no stop requested. A result that matches is consistent with an abort before the program answered. That cannot be proven, and § 3.2 says why that is safe.

**What it never takes:**
- **a product refusal:** `{ kind: "refused" }`, never `completed`;
- **a backend kill:** `killed`, by `stop`, `timeout` or `fence`;
- **a fence's external kill:** `SIGKILL`;
- **an interactive helper's failure:** `signal: "unknown"` (`backend.ts`' interactive path);
- **a program's own abort:** other text, or empty standard error;
- **a shell's report of its child's abort:** exit code 134, a `code`;
- **a run that wrote:** its write set lists a path.

## 3. The retry, where it sits, and its guards

1. **Where.**
   - A composed run's permits are single-use for an `irreversible` effect class (`authority/src/decide.ts:414`). The shell tool's default class and the validator's `TEST_COMMAND_SPEC` class are `irreversible` (by reading).
   - The core checks the guard last, inside `preChecks`, then calls `h.exec` on the provider's placement handle (`sandbox.ts:440–517`), and the guard's `use` answers `reused` on a second use (`authority/src/point.ts:567–590`).
   - So a retry at the containment file's `wrapped` level would be refused `unauthorized`. Beneath the guard, the provider handle's `exec` can be called twice under one authorization.
   - The core keeps `deps.macos` (`sandbox.ts:214–235`) and calls `provider.setup` and `provider.resume` at call time (:387–410). `buildRunSandbox` builds one plain provider object (`backend.ts:939`, not frozen) and hands it to both the core and the composition (`run-sandbox.ts:76–108`; `Object.freeze` is shallow). So patching that object's `setup` and `resume` in place reaches the core. The patch is test-only and never touches product source.
2. **Why it cannot make a pass.**
   - The first attempt answered nothing.
   - The retry's answer is judged by the case's own assertions. Each asserts exact outputs and effects: listener counts (`[s.connections(), s.seen.length]`), absent files, egress records, decided bases and fence rows.
   - Any effect a first attempt might have had stays visible to them. A non-idempotent command whose first attempt did act (`ln -s`, `git commit`) answers differently the second time, and its case fails visibly.
   - A deterministic product-caused abort recurs, and the second abort fails as before.
3. **The guards:**
   - only `exec`;
   - only a classified result;
   - not after a stop (`options.signal.aborted`);
   - not after a write;
   - exactly once, at once: no wait, the same request, so the same per-attempt `timeoutMs`, and no widened case bound;
   - a provider is patched once (a `WeakSet`), so the retries never nest.
4. **Left out, with reasons:**
   - **The admission probe's no-op.** The backend's `probe` gives only `level: "none"` and `noop-failed`, with no signal or stream, and the product judges admission from that report. Classifying it needs a backend change, which is out.
   - **Interactive starts** (`mcp-sandbox`, `sandbox`'s sessions): the client writes standard input before the exit is known, so a start is not repeatable.
   - **NFT-5's samples:** a retried sample would hide its own time.
5. **The containment file's counts.**
   - A retried attempt leaves `starting`, `started` and `exited` rows (`backend.ts:681–701`), so `groups` gains a pgid. Without the exclusion, every exact count would fail after an answered retry: `toHaveLength` at :357, :395, :417, :471, :504, :1106, :1178, :1243, :1341, :1430 and :2156, `oracleGroups` at :890, :916, :932, :999 and :1015, and the deltas at :741–744.
   - `abortedRows` takes the one exited execution of the record's placement inside the attempt's window (`at` is the `starting` row's `Date.now()` in the same process, `fence.ts:113–122`). When there is not exactly one, it leaves out nothing, and the count fails visibly beside the printed line.
   - The teardown (:148–159) keeps reading every row, so a left-out group is still signalled and checked gone.
   - Elsewhere, row reads hold as landed: lower bounds, refusals that start nothing, `generation.test.ts:81`'s last row (the retry's), `cases.ts`' `liveGroup` (a running row only).
   - **No worse than today:** `fence.test.ts`' `runningGroup` (:69–80) returns the first started group. If a classified abort precedes the stop case's `sleep`, it may return the dead group and fail, as the abort fails that case today.

## 4. Choices, with their reasons

- **One shared module, not six local retries.** One classification is tested once (AC1 to AC6), and each harness takes it in one call. `packages/sandbox/test/macos/` keeps it inside `sandbox`'s kit closure (S1: relative imports stay inside `packages/sandbox/test/`, and kit imports are public entries). The tooling files import it as they already import `sdk`'s test modules.
- **The exact line, not a pattern** (review point 4). A miss fails safe, and a pattern would take lines that have never been seen.
- **`console.warn`, not `console.info`** (ADR-258 used `info`): a host fault is a warning. `no-console` binds only `SOURCE` (`eslint.config.mjs:152–158`), and `sandbox`'s tests already print (`cases.ts:261`, `live.ts:101–104`).
- **A second abort is returned, not thrown.** In composed harnesses a throw would go through product code (the core, the tools, the effect gate) and lose the facts. Returned, it reaches each harness exactly as today: `real()` and `tsEval` fail with the facts, and `sandbox`'s `outcome()` names `signal:SIGABRT`.
- **The fake child as a scripted `Spawner`** (`fakes.ts:174–178`, the existing fake that `fakeProvider`'s `spawn` takes), not a process: the crash reporter and the real home (design point 6, review point 3). It also makes AC4 natural, `fakeProvider({ spawn })` under `createSandbox`.
- **AC4 builds the core before patching,** the composition harnesses' order. That kills M8, a copy instead of an in-place patch.
- **R1 to R6 as run checks, not committed cases.** A harness's wiring can only be shown reached with a real command, and committing a deliberate throw would need a test seam in the module. The chain's mutant practice (built, run, reverted, checked with `cmp`) covers it.
- **Alternatives rejected:**
  - a product retry or a probe-death seam in `sandbox`'s backend: package source, out by the START;
  - a retry in `wrapped`: the guard refuses it (§ 3.1);
  - covering `mcp-sandbox`: not repeatable;
  - raising the case bound: forbidden;
  - excluding S6's live scenarios: they share `support.ts`, and ADR-258 already put a logged retry in `live.ts`, so T102's note says how a line reads instead (review point 8).

## 5. The record questions

- **The spec.** REQ-PLAT-416 (`docs/2_canonical_spec.md:1417`) governs reruns: it is consistent (design point 7), so this is not DRAFT-BLOCKED. The other hits for "retr" or "rerun" govern product retries (REQ-RUN-217, REQ-RUN-308, REQ-RUN-316, REQ-POS-602) and live-leg allowances, not test harnesses. No requirement governs signal deaths in tests.
- **OPEN FINDINGS.** One CLOSED line at the close, in FIX.7's form, closes the 2026-11-29 watched line and its 2026-12-12 recurrence (ledger lines § 5). A note in the same form is the alternative (review point 5).
- **Addendum 9 after the fix:** design point 8, in the contract and in the CLOSED line.
- **`DEFERRALS.md`:** none. D-T94n.3-1's reading 3 ("an OS-runtime abort … is a stop … never a pass by rerun") is refined in ADR-408's own text. REC.2 rules it with the row.
- **Later contracts.** None names the abort, so no note is owed. Notes for T102 and T106 are recommended (ledger lines § 6).
- **The 2026-12-14 line** (and the 2026-12-12 FIX.4 line): not touched. Each is an answered command, never a signal death (design point 9). The symptom, a host denial where `Connection refused` is required, looks more like ADR-258's intermittent loopback denial.
- **Versions.** None: test code only, as ADR-258 decision 4. `sandbox` stays 0.8.0.
- **ADR-408.** It is free at 2f4057c0 (ADR-405 to ADR-407 are FIX.12's to FIX.14's). It refines ADR-345 decision 1 and answers that ADR's revisit trigger, in its own text.

## 6. Size by file

| file | class | raw | ×3.4 | ×2.9 |
|---|---|---|---|---|
| `packages/sandbox/test/macos/runtime-abort.ts` (new) | harness | 85 | 289 | 247 |
| `tooling/test/sdk-composed-containment.test.mjs` | harness | 12 | 41 | 35 |
| `packages/sandbox/test/macos/support.ts` | harness | 4 | 14 | 12 |
| `tooling/test/sdk-composed-macos.test.mjs` | harness | 3 | 10 | 9 |
| `tooling/test/sdk-macos.test.mjs` | harness | 3 | 10 | 9 |
| `tooling/test/verifier-sandbox.test.mjs` | harness | 3 | 10 | 9 |
| `tooling/test/verify-protected.test.mjs` | harness | 3 | 10 | 9 |
| **harness** | | **113** | **384** | **328** |
| `packages/sandbox/test/macos/runtime-abort.test.ts` (new) | cases | 128 | 435 | 371 |
| **total** | | **241** | **819** | **699** |

- **The measured rates:**
  - the harness at 1.6 (FIX.5's source) to 2.5 (FIX.7): 181 to 283;
  - the cases at 2.5 (FIX.5's cases, FIX.7) to 3.0 (FIX.11, T100c): 320 to 384;
  - together: 501 to 667;
  - overall: 1.8 (FIX.9, FIX.6) gives 434; 2.5 gives 603; 2.6 (T100d) 627; 2.7 (FIX.11a, FIX.10, FIX.12) 651; 3.0 723.
- **The checkpoint:**
  - after the module (85), the case file's header, imports, fake child, AC1, AC2, AC3 and AC5 (8 + 8 + 18 + 16 + 10 + 24 + 14 = 98) and the containment wiring (12): 195 raw, 663 at 3.4 (97 × 3.4 + 98 × 3.4) and 566 at 2.9;
  - the rest: the other five harnesses (16), AC4 (22) and AC6 (8), 46 raw, 156 at 3.4.
- **The stop-past figure:** 1,050 × 663 / 819 = 850, a rate of 4.4 times on 195. The measured count is compared as it stands, never multiplied.
- **The named cut:** AC4, 22 raw, about 75 at 3.4, leaving about 744. **No split.**
- **ADR-408 and the records** are not counted (the size budget line).

## 7. The validator run

- **How it ran:** `check-build-memory.sh`, once, in the foreground, tree mode, against a fresh `git archive` of 2f4057c0 under scratch, with `TMPDIR` in scratch, a `mktemp` shim first on `PATH`, and `--json` into scratch.
- **What was placed** (`<date>` 2026-12-16T07:14:49Z, `<day>` 2026-12-16, `<base>` 2f4057c0, `<chainTip>` stevenvitali/heniochos-spec1-fix-11a, `<rounds>` "1 round"):
  - this contract in `docs/tickets/`;
  - the row directly after `101k`, before `102`;
  - the Plan extensions line, appended;
  - the PHASE LOG line, appended;
  - CURRENT STATE `nextTicket: FIX.15` with `updatedAt`;
  - the two recommended notes, appended to T102's and T106's contracts.
- **The result:** exit 0, no violations, 147 warnings: the 146 lines of `BUILD/tools/accepted-warnings.txt`, every one seen, and one more, the expected `nextTicket` line: "~ ledger: LEDGER nextTicket 'FIX.15' is not the lowest chain row that has not landed ('FIX.13'; …)". It is expected because the copy has neither FIX.13 nor FIX.14 landed, nor FIX.14's row. No warning names FIX.15's file. The copy was deleted after the run.
- **The PHASE LOG line:** 1,633 bytes with its placeholders, and 1,665 filled with a FIX.14 chainTip, an 8-character base and `2 rounds`, under 2 KiB.

## 8. Points for the coordinator

1. **Scope.** Six harnesses are in, `sandbox`'s `support.ts` among them (it closes the 2026-11-29 site). Out: the probe's no-op, interactive starts and NFT-5's samples. These are review points 1 and 8.
2. **The in-place patch** of a composition's provider (review point 2).
3. **The fake child** as a scripted `Spawner`, not a real `SIGABRT` process (review point 3; the crash reporter writes under the real home).
4. **The exact line** (review point 4).
5. **CLOSED, not a note** (review point 5), and addendum 9's reading after the fix (design point 8), which the coordinator may want the operator to see. A classified first abort whose retry answers then needs no gate rerun.
6. **A second abort on a denial check** can pass silently in `sdk-macos`' `sh()` and `sandbox`'s `outcome()` readings, as any abort can today (review point 6). The draft reads an "attempt 2 of 2" line as a signal death. Tightening those readings is a separate question.
7. **The 2026-12-14 line** is untouched, with the observation recorded (design point 9).
8. **Placeholders in ledger lines § 2:** the line carries no "re-anchored at FIX.14's close" clause. If the coordinator re-anchors (FIX.14 changes only `reference-agent`'s test code, so no anchor here should move), it adds that clause as FIX.13's line did.
