# FIX.12 — The local host reads a lease holder's start time

- **Spec:** `docs/tickets/101f_FIX.12__holder-start-time-probe.md` (SHA256 `5d2900e4…`, the START's pin), unedited.
- **Branch:** `stevenvitali/heniochos-spec1-fix-12`, base `stevenvitali/heniochos-spec1-fix-8` at `15415c4a` (FIX.12's insert, on FIX.8's close `132450ac`). PR stacked (opened by the coordinator at landing).
- **Run:** one worker context, under the coordinator's START (`_coordinator/2026-12-15-FIX.12-worker-start.txt`, SHA256 d0fc1597…) and the worker prompt (a65c9a4f…). No ruling was asked for and no stop clause fired.
- **Commits:**
  - the change (`fix(ledger): FIX.12 the local host reads a lease holder's start time`): the new internal `host-probe.ts`, `sqlite.ts`' kept start and probe, the README, the version, the API reports, the new `host-probe.test.ts` and its fixture, ADR-405 with the regenerated ADR index, the run ledger and this body;
  - then the close (`docs(build): close FIX.12`): the run ledger, DEFERRALS (D-T25-1's note), BUILD_INDEX and the LEDGER (the two CLOSED lines and the done line). The CI record (`docs/build/logs/ci-FIX.12.json`) is gitignored; the trace is not recorded (§ Verification).
- **ADR:** ADR-405, taken out of turn (ADR-401 to ADR-404 are held by FIX.9 to FIX.11a, which land after FIX.12). It records AC8's nine points and cites, never amends, ADR-118, ADR-119, ADR-116, ADR-299, ADR-248, ADR-263 and ADR-340.
- **Requirement ids:**
  - **REQ-RUN-331** (spec :1606), stamped as a part, fixture-verified (AC1 to AC6) and engineered (ADR-405): "its holder is a dead process on the same host". On the local tier on macOS, a holder whose pid now belongs to a process with a later start time is found dead at once, as R3 §5.3 item 3 states; before, only a gone pid was. On other platforms a gone pid still is, and a reused one waits for the expiry (ADR-405 decision 9). The legs stay T103's at GATE-LIVE-0 and T121's at GATE-LIVE-1 (D-T25-1). The manifest's index assigns REQ-RUN-331 to T25.
  - **Bound, not stamped:** REQ-RUN-330 (T25's: the lease records the holder's process start time, which it still does, from Node's time origin, by today's formula only when that gives no finite value); REQ-PLAT-101 (T1's: core parts use only `node:` built-ins, which `node:child_process` is); REQ-PLAT-302 (T24's: several local processes on one store, whose held branch, INJ-02l, stays `held`).

## Summary

In T100e's gate runs 2 and 3 (LV-11), krn-221 found `kit.s3-failed` for `packages/effects/test/kit.ts`: the scenario `the-crash-matrix-holds-under-sigkill-on-memory-sqlite-and-the-hand-rolled-adoption` threw `scenario-threw.error.takeover-refused-held`. `localHost().probe` read a dead holder's pid as `running`, with no start time, whenever another process had taken it or held one this process may not signal (`EPERM`). So `holderDead` kept the lease to its 30 s expiry, and the crash rig's immediate takeover was refused `held`. On the build host, under other jobs' load, pids wrap in minutes.

- **The reading** (`packages/ledger/src/host-probe.ts`, new and internal: only `sqlite.ts` imports it, and neither `sqlite.ts` nor `index.ts` re-exports it):
  - `START_TOLERANCE_MS = 5_000`, the late-side tolerance;
  - `ownStart(clock)`: this process's start, Node's `performance.timeOrigin` as an ISO instant on every platform; today's formula (`Date.now() − process.uptime() × 1000`, rounded) only when that gives no finite reading. It starts no child process;
  - `holderProbe(reads)` over injected reads (`self: { pid, processStart }`, `signal(pid)`, `readStart?(pid)`). With no reader it is the landed probe: `gone` on `ESRCH`, otherwise `running` with no start. With one, in order: (1) a pid that is not a positive safe integer is `running`, unsignalled and unread; (2) this process (same pid and start string) is `running` with that start, unsignalled and unread; (3) `ESRCH` is `gone`, any code but `EPERM` is `running` with no start, success or `EPERM` goes on; (4) a holder start that does not match `heniochos/lease-holder@1`'s `processStart` pattern and parse is `running` with no start; (5) the self-check: this process's own reading must not be later than its recorded start by step 6's rule, a pass kept for the probe's life, a failure not kept and answered `running` with no start; (6) the pid's start is read: unread is `running` with no start, more than 5 s after the holder's start is `running` with that start, any other reading `running` with the holder's own string;
  - `startReader(platform, exec = execFileSync)`: on `darwin` only, `/bin/ps -o lstart= -p <pid>` with exactly `encoding: "utf8"`, `env: { LC_ALL: "C", TZ: "UTC" }`, `timeout: 2_000`, `killSignal: "SIGKILL"`, `maxBuffer: 4_096`, `stdio: ["ignore", "pipe", "ignore"]` and `shell: false`; any throw is no start. Every other platform, Linux included, has none;
  - `parseLstart(text)`: the trimmed `lstart` text (`Tue Dec 15 15:44:52 2026`, the day space-padded) as UTC with `Date.UTC`, to the second; anything else undefined.
- **The local host** (`sqlite.ts`): the start is taken at the first `localHost()` call and kept in module state, so every later call in the process gives the same string; the probe is `holderProbe` over `process.pid`, the kept start, `process.kill(pid, 0)` and `startReader(process.platform)`. The host name rule and the signature `localHost(): LeaseHost` are unchanged. Nothing runs at import.
- **So** `holderDead`'s landed rule decides unchanged: a later start differs from the holder's (dead), a match equals it (alive), no start is never dead. A takeover from a reused pid records `holder_dead`, as from a gone one.

## Deviations

None. Every deliverable and AC is built as the contract gives it. The points the contract left to the worker (the internal names and the reads' shape, the fixture's form, the describe titles and AC1's tabulation) are recorded in ADR-405 decision 5.

## The landed assertions this change touches

Each passes unchanged (AC7); no landed case, kit, census or source outside `ledger`'s `sqlite.ts` changed:

- **`ledger`:** `test/multiprocess.test.ts` (T25 AC8's `held`, `holder_dead` and `released`; T78a AC3's `holder_dead` then `held`; the no-daemon keys) with `test/fixtures/writer.child.mjs`, and every other `ledger` case. The conformance suite (`src/conformance.ts`, with its reused-pid case) and the fake hosts of `test/kit.ts`, `test/fixtures/governance.fixture.ts`, `test/fixtures/waits.fixture.ts` and `test/sweep.test.ts` never call `localHost()`.
- **`effects`:** the crash matrix (`test/crash/**`, run by `test/kit.ts`'s S3 and by the package suite): `leaseAndFence`'s `holder_dead`, `held`, `operator`, `superseded` and `released`, and the storm's one recovery with every other storm resume refused; `recovery-kill.test.ts`' `holder_dead`, `resume-kill.test.ts`, `settlement-kill.test.ts`, `waits-kill.test.ts` and `attempts.test.ts` with their child fixtures. Its fake hosts stay as they are.
- **`kernel`:** `test/support.ts`'s fake host, unchanged.
- **`reference-agent`:** the denial records' "the only process started is the sidecar's fork" (`test/nft34.test.ts`, `packed.test.ts` (two), `headless-child.test.ts`, `headless-scan.test.ts`). `localHost()` starts no child process, and the probe starts one only to read another live process's holder: none of these boxes does (each runs in a fresh home, and its own holders take the own-process path).
- **`sdk`:** every case over the store port (`src/defaults/roles.ts`). Its resumes take over by expiry or release.
- **The kits:** krn-221's member kits, the `effects` kit's S3 crash matrix among them, and `tooling/test/standalone.test.mjs`.

## Acceptance criteria

| AC | layer | status | evidence |
|---|---|---|---|
| AC1 the decision table | fixture-verified | met | `host-probe.test.ts` "AC1: the decision table, over fake reads on darwin": rows a to n, 20 cases, each asserting the probe's exact answer, the signal and start reads called, and `holderDead` over a same-host `LeaseHost` |
| AC2 the self-check's memory and the kept start | fixture-verified | met | "AC2: …": a pass kept (one own read over two probes); a failure not kept (no start, then the later start; two own reads); the time origin on `darwin` and `linux` with the reader never called; today's formula for `NaN` and `Infinity`; the real first `localHost()` start against the real reader (macOS; skipped elsewhere with the reason); the kept start |
| AC3 the parser | fixture-verified | met | "AC3: the lstart parser": six rows |
| AC4 the reader's bounds and the other platforms | fixture-verified | met | "AC4: …": one exec call deep-equal to the contract's options; a timeout throw and a status-1 throw give no start; `linux`, `win32`, `freebsd` with no reader, today's answers, nothing executed |
| AC5 real processes | fixture-verified | met | "AC5: real processes, on macOS only": a to e on real children (`process.execPath`, empty environment, SIGKILL teardown) and pid 1 |
| AC6 the mutants | fixture-verified | met | M1 to M9 below, each killed on its named case's own assertion |
| AC7 no other assertion changes; the gate | fixture-verified | met | § Verification |
| AC8 ADR-405 | engineered | met | `docs/adr/ADR-405-the-local-host-reads-a-lease-holders-start-time.md` |
| AC9 the records | engineered | met | the close commit: the LEDGER's two CLOSED lines and D-T25-1's note |
| universal | engineered | met | § Verification; the run ledger |

## Mutants

Each applied to `src/host-probe.ts` by an exact replacement, built (`tsc -p tsconfig.build.json`, exit 0) before its run was read, run against its named cases only by a `-t` filter, and the source restored byte-exact (SHA256 checked) and rebuilt. None is committed. Every kill is the case's own `AssertionError`.

| mutant | diff | killed by |
|---|---|---|
| M1, the tolerance symmetric | `return read - recorded > START_TOLERANCE_MS;` → `return Math.abs(read - recorded) > START_TOLERANCE_MS;` | AC1 i (expected `running` with `P`); AC5 c (expected `running` with the later record) |
| M2, no tolerance | `… > START_TOLERANCE_MS;` → `… > 0;` | AC1 f (expected `running` with `P`) |
| M3, no self-check | `if (!isHeld \|\| recorded === undefined \|\| !selfCheck())` → `if (!isHeld \|\| recorded === undefined)` | AC1 n, both rows (expected `running` with no start) |
| M4, `EPERM` answered as before | `const isHeld = code === undefined \|\| code === "EPERM";` → `const isHeld = code === undefined;` | AC1 j's first (expected the later start); AC5 e (expected `running` with the test's start) |
| M5, `EPERM` answered `gone` | `if (code === "ESRCH")` → `if (code === "ESRCH" \|\| code === "EPERM")` | AC1 j's second (got `gone`); AC5 e (got `gone`) |
| M6, a failed self-check kept | a second flag set on the first own read, so a failed check is never retried | AC2 "keeps no failed self-check" (expected the later start on the second probe) |
| M7, no own-process path | the step 2 block removed | AC1 a (its calls: the signal was called with this process's pid where none was expected) |
| M8, the `ps` call unbounded | `timeout: 2_000,` and `killSignal: "SIGKILL",` removed | AC4 "runs one /bin/ps on darwin" (the call's options) |
| M9, this process's start by today's formula alone | `ownStart` returns `new Date(Math.round(clock.now() - clock.uptime() * 1000))` | AC2 "takes this process's start from a finite time origin", `darwin` and `linux` (expected `P_self`, got `P_self` + 7.5 s) |

## Host safety

- No real `/usr/bin/sandbox-exec` in any new or changed case. No network: the cases open no socket, loopback included. Nothing written: the cases and the fixture write no file and need no temporary root.
- Real `/bin/ps` runs only through the `darwin` start reader, with exactly the contract's options, in AC2's real leg and AC5's cases (and in the gate's landed cases that probe a live holder).
- AC5's children are spawned by `process.execPath` with an empty environment, every stream a pipe the case owns, waited for only by their JSON line and their `exit` event within the case's timeout, and killed with SIGKILL in teardown; the fixture exits when its stdin closes. No wall-clock sleep. Fake credentials only; no keychain, `.env` or keystore read.
- `HOME` for every test and mutant run was a scratch root outside the worktree. The host-path grep over every new and changed file (START's four host roots: the home, private, var and Homebrew prefixes): no match.

## Deferrals

None opened, none flipped. D-T25-1 takes a note at the close (ledger lines § 6) and stays OPEN; its LV-02 legs stay T103's and T121's. The LEDGER's two OPEN FINDINGS lines on the `effects` kit's S3 (T100e's, owner FIX.12, and the 2026-11-25 watched line) take CLOSED lines.

## Versions

- `ledger` 0.18.0 → 0.18.1. `pnpm api`: `api/sqlite.api.json` moves only `localHost`'s doc digest, `api/package.api.json` only its version line. `pnpm semver`: `patch doc-changed packages/ledger/api/sqlite.api.json`, `@heniochos/ledger: required patch, recorded minor` (in 0.x a patch bump is minor-sized), pass.
- No peer range moves (ADR-340 decision 11's rule): `sdk`'s `@heniochos/ledger` peer `^0.18.0` admits 0.18.1; `effects`' and `budget`'s `workspace:*` dev edges carry no range. No other package's version or report moves, and the lockfile does not move.

## Verification

**Development runs** (before the gate, under the same cap, `HOME` a scratch root):
- `host-probe.test.ts` directly: 45/45 in 913 ms (verbose): AC5 a 78 ms, b 74, c 74, d 69, e 6; AC2's real start leg 3 ms. After the self-review's renames and doc fix: 45/45 again.
- `ledger`'s suite (turbo): 32 files, 263 passed, 19.73 s; `multiprocess.test.ts` 5/5 2.4 s; `host-probe.test.ts` 364 ms.
- `effects`' suite (turbo): 22 files, 179 passed, 21.68 s; the kit case (S0 to S4) 11.4 s.
- **The `effects` S3 development run** (19:03:13Z to 19:03:26Z, load 24.06, v24.22.2): the `effects` kit alone through `tooling/kits/standalone.mjs`'s `runKit`, 12,942 ms; S0 to S4 passed, S3's 45 cases none failed, `the-crash-matrix-holds-under-sigkill-on-memory-sqlite-and-the-hand-rolled-adoption: passed`.
- `reference-agent`'s denial records directly (`nft34`, `packed`, `headless-child`, `headless-scan`): 13 passed, 1 skipped (nft34's landed `runIf`).
- `api-report.test.mjs` and `licence.test.mjs` directly: 30/30. `pnpm lint:glossary`: clean. ESLint and Prettier clean on the four new and changed source and test files.

**The final gate** (one run, on the tree the change commit holds):

Each command ran through one scratch helper that recorded the time, `uptime`, the free disk, the swap, `pmset -g batt`'s first line and pmset's last three Sleep, Wake and DarkWake lines before and after it, and saved its full output in scratch. Each ran under the cap `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`, on AC power, with at least 43 GiB free. The last Sleep, Wake and DarkWake lines read the same before and after every command (2026-12-14 17:50:18 and 17:50:19 -0500), so no host sleep fell inside any window.

| command | window | result | load (1 min); swap |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 19:10:44Z to 19:11:51Z | 50/50, 0 cached, 1 m 4.2 s | 41.09 to 39.75; 7,965 to 7,957 of 9,216 MB |
| `TURBO_FORCE=true pnpm test:matrix` | 19:12:04Z to 19:32:06Z | exit 0: v24.22.2 pass (51/51, 10 m 4.4 s), v26.13.0 pass (51/51, 9 m 54.1 s); no failure, no signal death | 35.00 to 18.03; 7,957 to 7,893 of 9,216 MB |
| `pnpm lv11` (`CONF_TERMS` by path, floor 50) | 19:33:11Z to 19:45:32Z (record 19:33:13Z to 19:45:32Z; 12 m 19.6 s) | exit 1: 59/66 pass, 6 not run, red only on scope-104 `corpus-not-supplied` (expected: a build context never has the corpus). scope-107 pass (four credential names, each `provided: no`); plat-100 pass on both lines. krn-221 not run (`kit-not-run`): every part's run stages passed, `effects` S0 to S4 passed (its S3 crash matrix with `the-crash-matrix-holds-under-sigkill-on-memory-sqlite-and-the-hand-rolled-adoption`), and six parts (egress, evals, keystore, ledger, model, sandbox) read `blocked` only on their required S6, not run, as at FIX.8's gate. No `takeover-refused-held`. The other five not run: dx-150 (`example-not-run`), plat-207, plat-211, plat-212 and plat-220 (`evidence-not-collected`) | 14.92 to 6.23; 7,877 to 7,669 of 9,216 MB |
| `pnpm format:check` | 19:46:15Z to 19:46:28Z | clean | 5.30 to 5.66; 7,669 of 9,216 MB |
| `TURBO_FORCE=true pnpm lint` | 19:46:30Z to 19:47:22Z | 51/51, 0 cached, 50.3 s | 5.53 to 9.42; 7,669 of 9,216 MB |
| `pnpm api`, `pnpm semver`, `pnpm registry:check`, `pnpm schemas:check` | 19:47:29Z to 19:47:47Z | `api: wrote 85 file(s)` with the tree's status unchanged after (no drift; the two `ledger` reports this change regenerates); `semver: pass (1 change(s) against HEAD)` (`patch doc-changed packages/ledger/api/sqlite.api.json`; `@heniochos/ledger: required patch, recorded minor`); `registry: no drift`; `schemas: no drift` | 9.40 to 8.21; 7,669 of 9,216 MB |

LV-11's evidence: a 5 s copier kept each package's `.turbo` test log in scratch from before LV-11 started until after it ended, and was stopped by its stop file. Its snapshots equal the matrix's v26 logs (the same file times: `effects` 22.31 s, `ledger` 25.39 s), since plat-100's run replayed turbo's cache of the forced matrix; no failure needed them. LV-11's krn-221 ran the kits itself, so the `effects` S3 crash matrix passed there as well as on both of the matrix's lines (in `effects`' `kit.test.ts` and in the tooling suite's krn-221 case).

The watched times in the matrix (v24.22.2, then v26.13.0):
- **`ledger`'s suite:** 263 passed (32 files), 31.91 and 25.39 s. `host-probe.test.ts` 45/45, 511 and 440 ms; no case reached the reporter's slow threshold on either line (the slowest in the verbose direct run was AC5 a, 78 ms). `multiprocess.test.ts` 5/5, 3,923 and 3,124 ms. `append.test.ts` 26/26, 9,074 and 7,079 ms; its case at :94 8,886 and 6,892 ms, against 120 s. `kit.test.ts` 15,042 and 13,672 ms.
- **`effects`' suite:** 179 passed (22 files), 17.07 and 22.31 s. `kit.test.ts` (S0 to S4 with the S3 crash matrix, `the-crash-matrix-holds-under-sigkill-on-memory-sqlite-and-the-hand-rolled-adoption` among its scenarios) passed, 10,249 and 12,618 ms. The kill files: `recovery-kill` 4,577 and 4,941 ms (its table case 4,573 and 4,939 ms); `settlement-kill` 2,344 and 3,028; `resume-kill` 2,070 and 2,760; `waits-kill` 583 and 683; `attempts` 933 and 962.
- **`sdk`'s suite:** 567 passed and 1 skipped (149 files), 324.78 and 332.58 s. `composed-secret-use.test.ts` 7/7, 7,992 and 6,814 ms; its first case 1,222 and 1,007 ms, against its 2 s decider-answer bound.
- **`reference-agent`'s suite:** 319 passed and 4 skipped (45 files), 102.28 and 103.69 s. `nft34.test.ts` 3 (1 skipped, the landed `runIf`) 12,469 and 15,084 ms; `packed.test.ts` 3/3 8,294 and 10,163; `headless-child.test.ts` 3/3 4,851 and 3,645; `headless-scan.test.ts` 5/5 4,743 and 5,041. Every "the only process started is the sidecar's fork" assertion passed.
- **`sdk-composed-containment.test.mjs`:** 27/27, 48.5 and 51.9 s. The :932 case ("starts nothing for an oracle whose root lies outside the subject's workspace") 1,281 and 1,154 ms; the fence across two takeovers 3,244 and 3,153 ms; T97b's death case 1,106 and 1,543 ms, passed on both lines.
- **T97c.1's census** (`secret-census-run.test.mjs`): 2/2, 5,459 and 5,688 ms.
- **The composition census:** 10/10, 41.5 and 68.2 s, against ADR-327's 180 s child bound; its real-tree cases 9,858, 9,968 and 9,339 ms on v24, 15,846, 13,801 and 15,240 ms on v26.
- **The context kit's S3 shards:** shard 1 8,422 and 8,360 ms, shard 2 6,104 and 5,406, shard 3 4,220 and 4,762; the unsharded remainder 438 and 379 ms.
- **krn-221** (`standalone.test.mjs`'s `krn-221.conformance-kits` case): passed, 121,755 and 98,075 ms, against ADR-267's 600 s trigger; `standalone.test.mjs` 17/17, 139.2 and 114.7 s.
- **The tooling suite:** 747/747 (95 files), 361.35 and 386.66 s. The package-reading checks: adoption-graph 25.1 and 35.2 s; api-report 32.7 and 41.2 s; licence 7.4 and 7.5 s; package-rules 3.5 and 3.6 s; reference-agent-graph 2.0 and 2.9 s; glossary 742 and 644 ms; engine-surfaces 172 and 128 ms; front-door 96 and 92 ms; contracts-peers 41 and 45 ms.
- No ADR-267 or ADR-271 trigger fired, and no `tsc` exit hang was seen.

**CI:** none declared for this ticket (`ci: none-declared (locally-green)`, the close's boundary read). **Trace:** not recorded; `build-trace.py` reads session transcripts, and by the chain's precedent it is not run.

## Size

Budget 600 changed lines, excluding generated files and fixtures (ADRs, records and the API reports not counted), read at up to 1.75 times, about 1,050. Measured with `git diff --numstat` (added plus removed) and `wc -l` for the new files:

| file | measured |
|---|---|
| `packages/ledger/src/host-probe.ts` (new) | 216 |
| `packages/ledger/src/sqlite.ts` | 42 (27 added, 15 removed) |
| `packages/ledger/README.md` | 7 (5, 2) |
| `packages/ledger/package.json` | 2 (1, 1) |
| `packages/ledger/test/host-probe.test.ts` (new) | 454 |
| **counted** | **721** |
| `packages/ledger/test/fixtures/host.child.mjs` (new; a fixture, not counted) | 8 |
| `packages/ledger/api/*.api.json` (generated, not counted) | 4 |

The checkpoint (after the source and AC1's decision table) measured 443 against its stop past about 690, so the run went on; 721 is within the read figure. The plan's raw figure was about 271; the test file came out larger than its share of the estimate (AC1's table of 20 rows each asserting the reads called, and AC5's child harness).

## Lint and format exceptions

None: no ESLint directive, `prettier-ignore` or `@ts-expect-error` is added.

## Known limits

ADR-405 decision 9: pid reuse on every platform but macOS answered as before (left to REC.2); on macOS, reuse within 5 s of a holder's recorded start; unreaped zombies and an unreadable start answered as before; decision 3's residual (a backward clock step of more than 5 s inside a macOS process's start-up); a holder in another pid namespace or machine under the same host name; decision 7's unbounded reads per `open()` or drain poll (REC.2).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
