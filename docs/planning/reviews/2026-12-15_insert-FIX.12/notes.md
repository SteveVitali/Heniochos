# FIX.12 — drafter's notes

Drafted at `944c5674` (T100e's insert) under the coordinator's drafter START (`_coordinator/2026-12-15-FIX.12-drafter-start.txt`, SHA256 `a371760259237358904b1c40cb2496509535ab73abaecbaf4aae70cc51540b40`). Every coordinator file the START names was re-hashed before use, and each matched. Revised as rev-2 under drafter ruling 1 (`_coordinator/2026-12-15-FIX.12-drafter-ruling-1.txt`, SHA256 `f9e36e1683a681beadcd48ce022cd27e65c41f346d5ed5f7cd63790fcdc00f63`) on review 1 (`BUILD/returns/FIX.12-review-1-return.md`, SHA256 `704b5937225dd5912b06091e00445d0f60c15cf61af34874029c074fc681dae8`), both re-hashed and matching: review 1's 59 replacements applied in order to copies of the first draft, then the Linux reader dropped (ruling 1, point 3). The repository was read only at `944c5674`, and for rev-2 also at `837a7dd8` (FIX.8's insert, on T100e's close), through `git show`, `ls-tree`, `grep` with path lists, and one `archive` per draft for the validator copy. Harness: claude-code/claude-opus-5-5/xhigh.

## § 1 The evidence

- **The failure.** T100e's returns 4 and 5 record it:
  - In gate run 2 (10:50:46–11:20:40Z), v26's `krn-221.conformance-kits` failed at 488,973 ms.
  - In gate run 3 (12:07:57–14:20:52Z), 59 of 66 checks passed, and krn-221 found `kit.s3-failed` for `packages/effects/test/kit.ts`. The scenario `the-crash-matrix-holds-under-sigkill-on-memory-sqlite-and-the-hand-rolled-adoption` threw `scenario-threw.error.takeover-refused-held`.
  - `effects`' own suite passed 179 of 179 in the same work. The host was at load 29 to 67, with swap 10,166 to 10,501 of 11,264 MB (worker ruling 7, point 3).
- **The code path** (at 944c5674).
  - The matrix runs a seed child, three cut children, then `recoverAll` in the test process (`packages/effects/test/crash/cases.ts:67–90`).
  - Each child is killed with SIGKILL at its boundary, and the parent reaps it (`harness.ts:112`, `crashChild`).
  - `recoverAll` makes one `localHost()` (`harness.ts:252`) and takes over each seed. `rig.ts:183–231`'s `takeOver` throws `takeover_refused_<code>` on any refusal.
  - `acquire` checks the reasons in order: operator, released, expired, then `holderDead` (`ledger.ts:1577–1581`).
  - A `held` refusal therefore means the lease had not expired (30 s from the last renewal) and `holderDead` was false.
  - `holderDead` (`lease.ts:79–91`) is false for a `running` probe with no start, and the landed probe (`sqlite.ts:164–172`) answers that for any pid that answers `kill(pid, 0)` or fails `EPERM`.
- **Why the pid was alive.** The child was reaped, so its pid could answer only if another process now held it. That is a reused pid, or, at `EPERM`, another user's process at that pid.
- **The probe** (`_coordinator/2026-12-15-pid-reuse-probe.txt`). 100 children of `/usr/bin/true` took pids 28924 to 30395 and were reaped.
  - In 419 sweeps over 420 s, 16 of those pids read alive again, with 27 hits in all. The first reuses came at 85.4 s (two pids), then 105.5 s (three), 106.5, 147.7, 165.8, 267.2 and 310.4 s.
  - Earlier the same afternoon, a spawn 20 s after pid 18730 took 16686, a wrap of the 99,999-pid space. The host had 732 live processes, highest pid 99930.
  - The children's pids rose with gaps (1,471 pids for 100 children spawned one after another), so allocation is sequential and other processes take pids in between.
  - A pid comes back only after the allocator has gone round the whole space.
- **ADR-118 foresaw it.** It records:
  - the probe's limit (:20, "It cannot read another process's start time, so it never finds a reused pid dead; that run waits for its expiry");
  - the consequence (:29);
  - the rejected `ps` reader (:38);
  - the revisit trigger (:42, "when a probe that reads process start times portably is admitted").
- **The spec has no contradiction.**
  - R3 §5.3 item 3 (`docs/design/R3_effect_transaction_model.md:705`) defines the dead holder as "the pid is gone, or it belongs to a process with a different start time".
  - REQ-RUN-331 (:1606) allows the takeover, and REQ-RUN-330 (:1605) puts "process start time" on the lease.

## § 2 The design and its bounds

### 2.1 Where it lives, and the import rules

- **The module.** A new `packages/ledger/src/host-probe.ts`, imported by `sqlite.ts` and re-exported by neither `sqlite.ts` nor `index.ts`. `scan.ts` is the precedent: a `node:fs` module that only `sqlite.ts` reaches (`sqlite.ts:57–66` re-exports its public names; `scan.ts:10`).
- **The tests** import `../src/host-probe.js` directly, as `packages/authority/test/decide.test.ts:13` imports `../src/admit.js`.
- **REQ-PLAT-101's scan** (`tooling/scan/rules.mjs:45–67`): a specifier starting `node:` passes when `isBuiltin` holds. `node:child_process` passes.
- **The graph's isolation rule** (`tooling/graph/isolation.mjs:33–38`, :315–330) skips built-ins. It names only `async_hooks` and `diagnostics_channel` (ambient context, REQ-DX-121), and `sqlite` in a harness part.
- **The shell rule** (`tooling/scan/shell.mjs:26`) refuses `child_process`, but only in its listed shell components (`projection.ts`, `search.ts`, `fold.ts`, `plan.ts`, `replay.ts`). `host-probe.ts` is not one.
- **krn-221's S2 module-load probe** (`tooling/kits/standalone.mjs:205–229`) refuses only workspace packages, never a built-in.
- **Other product modules already import `node:child_process`:** `packages/egress/src/client.ts`, `packages/sandbox/src/macos/spawn.ts`, `packages/sdk/src/defaults/sidecar.ts` and `packages/testkit/src/children.ts`.
- **The main entry** loads no built-in, as before (`index.ts`'s module doc; `opaqueHost` stays its default). The README's built-ins sentence (:10–11) gains `node:child_process`.

### 2.2 The sources

- **macOS: `/bin/ps -o lstart= -p <pid>`.**
  - `lstart` is the kernel's process start, wall-clock, taken at the fork and unchanged by exec.
  - With `TZ=UTC` and `LC_ALL=C` its text is `Www Mmm dd hh:mm:ss yyyy`, the day space-padded, in UTC. It is parsed with `Date.UTC`.
  - The resolution is one second, truncated, so a reading is never later than the true start.
  - `ps` reads another user's process without privilege, which is what answers `EPERM`.
  - A pid with no process makes `ps` exit 1. `execFileSync` throws on that, and the reading is "no start".
- **Every other platform, Linux included:** no reader, so the probe gives today's answer. The first draft's Linux reader is dropped by drafter ruling 1 (point 3), since no Linux run in round 1a can test a reader. Pid reuse there is left to REC.2 (ADR-405 decision 9; ledger lines § 7).
- **This process's own start:** Node's `performance.timeOrigin` on every platform, the wall clock at Node's start, fixed for the process's life, read with no child process (review 1, finding 1). Today's formula (`sqlite.ts:154`) stands in only when it is not finite.

### 2.3 The comparison and its tolerance

- **The live side.** The holder's `processStart` is its time origin at its first `localHost()`, kept (§ 2.6).
  - The time origin is the wall clock at Node's start, after the fork and the exec, and no later step or host sleep moves it.
  - So the recorded start is never earlier than the floored `lstart`, except across a backward wall-clock step between the fork and Node's start.
  - With a floored reading, a live holder's observed start minus its recorded start is at most 0 ms, except across such a step.
  - The fallback, `round(Date.now() − process.uptime() × 1000)`, is taken only when the time origin is not finite. `uptime` stops while the host sleeps, so a sleep moves that record later, never earlier; a backward step before the first `localHost()` moves it earlier.
- **The reuse side.** A reused pid's process was forked at least one full wrap after the holder's pid was taken.
  - The holder records its start a few seconds after its pid was taken, more under load.
  - So the gap is at least the wrap time less that start-up.
  - On this host the fastest wrap seen was about 20 s, and the probe's first reuse 85.4 s.
- **Why 5 s.**
  - It must exceed any clock step a live holder could see, and stay below the fastest wrap less start-up.
  - NTP slews offsets under 128 ms and steps beyond, which is rare after boot or wake.
  - About 20 s less a few seconds leaves about 15 s; 5 s keeps about 10 s of margin there, and refuses a step of up to 5 s.
- **Why the late side only.** An earlier observed start cannot be a reuse: the reusing process started after the holder died, which is after the holder started. A recorded start later than the observed one is the sleep case, or the drift between Node's start and the fork. A symmetric window would call a holder dead after a host sleep (AC1 i, M1).
- **Alternatives:**
  - 1 s: no room for a step;
  - 10 s: margin of about 5 s against the fastest wrap seen, if start-up under load runs long;
  - 30 s, the lease: no margin;
  - configurable: a new seam, out of scope.

### 2.4 The fail-safe answers

| input | the probe's answer | `holderDead` |
|---|---|---|
| a pid that is not a positive safe integer | `running`, no start, no signal | false (as today: pid 0 signals the group and reads `running`) |
| this process (same pid and string) | `running` with the holder's string, nothing called | false |
| signal `ESRCH` | `gone` | true (as today) |
| signal fails with another code | `running`, no start | false (as today) |
| signal succeeds or `EPERM`, the holder's string does not parse | `running`, no start | false |
| the self-check reads nothing or reads late | `running`, no start | false (today's answer) |
| the holder's pid's start unreadable (timeout, exit 1, a spawn error, parse) | `running`, no start | false (today's answer) |
| observed ≤ recorded + 5,000 ms | `running` with the holder's string | false |
| observed > recorded + 5,000 ms | `running` with the observed ISO instant | true |
| any platform but macOS (no reader) | today's answer: `gone` on `ESRCH`, otherwise `running` with no start | true on `ESRCH`, otherwise false (as today) |

- **`EPERM`** means a process holds the pid that this process may not signal. That is evidence of a process, not of the holder, so its start is read like any other. Today's code answers it `running`, so a dead holder whose pid another user's process took stayed held.
- **A live holder never reads dead** under a clock step after its start or a host sleep, once each process records its own start from a source no later step moves against the reading (review 1, finding 1; the contract's design point 2): Node's time origin, fixed at the process's start, against `lstart`, fixed at its fork. With today's formula as the record, a backward wall-clock step past 5 s between a holder's start and its first `localHost()` could read it dead; R3 §5.3 and REQ-RUN-331 do not allow that takeover, and the fence only limits the harm. What remains is ADR-405 decision 3's residual.

### 2.5 The self-check

- **What it catches.** It reads this process's own start once, and it must be no later than the recorded start plus 5 s. A systematic late reading would fail it: a `ps` whose output or format changed. The probe then gives today's answer.
- **It is not kept on failure.** The crash rig builds one host for every seed (`harness.ts:252`), so one `ps` that timed out under load would otherwise disable the reading for the rest of the run.
- **It is kept on success,** so a long listing pays for it once.
- **What it cannot catch:** a bias that differs from process to process. `ps` formats every process alike, so its source has none.

### 2.6 The own-process path and the kept start

- **The own-process path.** A holder with this process's pid and the same `processStart` string is answered `running` with that string, with no signal and no read. It is the common case in `acquire`'s second call in one process (`cases.ts:104–105`; `multiprocess.test.ts`' T78a case).
- **The kept start.** The start is computed at the first `localHost()` call and kept in module state, so a fresh `localHost()` per call (`cases.ts:102–103`) gives the same string, and the own-process path holds. The time origin is fixed for the process, so the kept start matters most for the fallback, whose value moves at each call; without it that answer would be the same through the self-check and one `ps`.
- **Nothing runs at import:** the computation is lazy (`index.ts`, "Nothing runs at import").
- **ADR-118's Consequences :30** ("computed once per `localHost()`") becomes once per process; ADR-405 decision 4 records it.
- **No case fakes the clock** around `localHost()`. `useFakeTimers` and `setSystemTime` appear only in `context/test/assembly.test.ts`, `documents-yaml/test/deadline-start.test.ts` and `egress/test/broker.test.ts`, none of which calls it.

### 2.7 The child process's bounds

- **The call:** `execFileSync("/bin/ps", ["-o", "lstart=", "-p", String(pid)], { encoding: "utf8", env: { LC_ALL: "C", TZ: "UTC" }, timeout: 2_000, killSignal: "SIGKILL", maxBuffer: 4_096, stdio: ["ignore", "pipe", "ignore"], shell: false })`.
- **Each bound:**
  - an absolute path, with no `PATH` lookup;
  - a fixed environment, so nothing of this process's environment is read or passed on;
  - no shell;
  - stdin closed and stderr dropped;
  - output capped at 4 KiB, against one line of about 25 bytes;
  - killed with `SIGKILL` at 2 s.
- **Why synchronous.** `LeaseHost.probe` is synchronous (`lease.ts:67`), and an asynchronous reader would change the seam.
- **The cost.** It blocks the event loop for one `ps` per probe of another live process on macOS: on `acquire`, on each live lease the drain polls, and on each unreleased lease `open()` lists whose pid answers the signal, a crashed run's whose pid another process has since taken included, with no bound on their number (ADR-405 decision 7; review 1, finding 2). Nothing runs on any other platform. Drafter ruling 1 (point 4) declined a read budget per probe, since round 1 runs one engine per home, and left the bound to REC.2 (ledger lines § 7).
- **The timeout.** 2 s is about 100 times a normal `ps` run. Under the load seen here, a shorter bound could turn a reuse back into `held`, and a longer one would block longer.
- **Not measured here:** the drafter ran nothing. AC5's real cases time the reading on the build host, and the worker records it.

### 2.8 Alternatives not taken

- **A shorter lease, a retry or wait in the rig, or a looser rig expectation:** each changes a landed contract (ADR-118, ADR-248) and leaves the defect.
- **An asynchronous probe:** changes `LeaseHost`, out of scope.
- **Reading a zombie's state** (`ps -o stat=`) to call an unreaped child gone: out of scope. Today's answer stands, and the rigs reap before they take over.
- **A short cache of starts by pid:** shown safe (a pid cannot wrap within a second), but not needed at C0's run counts. Left out to keep the probe stateless but for the self-check.
- **`ps -o etime=` (elapsed):** relative, and needs the clock at read; `lstart` is absolute.
- **A native addon** (`proc_pidinfo`, `sysctl`): refused by the START.
- **A Linux reader:** drafted, then dropped by drafter ruling 1 (point 3), since no Linux run in round 1a can test it. Left to REC.2.
- **A `ps` read of this process at `localHost()`:** refused, since the packed box records every child process (§ 3); the time origin needs none (review 1, finding 1).
- **A read budget per probe** (review 1, the operator's point a): declined by drafter ruling 1 (point 4); round 1 runs one engine per home.

### 2.9 What it leaves (ADR-405 decision 9)

- pid reuse on every platform but macOS, Linux included, answered as before, because no Linux run in round 1a can test a reader; left to REC.2 (drafter ruling 1, point 3);
- on macOS, a pid reused within 5 s of the holder's recorded start (a wrap of the pid space in under about 10 s);
- a wall-clock step of more than 5 s backward inside a macOS process's start-up (its fork to Node's time origin), or, for a record by today's formula (only when the time origin is not finite), before its first `localHost()`, which could call it dead (review 1, finding 1);
- a holder in another pid namespace, or on another machine, under the same host name (review 1, finding 3);
- unreaped zombies, read `running` as today;
- a `ps` read that fails, answered as today;
- decision 7's unbounded reads per `open()` or drain poll, one per crashed run left in a home and more when several local processes share it, for REC.2 (review 1, finding 2; drafter ruling 1, point 4).

## § 3 The landed readers

`localHost()` is called by these. Each passes unchanged:
- **`ledger`'s `test/multiprocess.test.ts`:**
  - **T25 AC8 (:255–315).** A live child's holder is answered with its own start (its recorded start is after its fork, so the floored reading is earlier), so `held`. After SIGKILL the pid is `ESRCH`, so `holder_dead`. A released child's lease is `released` before the probe runs.
  - **T78a AC3 (:317–358).** `holder_dead` after the SIGKILL, then the second `acquire`'s holder is this process, which takes the own-process path, so `held`.
  - **The no-daemon case (:360–365):** the subpath's keys are unchanged.
  - The writer child (`test/fixtures/writer.child.mjs:57`, :81, :107) only holds leases.
- **`effects`' crash matrix** (`test/crash/**`, run by the package suite and by the kit's S3):
  - **The seed, cut and `recoverAll` takeovers:** `gone`, or a reused pid's later start, so `holder_dead` (§ 1, and the contract's "Why the effects S3 scenario passes").
  - **`leaseAndFence`:** the first `acquire` is `holder_dead`; the second (`held`) takes the own-process path; the forced takeover is `operator`; the stale append is `superseded`; after the release, `released`.
  - **The storm:** concurrent siblings in child processes take over. The winner is live, and each refused sibling probes it, reads its start within 5 s of its record, and is refused `held`. So "one storm resume recovered" and "every other storm resume was refused by the live lease or found nothing" hold.
- **`effects`' kill cases:** `recovery-kill.test.ts` (:111, :120 `holder_dead`), `resume-kill.test.ts`, `settlement-kill.test.ts`, `waits-kill.test.ts` and `attempts.test.ts`, with their `test/fixtures/{attempt,recovery,resume,settlement,waits}.child.mjs`. Each takeover of a reaped child is `gone` or a later start.
- **`sdk`'s store port** (`src/defaults/roles.ts:404`, ADR-299): its resume cases take over by expiry or release (`test/recovery-support.ts:65`, :109, :215), checked before `holderDead`. A same-process holder takes the own-process path.
- **`reference-agent`'s denial records** (review 1): `test/fixtures/denial.mjs:68–83` and `headless-denial.mjs` patch `child_process`, record each call and refuse any but a manifest helper; `test/nft34.test.ts:192`, `packed.test.ts:139` and :153, `headless-child.test.ts:94` and `headless-scan.test.ts:208` hold that the only process started is the sidecar's fork. So `localHost()` starts no child process (the own start is Node's time origin, not a `ps` read), and the probe's `ps` runs only for another live process's holder.
- **The fakes,** which never call `localHost()`:
  - `ledger`'s `src/conformance.ts:206–212` (with its reused-pid case :1314–1320 and :1429–1431), `test/kit.ts:639`, `test/fixtures/governance.fixture.ts:291`, `test/fixtures/waits.fixture.ts:108` and `test/sweep.test.ts:100`;
  - `effects`' `test/fixtures/ledger.fixture.ts:61–64`, `adoption-cases.ts:28–30`, `gate.fixture.ts:220`, `resume.fixture.ts:300` and `test/kit.ts:107` (`opaqueHost`);
  - `kernel`'s `test/support.ts:225–235` and :389–429.
- **`tooling`** calls `localHost()` nowhere. krn-221 runs the member kits (`tooling/kits/standalone.mjs`), and `tooling/test/standalone.test.mjs` holds that check.
- **`holderDead`** is called only in `ledger.ts`: :1269 (the drain), :1580 (`acquire`) and :1750 (`open()`). `open()`'s callers (`erase.ts:529`, `governance.ts:636` and :1102, `sweep.ts:88`, `sdk`'s `composed-run.ts:2522` and `eval-scorer.ts:345`) see the same standing for every landed case.

## § 4 The versions

- **The sizing** (`tooling/api/semver.mjs:5–18`):
  - a changed doc is a patch;
  - in 0.x a patch bump is minor-sized and a minor bump major-sized;
  - `localHost`'s doc digest (`api/sqlite.api.json:179`, `d84e07e9ad14c616`) moves, so a bump is needed, and 0.18.1 is enough.
- **No export or signature moves.** The new module's names are not reachable from an entry, so no report lists them. `api/package.api.json`'s version line moves.
- **Peers:**
  - `sdk`'s `@heniochos/ledger` peer `^0.18.0` (`packages/sdk/package.json:46`) admits 0.18.1, so by ADR-340 decision 11's rule it does not move, and `sdk` does not bump.
  - `effects` (:40) and `budget` (:36) hold `workspace:*` dev edges.
  - The lockfile holds no version for a workspace edge, so it does not move.
- **FIX.10:**
  - its contract (`BUILD/inserts/FIX.9-rev-3/101h_FIX.10__plan-artifact-and-store-roots.md`, SHA256 `60dec9b4df9116ecb24c71e5adef6f4b36d39512e38a1167cc9175be051a5a4e`) moves `ledger` 0.18.0 → 0.19.0 with `sdk`'s peer to `^0.19.0`;
  - from 0.18.1 that is still a minor, so its sizing and its peer move stand;
  - its `ledger` files (`ledger.ts`, `invariants.ts`, `header.ts`, `conformance.ts`, the README's `createRun` paragraph and invariant table) are not FIX.12's;
  - the shared lines are `package.json`'s version, `api/package.api.json`, and the README's line numbers below :206 (ledger lines § 7).

## § 5 The records

- **OPEN FINDINGS at the insert:** none. T100e's close adds the line FIX.12 owns (worker ruling 7, point 3).
- **OPEN FINDINGS at the close:** two CLOSED lines (ledger lines § 5), in FIX.7's form, each citing `(<change>; ADR-405)`.
  - The first names T100e's line by its content, since its day is T100e's close and not known here.
  - The second closes the 2026-11-25 line. Its owner's condition ("routes a fix once a recurrence names its case") is met: the recurrence named the case, and the fix is routed and landed. That run named no case, so the line says its cause is read as the same, not shown (review point 6).
- **DEFERRALS:** no row opens or flips at the insert or the close.
  - No reading stays open that needs a kind-D row: every unread case, and every platform but macOS, answers as the landed code does, and ADR-405 decision 9 names the residuals. AC5's real cases are skipped off macOS, with the reason in the skip.
  - D-T25-1 takes a note at the close, by drafter ruling 1 (point 6, review point 5; ledger lines § 6).
- **The requirement index (Form A):** REQ-RUN-331 is indexed `| REQ-RUN-331 | T25 | impl |` (manifest :2463). FIX.12 stamps it as a part. Its accepted-warning line is in ledger lines § 8. The ids bound but not stamped are REQ-RUN-330 (T25), REQ-PLAT-101 (T1) and REQ-PLAT-302 (T24).
- **Notes for later contracts:** T103, T106, REC.2 (drafter ruling 1, point 4) and FIX.10 (ledger lines § 7), the coordinator's.
- **The ADR number:** ADR-405, taken out of turn. ADR-401 to ADR-404 are held by FIX.9 to FIX.11a, reviewed and waiting, which land after FIX.12. The contract's AC8 says so.
- **The PHASE LOG line:** 1,763 bytes with its newline and placeholders, 1,793 filled as at the rev-2 validator run (1,794 with "2 rounds"), under 2 KiB.
- **The chain row** shares number 101f with FIX.8 and sits after it. `101f_FIX.12__…` sorts before `101f_FIX.8__…` by name. The validator's sequence and depends checks read the number and the table order, not the name, so this raises nothing (review point 7).

## § 6 The size

Raw counts, priced at 3.4 times with 2.9 beside it, the source and the cases apart, recomputed after drafter ruling 1 (point 5) from the first draft's raw counts with the Linux reader out. They match the contract's table:

| file | raw | at 3.4 | at 2.9 |
|---|---|---|---|
| `src/host-probe.ts` (new): module doc 8, imports 3, the tolerance 3, the reads' type 8, this process's start 5, the holder probe 34, the macOS reader and the dispatch 16, the parser 9 | 86 | 292 | 249 |
| `src/sqlite.ts`: the import 1, the kept start 5, `localHost`'s doc 6, its body 10 | 22 | 75 | 64 |
| `README.md` (the built-ins sentence 2, "The same host" 3) | 5 | 17 | 15 |
| `package.json` | 1 | 3 | 3 |
| **source** | **114** | **388** | **331** |
| `test/host-probe.test.ts` (new): header and imports 14, the fake reads 10, AC1 40, AC2 19, AC3 10, AC4 14, AC5 40 | 147 | 500 | 426 |
| `test/fixtures/host.child.mjs` (new) | 10 | 34 | 29 |
| **cases** | **157** | **534** | **455** |
| **FIX.12** | **271** | **921** | **786** |

- **What the Linux reader's removal took out** (from review 1's 306 raw): the reads' type 1 (the file read), the Linux reader 8 and its parser 9, less 2 for the dispatch's no-reader branch (source −16); AC1 row o 5, AC2's Linux own-start legs 2, AC3's `/proc` rows 10, and AC4's Linux read leg 2 net of its new no-reader leg (cases −19). In all −35.
- **The measured rates, beside the price:**
  - **the source:** FIX.5's 1.6, about 182;
  - **the cases:** FIX.5's 2.5, about 393; together about 575;
  - **overall:** FIX.6's 1.8 (about 488), FIX.7's 2.5 (about 678), T100d's 2.6 (about 705) and T100c's 3.0 (about 813).
  - All are under the read budget of about 1,050 (600 × 1.75). At 3.4 the whole is about 921, also under.
- **The checkpoint:**
  - **what comes first:** the source and the version, with the test file's header, fakes and AC1: about 178 raw, 605 at 3.4 and 516 at 2.9;
  - **the rest:** about 93 raw (AC2 19, AC3 10, AC4 14, AC5 40, the fixture 10);
  - **the stop-past figure:** 690 = 1,050 × 605 / 921, catching a rate above about 3.9 times (690 / 178). The measured count is compared as it stands, never multiplied;
  - **the named cut:** AC5 e (about 8 raw) and AC3's edge rows (the padded day and the three refusals, about 5 raw): about 13 raw and 44 at 3.4. AC5 e stays inside it (drafter ruling 1, points 5 and 6).
- **No split.**

## § 7 The validator run

- **The first draft's run,** at `944c5674` with the row after T100e's `101e`: exit 0, no violations, 142 warnings (140 accepted present; FIX.8's reqindex line absent, since FIX.8 was not in that copy; FIX.12's reqindex line and a `nextTicket` line new).
- **The rev-2 run** (drafter ruling 1, point 8). Once, in the foreground, in tree mode, against a fresh `git archive 837a7dd8495ada81a04d5436154ae88b8951121e` copy (FIX.8's insert, on T100e's close) under the scratch directory, with `TMPDIR` and a `mktemp` shim first on `PATH` there, and `--json` to a scratch path.
- **What was placed:**
  - the contract (placeholders filled: `<base>` `837a7dd8`, `<date>` `2026-12-15T17:17:33Z`, `<day>` 2026-12-15, `<rounds>` "1 round");
  - the chain row directly after FIX.8's row `101f`, before `102` (HUMAN-H2);
  - the `## Plan extensions` line at the section's end;
  - the PHASE LOG line at its end (`<chainTip>` `stevenvitali/heniochos-spec1-t100e`);
  - the CURRENT STATE edit (`nextTicket: FIX.12`, `updatedAt`).

  The copy was then deleted.
- **The result:** exit 0, **no violations, 143 warnings**. Against `BUILD/tools/accepted-warnings.txt` (141 entries):
  - **all 141 accepted lines present;**
  - **two new lines,** both expected:
    - `~ reqindex: ticket 101f_FIX.12__holder-start-time-probe.md stamps REQ-RUN-331 but the manifest index assigns it to 'T25'`, FIX.12's own (ledger lines § 8);
    - `~ ledger: LEDGER nextTicket 'FIX.12' is not the lowest chain row that has not landed ('FIX.8'; …)`, from the copy's state, where FIX.8 has not landed. At the real insert on FIX.8's close it does not arise.
  - **No other line.**

## § 8 Points for the coordinator, as drafter ruling 1 rules them (point 6)

1. **The tolerance** stays 5 s, on the late side (§ 2.3).
2. **The kept start** stands, refining ADR-118's Consequences :30 to once per process (§ 2.6).
3. **The `ps` timeout** stays 2 s (§ 2.7).
4. **AC5 e (pid 1, macOS)** stays, inside the named cut.
5. **No `DEFERRALS.md` row.** D-T25-1 takes the note in the "OPEN — <day> FIX.12 (ADR-405):" form (ledger lines § 6).
6. **The 2026-11-25 line** closes as drafted, read as the same failure.
7. **The file order** stands (`101f_FIX.12` before `101f_FIX.8` by name; no validator finding).
8. **No line for ADR-116, ADR-118 or ADR-119** (BM-ADR-01). ADR-405 records the statements it outdates, and supersedes no decision.
9. **The notes for T103, T106 and FIX.10** stand as drafted, with REC.2's note (ruling 1, point 4) added (ledger lines § 7).
10. **The cap:** AC7 names worker ruling 6 for T100e's cap as the one in force at drafting. The worker's START names the cap in force at FIX.12's dispatch.
