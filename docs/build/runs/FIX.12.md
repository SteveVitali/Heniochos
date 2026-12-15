# Run ledger: FIX.12, the local host reads a lease holder's start time

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-15T18:52:36Z (the clock as this ledger was first written; the branch was made at 18:48:11Z)
- Closed: 2026-12-15T19:51:36Z
- Spec: docs/tickets/101f_FIX.12__holder-start-time-probe.md (SHA256 5d2900e4…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-fix-8 at 15415c4ace4871b76044e0bbd667cd33c6cb439d (FIX.12's insert on FIX.8's close 132450ac)
- Branch: stevenvitali/heniochos-spec1-fix-12; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-15-FIX.12-worker-start.txt` (SHA256 d0fc1597…), worker prompt a65c9a4f…, chain notes a5e1d451…; no subagents, so the self-review and gap analysis follow implement-spec's on-disk fallback: each re-reads the changed files from disk in full and argues from what is there.
- Pins re-hashed at start, all matching: the contract 5d2900e4…; spec 116c9cc4…; package-graph.csv 2213cb9f…; worker ruling 7 for T100e 911b9e60…; the drafter START a3717602…; the pid-reuse probe 9c6e51f4…; T100e's returns 4 6e0cf1b2… and 5 d1f7cdf4…; review 1 704b5937…; drafter ruling 1 f9e36e16…; review 2 79beb283…; ruling 2 for FIX.12 6347d70a…; ruling 2 for T95 76881533…; worker ruling 6 for T100e ee570818…; the ledger lines (rev 3) 2d7d2cde….
- Cap (worker ruling 6 for T100e, point 4): `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run, `--maxWorkers=2` on every direct vitest run, one test command at a time.

## Status

- 2026-12-15T18:48:11Z: branch made from 15415c4a, clean. LEDGER CURRENT STATE reads `nextTicket` FIX.12, `chainTip` stevenvitali/heniochos-spec1-fix-8.
- 2026-12-15T18:52:36Z: load 12.70 / 11.38 / 11.04, 42 GiB free, swap 10,965 of 12,288 MB in use, AC power.
- 2026-12-15T19:50:33Z (git 70afbad8 committer time): the change committed (`70afbad8`), the sweeps clean on its staged set (confidentiality 50 terms, floor 50; secrets clean, names only), and the validator clean in tree and staged modes (tree: no violations, 142 warnings, each a reqindex warning, FIX.12's the one its insert expected; staged: no violations).
- ci: none-declared (locally-green) (`ci-boundary.sh --ledger docs/build/LEDGER.md --ticket FIX.12 --no-wait`; no CI file in the tree; its record `docs/build/logs/ci-FIX.12.json` is gitignored).
- The trace: `build-trace.py record` is not run, as at every earlier ticket in this build. Its measurement reads the harness's session transcripts, which the START keeps this run from reading. There is no `runs/FIX.12.trace.jsonl`.
- The close (2026-12-15T19:51:36Z): the LEDGER gains the two CLOSED lines at the end of OPEN FINDINGS, as ledger lines § 5.1 and § 5.2 give them, with `<day>` 2026-12-15 and `<change>` `70afbad8`; CURRENT STATE moves (`lastCompleted` FIX.12, `nextTicket` T101, `chainTip` this branch, `updatedAt`); the PHASE LOG gains the done line (1,529 bytes). D-T25-1's status cell takes ledger lines § 6's note with `<day>` 2026-12-15 (the date alone; the row held no 2026-12-15 date); no row opens or flips. BUILD_INDEX gains FIX.12's row at seq `101f.0a`, not the START's `101f`: FIX.8's row already holds `101f`, and the validator's history mode refuses a reused seq ("added BUILD_INDEX row reuses seq 101f (first at line 205) (BM-INDEX-01)", exit 1). `101f.0a` follows the build's form for a fix that shares an earlier row's chain seq (FIX.0 to FIX.2 at `95n.0a` to `95n.0c`, FIX.3 at `96c.0a`, FIX.4 at `99a.0a`). Reported to the coordinator.
- The style gate: `pnpm format:check` (clean) and `TURBO_FORCE=true pnpm lint` (51/51) ran in the final gate, before the change commit, on the tree it holds (§ Evidence log); no directive, `prettier-ignore` or `@ts-expect-error` is added.

## Deferrals read

`grep -E '^\| D-' docs/tickets/DEFERRALS.md | grep -E 'FIX\.12([^0-9a-z]|$)'` names no row: no OPEN row is FIX.12's at its base. D-T25-1 (the LV-02 legs of REQ-RUN-330, REQ-RUN-331 and others; T103 at GATE-LIVE-0, T121 at GATE-LIVE-1) is read only; it takes ledger lines § 6's note at the close and stays OPEN. No row opens or flips.

## Requirements

- D1 (ADR-405 decisions 1 and 2): the new internal `packages/ledger/src/host-probe.ts`: `START_TOLERANCE_MS = 5_000`; this process's start from `performance.timeOrigin` (today's formula over injected clocks only when that is not finite), never calling a start reader; the holder probe over injected reads (this process, a signal check, a `darwin`-only start reader) in the contract's six steps, today's probe with no reader; the `darwin` start reader (`/bin/ps -o lstart= -p <pid>` with exactly the contract's options; any throw is no start); the `lstart` parser; no `process.env`, shell, relative path, addon or dependency.
- D2 (decisions 3 and 4): `sqlite.ts`: the kept start (module state, first call, lazy), `localHost()`'s probe over `process.pid`, the kept start, `process.kill(pid, 0)` and the platform's reader; the host name rule and the signature unchanged; the doc above `localHost` and one sentence in the module doc's leases bullet.
- D3: `packages/ledger/README.md`: the built-ins sentence names `node:child_process`; "The same host" gains two sentences.
- D4: `packages/ledger/test/host-probe.test.ts` (AC1 to AC5) and `packages/ledger/test/fixtures/host.child.mjs`.
- D5: the mutants M1 to M9, run and not committed.
- D6: `ledger` 0.18.0 → 0.18.1, no peer move; ADR-405 (out of turn); the LEDGER's two CLOSED lines; D-T25-1's note.
- Stamped as a part: REQ-RUN-331. Bound, not stamped: REQ-RUN-330, REQ-PLAT-101, REQ-PLAT-302.

## Acceptance criteria

AC1 to AC9 and the universal AC, as the contract gives them (fixture-verified for AC1 to AC7, engineered for AC8 and AC9).

## Plan

1. D1 `host-probe.ts`: `START_TOLERANCE_MS`; `ownStart(clock)` (time origin, else today's formula); `holderProbe(reads)` (today's probe with no reader; else steps 1 to 6, the self-check's pass kept per probe instance, a failure not kept); `startReader(platform, exec = execFileSync)` (`darwin` only); `parseLstart(text)`. The holder's `processStart` is checked against `heniochos/lease-holder@1`'s `processStart` pattern, held locally (contracts exports no constant for it).
2. D2 `sqlite.ts`: import the three functions, keep the start in module state at the first `localHost()`, build the probe per call; docs. D6's version line.
3. D4 test header, fakes and AC1; build `ledger`; run the file. **The checkpoint** (measured; past about 690, commit green and return PLAN-CHECK).
4. D4 AC2 to AC5 and the fixture; D3 the README; `pnpm api`; the effects S3 scenario alone by the kit's runner, under the cap.
5. D5 the mutants M1 to M9; the style gate; self-review and gap analysis on disk; ADR-405; the final gate; the records; both commits.

**Size estimate (planning step),** raw, × 3.4 and × 2.9 (the contract's raw figures, which this plan keeps):

| deliverable | raw | × 3.4 | × 2.9 |
|---|---|---|---|
| D1 `host-probe.ts` | 86 | 292 | 249 |
| D2 `sqlite.ts` | 22 | 75 | 64 |
| D3 README | 5 | 17 | 15 |
| D4 `host-probe.test.ts` | 147 | 500 | 426 |
| D4 `host.child.mjs` | 10 | 34 | 29 |
| D5 mutants (not committed) | 0 | 0 | 0 |
| D6 `package.json` (records not counted) | 1 | 3 | 3 |
| **total** | **271** | **921** | **786** |

921 at 3.4 is at or under about 1,050: proceed. The checkpoint (source with the version, the test file's header, fakes and AC1) is about 178 raw, about 605 at 3.4 and 516 at 2.9; it is measured, never multiplied.

## Test matrix

| AC | case | file |
|---|---|---|
| AC1 | rows a to n over fake reads on `darwin`: the probe's exact answer, the reads called (signal, start reads by pid), and `holderDead` over a same-host `LeaseHost` on that probe | `packages/ledger/test/host-probe.test.ts` |
| AC2 | a pass kept (one own read over two probes); a failure not kept (two own reads; no start, then the later start); this process's start over fakes on `darwin` and `linux` (time origin, reader never called; not finite → today's formula); on `darwin` the real first `localHost()` start against the real reader; the kept start (equal `process` values; row a on `darwin`, today's answer elsewhere) | the same |
| AC3 | the `lstart` parser: plain, padded column with newline, padded day; empty, `garbage` and two-digit year refused | the same |
| AC4 | `darwin`: one exec call deep-equal to the contract's; a timeout throw and a status-1 throw give no start. `linux`, `win32`, `freebsd`: no reader, today's answers, nothing executed | the same |
| AC5 | real children on `darwin` (skipped elsewhere with the reason): a live, b far-off record dead, c later record not dead, d killed dead, e pid 1 (`EPERM`) | the same, with `test/fixtures/host.child.mjs` |
| AC6 | M1 to M9, each against its named case by a test-name filter | run, not committed |
| AC7 | every landed case unchanged; the gate | the gate |

## Progress

- 18:56Z: D1 `host-probe.ts` and D2 `sqlite.ts` in place; `ledger` 0.18.1; `tsc -p tsconfig.build.json` exit 0. Re-confirmed at the base, before editing: `sqlite.ts` `localHost` at :147–174 (doc :147–152, start :154, probe :164–172), `lease.ts` `holderDead` :79–91, `ProcessProbe` :59–62, `LeaseHost` :64–67; `ledger.ts` `holderDead` calls at :1269, :1580, :1750; `ledger` 0.18.0; `sdk`'s `@heniochos/ledger` peer `^0.18.0`. No drift.
- 18:58Z: the test file's header, fakes and AC1 (rows a to n, 20 cases) pass directly (`vitest run test/host-probe.test.ts --maxWorkers=2 --testTimeout=120000 --hookTimeout=120000`, 20 passed, 981 ms); eslint and prettier clean on the three files; the package typecheck exit 0.
- **The checkpoint** (`git diff --numstat` and `wc -l` for the new files, formatted code, measured): `host-probe.ts` 216 (new), `sqlite.ts` 27+15 = 42, `package.json` 1+1 = 2, `host-probe.test.ts` 183 (new, header, fakes and AC1): **443**, at or under about 690, so the run goes on. Projection for the rest: AC2 to AC5 about 170, the fixture about 15, the README about 6: about 635 in all.
- 18:59Z: AC2 to AC5 and the fixture; the whole file passes directly, 45 passed in 913 ms (verbose): AC5 a 78 ms, b 74 ms, c 74 ms, d 69 ms, e 6 ms; AC2's real start leg 3 ms (one real `ps` of this process). The real `ps` output parsed on the build host, and the self-check passed there (AC5 a and c would otherwise read no start).
- 19:00Z: the README (D3). `pnpm api` under the cap: only `ledger`'s `api/sqlite.api.json` (`localHost`'s doc digest) and `api/package.api.json` (the version line) moved. `pnpm semver`: `patch doc-changed packages/ledger/api/sqlite.api.json`, `@heniochos/ledger: required patch, recorded minor` (in 0.x a patch bump is minor-sized), pass. `api-report.test.mjs` and `licence.test.mjs` directly: 30 passed. `pnpm lint:glossary`: clean.
- 19:02Z: `ledger`'s suite under the cap (`TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2 node tooling/bin/turbo.mjs run test --filter=@heniochos/ledger`): 32 files, 263 passed, 19.73 s; `multiprocess.test.ts` 5/5 in 2.4 s, `append.test.ts` 26/26 in 5.0 s, `kit.test.ts` 3/3 in 9.2 s, `host-probe.test.ts` 45/45 in 364 ms. Load 14.68, swap 10,677 of 12,288 MB.
- 19:03Z: `effects`' suite under the cap: 22 files, 179 passed, 21.68 s; `recovery-kill` 4.7 s, `resume-kill` 1.95 s, `settlement-kill` 3.5 s, `waits-kill` 0.86 s, `attempts` 1.67 s, the kit case (S0 to S4 with the crash matrix) 11.4 s.
- **The `effects` S3 development run** (19:03:13Z to 19:03:26Z, load 24.06, swap 10,677 of 12,288 MB, under the cap, v24.22.2): the effects kit alone through the kit runner's own `runKit` (`tooling/kits/standalone.mjs`, every stage of `packages/effects/test/kit.ts`): 12,942 ms; S0 to S4 passed (S5, S6 not run); S3 45 cases, none failed; `the-crash-matrix-holds-under-sigkill-on-memory-sqlite-and-the-hand-rolled-adoption: passed`. No `takeover-refused-held`.
- **The denial records** (19:03:37Z to 19:03:57Z, directly, `--maxWorkers=2`): `reference-agent`'s `nft34.test.ts`, `packed.test.ts`, `headless-child.test.ts` and `headless-scan.test.ts`: 13 passed, 1 skipped (nft34's committed-record writer, its landed `runIf`), with every "the only process started is the sidecar's fork" assertion unchanged and passing. The packed box packs the current `ledger` build. No box probes another live process's holder: each runs in a fresh home, so `open()` finds no foreign holder, and its own holders take the own-process path; the probe would have recorded `execFileSync` of `/bin/ps` had one read a start.
- 19:05Z: **the mutants** M1 to M9 (§ Evidence log): each applied by exact replacement from scratch, built (`tsc -p tsconfig.build.json`, exit 0 each), run against its named cases by a `-t` filter, killed on its case's own assertion, and the source restored byte-exact (SHA256 2a07dac4… before and after) and rebuilt (exit 0).
- 19:06Z: the self-review (on disk): every changed file re-read in full. Fixes: the doc above `localHost` said "any pid on another platform" is reported running (an `ESRCH` pid there is gone): now "any live pid"; single-letter bindings in the test (`o`, `h`) renamed. `pnpm api` re-run for the doc: `localHost`'s doc digest 7273631b5f23d6e1; semver pass; the file 45/45 again.
- 19:07Z: ADR-405 written; `adr-index.sh docs/adr` regenerated the index (one row added); `pnpm lint:glossary` clean. The host-path grep over every new and changed file (START's four host roots: the home, private, var and Homebrew prefixes): no match.

## Gap table

Built from a fresh re-read of the contract (19:08Z), diffed against the § Requirements and § Acceptance criteria above (no extraction drift), then against the code read from disk.

| item (spec §) | required layer | achieved layer | status | evidence |
|---|---|---|---|---|
| D1 `START_TOLERANCE_MS` with its doc | engineered | fixture-verified | met | `host-probe.ts` `START_TOLERANCE_MS`; AC1 f/g, M2 |
| D1 this process's start (time origin; formula only when not finite; no reader) | engineered | fixture-verified | met | `ownStart`; AC2's start legs, M9 |
| D1 the reads (time origin, self, signal, `darwin` reader) | engineered | fixture-verified | met | `StartClock`, `HostReads`; AC1 over fakes |
| D1 the probe: no reader as today; steps 1 to 6 with one | engineered | fixture-verified | met | `holderProbe`; AC1 a to n, AC2, AC4's last leg; M3 to M7 |
| D1 the `darwin` reader, exact options; any throw no start; none elsewhere | engineered | fixture-verified | met | `startReader`; AC4, M8; AC5 on real `ps` |
| D1 the parser, exported | engineered | fixture-verified | met | `parseLstart`; AC3 |
| D1 no `process.env`, shell, relative path, addon or dependency | engineered | engineered | met | `host-probe.ts` imports `node:child_process` and types only; `env` is the fixed literal; `shell: false`; `/bin/ps` |
| D2 the kept start, lazy, module state | engineered | fixture-verified | met | `sqlite.ts` `keptStart`, `localHost`; AC2's kept-start leg |
| D2 the probe over the real reads; name rule and signature unchanged; docs | engineered | fixture-verified | met | `sqlite.ts` `localHost`; `pnpm api` (signature unchanged, doc digest only); AC5 |
| D3 README built-ins sentence and "The same host" | engineered | engineered | met | `packages/ledger/README.md`; `licence.test.mjs` passed |
| D4 `host-probe.test.ts` and `host.child.mjs` | fixture-verified | fixture-verified | met | 45 cases |
| D5 M1 to M9 | fixture-verified | fixture-verified | met | § Evidence log |
| D6 `ledger` 0.18.1, no peer move | engineered | engineered | met | `package.json`; `pnpm semver` pass |
| D6 ADR-405 | engineered | engineered | met | `docs/adr/ADR-405-…` |
| D6 two CLOSED lines; D-T25-1's note | engineered | engineered | met | the close commit |
| AC1 | fixture-verified | fixture-verified | met | "AC1: the decision table, over fake reads on darwin" (20 cases) |
| AC2 | fixture-verified | fixture-verified | met | "AC2: the self-check's memory and the kept start" (8 cases) |
| AC3 | fixture-verified | fixture-verified | met | "AC3: the lstart parser" (6 cases) |
| AC4 | fixture-verified | fixture-verified | met | "AC4: …" (6 cases) |
| AC5 | fixture-verified | fixture-verified | met | "AC5: real processes, on macOS only" (5 cases) |
| AC6 | fixture-verified | fixture-verified | met | M1 to M9, each killed on its named case's own assertion |
| AC7 | fixture-verified | fixture-verified | met | the final gate (§ Evidence log) |
| AC8 | engineered | engineered | met | ADR-405, nine decisions, the cited ADRs, the outdated statements, the consumers |
| AC9 | engineered | engineered | met | the close |
| universal AC | engineered | engineered | met | this ledger, the PR body, the close |
| out of scope: `lease.ts`, the lease records, `contracts`, the crash rig and matrix, the kits, the spec, every other package | — | — | not touched | `git status`: only `packages/ledger/{src/host-probe.ts,src/sqlite.ts,README.md,package.json,api/*.api.json,test/host-probe.test.ts,test/fixtures/host.child.mjs}` and the records |
| cross-cutting: no new public export, dependency or graph edge; the main entry loads no built-in | engineered | engineered | met | `pnpm api` (no export moved); `src/` grep: only `sqlite.ts` imports `host-probe.ts`; no `src` file but `sqlite.ts`, `scan.ts` and `host-probe.ts` imports a `node:` built-in |

No gap was found after the first implementation; the self-review's two fixes are in § Progress.

## Evidence log

### The mutants (run 2, on the final source and test, 19:09Z; run 1 at 19:05Z gave the same kills)

Source SHA256 `2a07dac4…` before and after; the rebuild after the last restore exited 0. Each mutant's build exited 0.

| mutant | diff | named case run | result |
|---|---|---|---|
| M1 | `return read - recorded > START_TOLERANCE_MS;` → `return Math.abs(read - recorded) > START_TOLERANCE_MS;` | AC1 i; AC5 c | each 1 failed: `AssertionError: expected { kind: 'running', …(1) } to strictly equal { kind: 'running', …(1) }` |
| M2 | `… > START_TOLERANCE_MS;` → `… > 0;` | AC1 f | 1 failed, the same strict-equal assertion |
| M3 | `if (!isHeld \|\| recorded === undefined \|\| !selfCheck())` → `if (!isHeld \|\| recorded === undefined)` | AC1 n | 2 failed: `expected { kind: 'running', …(1) } to strictly equal { kind: 'running' }` |
| M4 | `const isHeld = code === undefined \|\| code === "EPERM";` → `const isHeld = code === undefined;` | AC1 j's first; AC5 e | each 1 failed: `expected { kind: 'running' } to strictly equal { kind: 'running', …(1) }` |
| M5 | `if (code === "ESRCH")` → `if (code === "ESRCH" \|\| code === "EPERM")` | AC1 j's second; AC5 e | each 1 failed: `expected { kind: 'gone' } to strictly equal { kind: 'running', …(1) }` |
| M6 | `let isSelfRead = false;` added; `if (!isSelfChecked)` → `if (!isSelfChecked && !isSelfRead) { isSelfRead = true; …` | AC2 "keeps no failed self-check" | 1 failed: `expected [ { kind: 'running' }, …(1) ] to strictly equal [ { kind: 'running' }, …(1) ]` |
| M7 | the own-process block removed | AC1 a | 1 failed: `expected [ 100 ] to deeply equal []` (the signal's calls) |
| M8 | `timeout: 2_000,` and `killSignal: "SIGKILL",` removed | AC4 "runs one /bin/ps on darwin" | 1 failed: `expected [ [ '/bin/ps', …(2) ] ] to strictly equal [ [ '/bin/ps', …(2) ] ]` |
| M9 | `ownStart`'s choice replaced by `new Date(Math.round(clock.now() - clock.uptime() * 1000))` | AC2 "takes this process's start from a finite time origin" | 2 failed: `expected '2026-12-15T15:00:07.500Z' to be '2026-12-15T15:00:00.000Z'` |

### The final gate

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

## Evidence report

The PR body (`docs/build/pr/FIX.12.md`) is the full report, drawn from this ledger. In short:
- **What was driven.** The probe over fake reads through every row of AC1's decision table (20 cases), the self-check's memory and this process's start (AC2), the parser (AC3), the reader's exact bounds and the other platforms (AC4), and real child processes and pid 1 through the real `darwin` reader (AC5). A later start reads dead, a match and an earlier start alive, an unread start and a failed self-check alive, `EPERM` read and `ESRCH` gone, this process unread, and every other platform as before.
- **The mutants.** M1 to M9 each fail their named cases on their own assertions, in two runs (the second on the final source and test).
- **The S3 scenario.** `the-crash-matrix-holds-under-sigkill-on-memory-sqlite-and-the-hand-rolled-adoption` passed in the development run (the `effects` kit alone, 12.9 s) and in every gate run: the matrix's `effects` `kit.test.ts` (10.2 s on v24.22.2, 12.6 s on v26.13.0), its krn-221 case (121.8 s and 98.1 s), and LV-11's krn-221 (`effects` S0 to S4 passed). No `takeover-refused-held` anywhere; nothing was rerun to pass.
- **The gate.** One run, green: typecheck 50/50; the matrix 51/51 on both lines; LV-11 59/66, red only on scope-104 `corpus-not-supplied`, scope-107 passed; format clean; lint 51/51; api with no drift; semver, registry and schemas clean. No host sleep in any window.
- **AC tally:** AC1 to AC7 met (fixture-verified); AC8, AC9 and the universal AC met (engineered). None is met-engineered, partial or missed.
- **Not run:** no live leg (none is this ticket's: the LV-02 legs of REQ-RUN-331 stay T103's and T121's, D-T25-1). The trace is not recorded: `build-trace.py` reads session transcripts, and by the chain's precedent it is not run.
