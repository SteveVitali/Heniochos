# FIX.12 — The local host reads a lease holder's start time

- **Sequence:** 101f of 148 (fix 12) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** FIX.8, with the tickets that landed the code it changes or relies on: T25 (the run lease, `holderDead` and `localHost()`, ADR-118; the maintenance fence's drain, ADR-119), T24 (the SQLite store and its subpath, ADR-116), T94b (the production host port's store with `localHost()` as its lease host, ADR-299) and T73 (the effects crash matrix and its rig, ADR-248)
- **Run:** `implement-spec spec=docs/tickets/101f_FIX.12__holder-start-time-probe.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 600 changed lines excl. generated/fixtures (the coordinator's drafter START for this insert; ADRs, records and the API reports not counted; read at up to 1.75 times its figure, about 1,050, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.12 is a fix at chain row 101f, directly after FIX.8 and before FIX.9. It is not one of T100's run-time inserts.

**What it does.** On macOS, `localHost().probe` on `@heniochos/ledger/sqlite` reads the start time of a holder's live pid from the operating system. Each process records its own start at its first `localHost()` call from Node's `performance.timeOrigin`, which no later clock step moves, with no child process. When the process at the pid started more than 5 s after the holder's recorded `processStart`, the probe reports the later start. `holderDead`'s landed rule then finds the holder dead at once: its pid now belongs to another process. Today the probe reports every live or unsignallable pid `running` with no start time, so a reused pid keeps a dead holder's lease until it expires. Every other platform's probe still answers so.

**How it was routed.**
- T100e's gate runs 2 and 3 (LV-11) found krn-221's `kit.s3-failed` for `packages/effects/test/kit.ts`. The scenario `the-crash-matrix-holds-under-sigkill-on-memory-sqlite-and-the-hand-rolled-adoption` threw `scenario-threw.error.takeover-refused-held`.
- The coordinator traced it to `ledger` and measured pid reuse on the build host (the probe below). The operator answered on 2026-12-15 (15:40:14Z): "Land, fix alongside (Recommended)".
- The coordinator's worker ruling 7 for T100e routed the fix here, and its point 3 gives the OPEN FINDINGS line T100e's close adds, owned by FIX.12.
- FIX.12 owns no `DEFERRALS.md` row. Its close appends two CLOSED lines: one for that line, one for the 2026-11-25 watched line on the same kit and stage.

**Before this ticket in the chain.**
- **T100e** (ADR-399) and **FIX.8** (ADR-400, `sdk` only) land first. Neither touches `ledger` or the effects crash rig.
- **FIX.8's close** is `132450ac`. The coordinator fills it in at the re-anchor. This contract was drafted at `944c5674` (T100e's insert), and its anchors are read there.
- **Re-anchored at FIX.8's close** (132450ac, by the coordinator at this insert):
  - **Every code anchor above still holds there.** T100e's close and FIX.8 changed no file under `packages/ledger/`, `packages/effects/` or `packages/kernel/`, and no `tooling/` file but FIX.8's AC4 describe in `tooling/test/sdk-composed-containment.test.mjs`. FIX.8 changed `sdk`, with `reference-agent`'s peer.
  - `reference-agent`'s `test/packed.test.ts` moved with T100e's close: the two "the only process started is the sidecar's fork" assertions cited at :139 and :153 are now at :145 and :159, unchanged in text.
  - `sdk`'s `package.json` moved with FIX.8's version line (0.19.0); its `@heniochos/ledger` peer `^0.18.0` is still at :46 and its `workspace:*` dev edge at :69.
  - **The versions there:** `ledger` 0.18.0, as drafted; `sdk` is 0.19.0 (FIX.8), and its `@heniochos/ledger` peer `^0.18.0` is still at `packages/sdk/package.json:46`.
  - **ADR-405** is free, taken out of turn: ADR-401 to ADR-404 are held for FIX.9 to FIX.11a, which follow this ticket.
  - **Until this ticket's own gate passes,** the `effects` S3 failure (`scenario-threw.error.takeover-refused-held`) stays the known failure T100e's close recorded; this ticket's gate is where it must pass.
  - **The host-resource cap** in force when its START is written binds this ticket's worker while it stands, as its START gives.
- **The versions at the base:**
  - `ledger` 0.18.0;
  - its one peer dependent, `sdk`, holds the peer `^0.18.0` (`packages/sdk/package.json:46`; dev edge :69);
  - `effects` and `budget` hold `workspace:*` dev edges (`packages/effects/package.json:40`, `packages/budget/package.json:36`).

**What happened** (read at 944c5674; notes.md § 1 gives the evidence):
- **The probe cannot see reuse.** `localHost()` (`packages/ledger/src/sqlite.ts:147–174`) records this process's start once per call (:154). Its probe (:164–172) answers `gone` on `ESRCH` and `running` with no start on success or any other code. `holderDead` (`packages/ledger/src/lease.ts:79–91`) calls a `running` holder dead only when the probe gives a start time that differs from the holder's. So a pid another process has taken, or one this process may not signal, keeps the lease held until `DEFAULT_LEASE_MS` (30 s, `lease.ts:16`) runs out.
- **The rig takes over at once.** The crash rig takes over each crashed seed immediately: `recoverAll` makes one `localHost()` (`packages/effects/test/crash/harness.ts:252`), and `takeOver` (`test/crash/rig.ts:183–231`) throws `takeover_refused_<code>`. So a reused pid fails the scenario with `held`.
- **Pids wrap in minutes on this host.** The coordinator's probe spawned 100 children and reaped them. In the next 420 s, 16 of the 100 pids read alive again (`kill(pid, 0)` succeeded or failed `EPERM`), the first at 85.4 s. Earlier the same afternoon, a spawn 20 s after pid 18730 took 16686, a wrap. The host had about 732 live processes, highest pid 99930, at load about 45.
- **ADR-118 foresaw this.** It records the case (Consequences :29, "A pid reused by another process on the local tier delays a takeover until expiry"). It rejected a `ps`-based reader (Alternatives :38) and named its revisit trigger (:42, "when a probe that reads process start times portably is admitted").

**The fix, in one line:**
- **The reading:** a new internal module, `packages/ledger/src/host-probe.ts`, reached only through `@heniochos/ledger/sqlite`, reads another process's start time on macOS only, by one bounded `/bin/ps -o lstart= -p <pid>`. Every other platform reads none, and its probe answers as today.
- **This process's start:** each process records as its `processStart` its own start at its first `localHost()` call, kept for the process: Node's `performance.timeOrigin` on every platform, and today's formula (`sqlite.ts:154`) only when that gives no finite value. No child process starts for it.
- **The comparison:** an observed start more than 5 s after the holder's recorded start is reported as the pid's start; any other observed start is reported as the holder's own string; an unread start is not reported.
- **Nothing else moves:**
  - `holderDead`, `ProcessProbe`, `LeaseHost`, the lease records and schemas, `DEFAULT_LEASE_MS`, `contracts`, the crash rig and matrix and the spec stay as landed;
  - a start that cannot be read gives today's answer.

## Load (read these — do not re-read others)

- **The rulings and evidence** (gitignored work files in the main checkout under `docs/planning/work/`, cited by path and SHA256):
  - **This insert's drafter START,** `_coordinator/2026-12-15-FIX.12-drafter-start.txt`, SHA256 `a371760259237358904b1c40cb2496509535ab73abaecbaf4aae70cc51540b40`: the scope, the cases, the records and the size.
  - **Worker ruling 7 for T100e,** `_coordinator/2026-12-15-T100e-worker-ruling-7.txt`, SHA256 `911b9e600997f3190de365ac7337cbdb4a9fe106c1cbef5af8d31abfbe179d31`: the routing, the operator's answer and the OPEN FINDINGS line (point 3).
  - **The probe,** `_coordinator/2026-12-15-pid-reuse-probe.txt`, SHA256 `9c6e51f47ce5766164c24d36286c04fda5abb6e1d3cbcf67557abff42ad702eb`.
  - **T100e's returns 4 and 5,** `BUILD/returns/T100e-worker-return-4.md`, SHA256 `6e0cf1b219cff767fc14aac215eca5d5f31cfccfe1456ae2ad966b57959b7957`, and `BUILD/returns/T100e-worker-return-5.md`, SHA256 `d1f7cdf43aa25db2d932d53eddd23b90980c738d5eaa1be3b91124e7cb305a51`: the failing gate runs.
  - **Review 1 of this contract,** `BUILD/returns/FIX.12-review-1-return.md`, SHA256 `704b5937225dd5912b06091e00445d0f60c15cf61af34874029c074fc681dae8`: the clock (finding 1), the cost (finding 2) and the records.
  - **Drafter ruling 1 for FIX.12,** `_coordinator/2026-12-15-FIX.12-drafter-ruling-1.txt`, SHA256 `f9e36e1683a681beadcd48ce022cd27e65c41f346d5ed5f7cd63790fcdc00f63`: review 1 applied, the Linux reader dropped (point 3), the cost recorded (point 4) and the review points ruled (point 6).
- **The drafter's notes** (`docs/planning/reviews/2026-12-15_insert-FIX.12/notes.md`):
  - § 1, the evidence;
  - § 2, the design and its bounds;
  - § 3, the landed readers;
  - § 4, the versions;
  - § 5, the records;
  - § 6, the size.
- **The ADRs** (committed; cited, never amended):
  - ADR-118, the run lease and the dead-holder probe (the probe at :20, Consequences :29–30, the rejected `ps` reader :38, the revisit trigger :42);
  - ADR-119, the drain's use of the dead-holder rule (and :31, the subpath's `node:os`);
  - ADR-116, the SQLite subpath (:15, the subpath's built-ins);
  - ADR-299, the production host port's store over `localHost()` (:33);
  - ADR-248, the crash matrix, its rig and its storm;
  - ADR-263, a failed kit names its cases (how the recurrence was named);
  - ADR-340 decision 11, a peer range moved only for a depended-on package's minor;
  - ADR-392, FIX.7's, for the form of a fix insert.
- **The contracts** (committed): FIX.7's (`100e_FIX.7__scripted-response-slot.md`), for the form.
- **Spec rows** (`docs/2_canonical_spec.md` at the manifest's Identity pin):
  - REQ-RUN-331 (:1606) and REQ-RUN-330 (:1605);
  - REQ-PLAT-101 (:4542) and REQ-PLAT-302 (:4676);
  - the design they cite, `docs/design/R3_effect_transaction_model.md` §5.2–§5.3 (:692–708; §5.3 item 3, "the pid is gone, or it belongs to a process with a different start time").
- **Manifest:** `00_MANIFEST.md`'s `§ Cross-cutting invariants`, `§ Operating rules` and `§ Plan extensions` (this insert's line).
- **The style guide:** `docs/contributing/style.md` (AC7).
- **Code** (read at 944c5674; re-confirm each at the tree the worker starts from):
  - **`ledger`:**
    - `src/sqlite.ts`: the module doc :1–32 (the leases bullet :17–19), the imports :33–35, `localHost` :147–174 (its doc :147–152, the start :154, the probe :164–172), the `scan.js` re-exports :57–66 (the internal-module precedent);
    - `src/lease.ts`: `DEFAULT_LEASE_MS` :16, `ProcessProbe` :59–63, `LeaseHost` :64–68, `opaqueHost` :69–77, `holderDead` :79–91;
    - `src/ledger.ts`: the host :596, the drain's live test :1265–1270, `acquire`'s `lapsed` :1577–1581, `open()`'s standing :1747–1750;
    - `src/index.ts` (the module doc: the subpath, "the only place a built-in is loaded"; "Nothing runs at import");
    - `README.md:10–11` (the built-ins sentence) and :203–206 ("The same host");
    - `package.json`, `api/sqlite.api.json` (`localHost`'s signature and doc digest) and `api/package.api.json`.
  - **The tests that read the changed paths** (AC7; notes.md § 3):
    - `ledger`'s `test/multiprocess.test.ts` (T25 AC8 :255–315, T78a AC3 :317–358, the no-daemon case :360–365) and `test/fixtures/writer.child.mjs` (:57, :81, :107);
    - `effects`' crash rig: `test/crash/harness.ts`, `rig.ts`, `child.ts` (:156), `cases.ts` (`leaseAndFence` :97–144, the storm :147–184, :201);
    - `reference-agent`'s denial records: `test/fixtures/denial.mjs:68–83` and `headless-denial.mjs` record each `child_process` call and refuse any but a manifest helper; `test/nft34.test.ts:192`, `packed.test.ts:139` and :153, `headless-child.test.ts:94` and `headless-scan.test.ts:208` hold that the only process started is the sidecar's fork;
    - `effects`' kill cases: `test/recovery-kill.test.ts` (:111, :120), `resume-kill.test.ts`, `settlement-kill.test.ts`, `waits-kill.test.ts` and `attempts.test.ts`, with their `test/fixtures/*.child.mjs`.
  - **The import rules:** `tooling/scan/rules.mjs:45–67` (REQ-PLAT-101: a `node:` built-in passes) and `tooling/graph/isolation.mjs:33–38` and :315–330 (built-ins skipped, except `async_hooks`, `diagnostics_channel`, and `sqlite` in a harness part).
- **`DEFERRALS.md` rows** (read only): D-T25-1, the LV-02 legs of REQ-RUN-331.
- **LEDGER:** `OPEN FINDINGS`: the watched line T100e's close adds (worker ruling 7 for T100e, point 3), the 2026-11-25 watched line, and FIX.7's CLOSED line, for the form.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout; a living file, cited by section; frozen at T100d's close as `_coordinator/2026-12-15-chain-notes-at-b34ebeee.md`, SHA256 `43e39e06e331f1012a78a6198b679e72bf1f6566d39e2b037c5f7c2cf8a3a6ad`): T23 to T25 (the store and the lease), T73, T94b, FIX.7 and "Records".

## In scope — deliverables

1. **The start-time reading** (ADR-405 decisions 1 and 2). A new internal module, `packages/ledger/src/host-probe.ts`. `sqlite.ts` imports it, and neither `sqlite.ts` nor `index.ts` re-exports it, as `scan.ts` is reached. Its internal exports:
   - **`START_TOLERANCE_MS = 5_000`,** with a doc giving the bound and its reasons (§ Notes, design point 2).
   - **This process's start:** the time origin (`performance.timeOrigin`) on every platform, as an ISO instant; when that gives no finite reading, today's formula (`sqlite.ts:154`), `round(now − uptime × 1000)` over injected clocks. It never calls the start reader, so `localHost()` starts no child process (notes.md § 3, `reference-agent`).
   - **The reads it takes:** the time origin (`performance.timeOrigin`, a global), this process (`pid`, `processStart`), a signal check (`pid => void`, throwing a coded error) and, on `darwin` only, a start reader (`pid => number | undefined`, epoch milliseconds). So every decision runs over fakes (AC1, AC2, AC4).
   - **A holder probe built over those reads.** With no start reader (every platform but `darwin`) it is today's probe (`sqlite.ts:164–172`): `gone` on `ESRCH` and `running` with no start otherwise, and none of the steps below runs. With a reader, its answer, in this order:
     1. **A pid that is not a positive safe integer:** `running`, with no start and no signal (today's answer for pid 0, which signals the process group).
     2. **This process** (the same pid and the same `processStart` string): `running` with the holder's `processStart`, with no signal and no read.
     3. **The signal:** `ESRCH` is `gone`. Any code other than `EPERM` is `running` with no start. Success or `EPERM` goes on: a process holds the pid.
     4. **The holder's `processStart`** is parsed: it must match `heniochos/lease-holder@1`'s `processStart` pattern (`YYYY-MM-DDTHH:mm:ss[.f]Z`, UTC) and give a finite `Date.parse`. Any other string, even one `Date.parse` reads, does not parse, and the answer is `running` with no start.
     5. **The self-check.** The reader's reading of this process's own start must not be later than its recorded start by step 6's rule. A pass is kept for the probe's life; a failure is not kept, so the next probe checks again. On a failure the answer is `running` with no start.
     6. **The holder's pid's start is read.** If it cannot be read: `running` with no start. It is later when it is more than the tolerance after the holder's start. If it is later: `running` with that start as an ISO instant. Otherwise: `running` with the holder's own `processStart` string.

     So `holderDead`'s landed comparison decides: a later start differs from the holder's, a match equals it, and no start is never dead.
   - **The start reader for a platform:**
     - **`darwin`** (the only platform with one): `execFileSync("/bin/ps", ["-o", "lstart=", "-p", String(pid)], options)`. The options are exactly: `encoding: "utf8"`, `env: { LC_ALL: "C", TZ: "UTC" }`, `timeout: 2_000`, `killSignal: "SIGKILL"`, `maxBuffer: 4_096`, `stdio: ["ignore", "pipe", "ignore"]` and `shell: false`. The output (`Tue Dec 15 15:44:52 2026`, the day space-padded, the column padded with trailing spaces and ended by a newline) is trimmed and parsed as UTC with `Date.UTC`, to the second.
     - **Every other platform,** Linux included: no reader, so the probe answers as today. Round 1a has no Linux run that could test a reader (ADR-405 decision 9).
     - **Any throw** (a timeout, a non-zero exit, a spawn error, a parse failure) gives no start.
   - **The `lstart` parser,** exported for AC3.
   - **No reading of the environment** (`process.env`), no shell, no relative binary path, no native addon and no new dependency.
2. **The local host** (ADR-405 decisions 3 and 4). In `sqlite.ts`:
   - **The kept start.** The process's start is deliverable 1's start of this process, taken at the first `localHost()` call (`performance.timeOrigin`, or today's formula, :154, when that gives no finite value) and kept in module state, so every later call in the process gives the same `processStart` string. Nothing runs at import, and no child process starts.
   - **The probe.** `localHost()`'s probe is deliverable 1's, over `process.pid`, the kept start, `process.kill(pid, 0)` and the start reader for `process.platform` (on `darwin` only).
   - **Unchanged:** the host name rule (:157–160) and the signature `localHost(): LeaseHost`.
   - **The docs.** The doc above `localHost` (:147–152) says what the probe reads and how a start is compared. The module doc's leases bullet (:17–19) gains one sentence.
3. **The docs.** In `packages/ledger/README.md`:
   - the built-ins sentence (:10–11) names `node:child_process` (the macOS start-time read) beside `node:sqlite`, `node:fs` and `node:os`, all on the SQLite subpath;
   - "The same host" (:203–206) gains two sentences: on macOS, a pid now held by a process that started later than the holder did is dead too; on other platforms, and where a start cannot be read, the run waits for its expiry, as before.
4. **The cases** (AC1 to AC5; notes.md § 2 and § 3):
   - a new `packages/ledger/test/host-probe.test.ts`, importing `../src/host-probe.js` (as `authority/test/decide.test.ts:13` imports `../src/admit.js`) and `@heniochos/ledger/sqlite`;
   - a new fixture, `packages/ledger/test/fixtures/host.child.mjs`.
5. **The mutants** (AC6), run and not committed.
6. **Versions and the records** (§ Notes, "Versions" and "The records"):
   - **`ledger` 0.18.0 → 0.18.1;**
   - no peer range moves;
   - **the LEDGER's two CLOSED lines** and **D-T25-1's note** at the close;
   - **ADR-405.**

## Out of scope

- **`lease.ts`:**
  - `holderDead` and its rule;
  - `ProcessProbe`, `LeaseHost` and `opaqueHost`;
  - `DEFAULT_LEASE_MS` and the renewal timer.
- **The lease's records:** `heniochos/lease-holder@1` and every `contracts` source, schema, kind and registry row; `processStart`'s meaning (the holder's start as it records it).
- **The ledger's other paths:**
  - `acquire`'s reason order;
  - the drain;
  - `open()`'s standing;
  - the conformance suite (`src/conformance.ts`, whose fake hosts stay as they are).
- **The crash rig and matrix** (`packages/effects/test/crash/**`), the effects kit and krn-221's check.
- **The spec.** If the work needs a change to anything in this list, the worker stops and returns.
- **Zombies.** A killed child its parent has not reaped still answers the signal and keeps its start, so it reads `running` with a matching start, as today. The rigs reap before they take over.
- **Every platform but macOS.** Its probe answers as today: no start is read, so a reused pid waits for the expiry (ADR-405 decision 9, left to REC.2).
- **Every package but `ledger`.** No `sdk`, `effects`, `kernel` or `reference-agent` source changes. `sdk`'s store port (`src/defaults/roles.ts:404`) keeps calling `localHost()`.
- **The live legs.** No LV cell is claimed (T103, T106, T121).

## Acceptance criteria

- [ ] AC1 — **The decision table** (deliverable 1). Over fake reads on `darwin`, with this process at pid 100 and start `P_self`, and a holder on this host with `processStart` `P`. Each row asserts the probe's exact answer, `holderDead` over a same-host `LeaseHost` built on that probe, and which reads were called:
  - **a. this process** (pid 100, `P_self`): `running` with `P_self`; no signal, no read; not dead;
  - **b. pid 0, -1 and 1.5:** `running` with no start; no signal; not dead;
  - **c. `ESRCH`:** `gone`; no read; dead;
  - **d. `EINVAL`:** `running` with no start; no read; not dead;
  - **e. alive, start `P` − 3 s** (a floored reading): `running` with `P`; not dead;
  - **f. alive, start `P` + 5,000 ms** (the bound): `running` with `P`; not dead;
  - **g. alive, start `P` + 5,001 ms:** `running` with that instant's ISO string; dead;
  - **h. alive, start `P` + 85.4 s** (the probe's first reuse): dead;
  - **i. alive, start `P` − 1 h** (a holder that recorded a late start, as after a host sleep): `running` with `P`; not dead;
  - **j. `EPERM`:** a start `P` + 600 s is dead; a start `P` − 1 s is `running` with `P`, not dead; an unreadable start is `running` with no start, not dead;
  - **k. alive, start unreadable:** `running` with no start; not dead;
  - **l. the holder at this process's own pid with `P_self` − 600 s** (the recoverer took the dead holder's pid): signalled and read; dead;
  - **m. a holder `processStart` that does not parse** (`garbage`, and `2026-01-01`, which `Date.parse` reads but the pattern refuses): `running` with no start; the holder's pid is not read; not dead;
  - **n. the self-check failing** (this process read at `P_self` + 5,001 ms, or unreadable) with row g's holder: `running` with no start; not dead.

  The landed probe (`sqlite.ts:164–172`) answers rows g, h, j's first and l `running` with no start, which `holderDead` reads as alive. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — **The self-check's memory and the kept start.**
  - **A pass is kept:** two probes of row g's holder on one probe instance read this process's start once.
  - **A failure is not kept:** a self-check that fails and then passes gives `running` with no start, then the later start, reading this process's start twice.
  - **This process's start:** over fakes, a finite time origin gives its ISO instant on `darwin` and on `linux`, with the start reader never called; a time origin that is not finite gives today's formula over the injected clocks. On `darwin` the first real `localHost()` call's `processStart` is no earlier than the real reader's reading of `process.pid`, and within the tolerance of it; on any other platform that leg is skipped, with AC5's reason in the skip.
  - **The kept start:** two `localHost()` calls in the test process give equal `process` values. On `darwin` each one's probe answers the other's holder as row a does (`running` with the same `processStart`); on any other platform it answers `running` with no start, as today (AC4).

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — **The parser.**
  - **`lstart`:** `Tue Dec 15 15:44:52 2026`, alone or with the trailing spaces and newline `ps` prints (its column is padded), is `Date.UTC(2026, 11, 15, 15, 44, 52)`, and `Mon Jan  5 03:04:05 2026` (a padded day) is read too. An empty string, `garbage` and a two-digit year give no start.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — **The reader's bounds and the other platforms,** over an injected exec:
  - **`darwin`:** one exec call, deep-equal to `("/bin/ps", ["-o", "lstart=", "-p", "4242"], <deliverable 1's options>)`. An exec that throws as `execFileSync` throws at its timeout (code `ETIMEDOUT`, signal `SIGKILL`), and one that throws a status-1 error, each give no start.
  - **`linux`, `win32` and `freebsd`:** no start reader. Over a fake signal the probe answers as today: `gone` on `ESRCH`, and `running` with no start for any live pid, this process's own included, with nothing executed.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — **Real processes,** on `darwin` only, with no sandbox. On any other platform each case is skipped, with its reason in the skip: there is no start reader there, so the probe answers as before (ADR-405 decision 9). The fixture child imports `@heniochos/ledger/sqlite`, writes its `localHost().process` as one JSON line, and stays alive until its stdin closes or it is killed. Each child is spawned by `process.execPath` with an empty environment. Then this process's `localHost()`:
  - **a. the live child:** probing the child's own holder answers `running` with the child's `processStart`, and `holderDead` is false;
  - **b. a far-off record:** the child's pid with a `processStart` 600 s before the child's own is dead;
  - **c. a later record:** the child's pid with a `processStart` 600 s after its own is `running` with that string, and not dead;
  - **d. killed:** after `SIGKILL` and the child's `exit` event, `holderDead` over its holder is true (`gone`, or a later start if the pid was already taken);
  - **e. pid 1 (the named cut):** `kill(1, 0)` fails `EPERM` for this user. A holder at pid 1 recorded at the test's start is `running` with that string, and not dead. One recorded at `2000-01-01T00:00:00.000Z` is dead.

  Each wait is bounded by the case's timeout: the child's line and its exit, never a sleep. Every child is killed with `SIGKILL` in teardown.

  At 944c5674, leg b and e's second leg read `running` with no start, and fail. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — **The mutants,** each failing its named cases. Each is run and not committed, and the PR names each mutant, its diff and its failing cases:
  - **M1, the tolerance symmetric** (dead when the start differs by more than 5 s either way): AC1 i and AC5 c;
  - **M2, no tolerance** (dead on any later start): AC1 f;
  - **M3, no self-check:** AC1 n;
  - **M4, `EPERM` answered as before** (`running`, unread): AC1 j's first and AC5 e's second;
  - **M5, `EPERM` answered `gone`:** AC1 j's second and AC5 e's first;
  - **M6, a failed self-check kept:** AC2's second leg;
  - **M7, no own-process path:** AC1 a (its calls);
  - **M8, the `ps` call unbounded** (no `timeout` and `killSignal`): AC4's first leg;
  - **M9, this process's start by today's formula alone:** AC2's start leg.

  Each mutant builds before its run is read (chain notes, T97b). *(deterministic · layer: fixture-verified)*
- [ ] AC7 — **No other landed assertion changes, and the gate passes** on the final tree in the build's forms.
  - **Every other landed assertion passes unchanged.** The PR lists each file that reads the changed paths (notes.md § 3):
    - **in `ledger`:** `test/multiprocess.test.ts` (T25 AC8's `held`, `holder_dead` and `released`; T78a AC3's `holder_dead` then `held`; the no-daemon keys) with `test/fixtures/writer.child.mjs`, and every other `ledger` case. The conformance suite (`src/conformance.ts:206–212`, the reused-pid case :1314–1320, :1429–1431) and the fake hosts of `test/kit.ts:639`, `test/fixtures/governance.fixture.ts:291`, `test/fixtures/waits.fixture.ts:108` and `test/sweep.test.ts:100` never call `localHost()`;
    - **in `effects`:** the crash matrix (`test/crash/**`, run by `test/kit.ts`'s S3 and by the package suite): `leaseAndFence`'s `holder_dead`, `held`, `operator`, `superseded` and `released`, and the storm's one recovery with every other storm resume refused. Also `recovery-kill.test.ts:120`'s `holder_dead`, `resume-kill.test.ts`, `settlement-kill.test.ts`, `waits-kill.test.ts` and `attempts.test.ts` with their child fixtures. Its fake hosts (`test/fixtures/ledger.fixture.ts:61–64`, `adoption-cases.ts:28–30`, `gate.fixture.ts:220`, `resume.fixture.ts:300`) stay as they are;
    - **in `kernel`:** `test/support.ts`'s fake host (:225–235, :389–429), unchanged;
    - **in `reference-agent`:** the denial records' "the only process started is the sidecar's fork" (`test/nft34.test.ts:192`, `packed.test.ts:139` and :153, `headless-child.test.ts:94`, `headless-scan.test.ts:208`). `localHost()` starts no child process, and the probe starts one only to read another live process's holder; the worker confirms that none of these boxes does;
    - **in `sdk`:** every case over the store port (`src/defaults/roles.ts:404`). Its resumes take over by expiry or release (`test/recovery-support.ts:65`, :109, :215);
    - **the kits:** krn-221's member kits, the effects kit's S3 crash matrix among them, and `tooling/test/standalone.test.mjs`.

    If another must change, the worker stops and returns.
  - **The gate:**
    - forced typecheck;
    - the forced matrix on both Node lines, with `pnpm test:tooling`;
    - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0. New and changed code follows `docs/contributing/style.md`. Its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class. Each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
    - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-101 (`node:child_process` in `host-probe.ts`) and plat-410 passing. krn-221 must not fail on the effects kit's S3 `takeover-refused-held`;
    - **`pnpm api` drift and semver:**
      - `ledger` 0.18.1, its `api/sqlite.api.json` moving only `localHost`'s doc digest and its `api/package.api.json` its version line only;
      - every other package unmoved, and no lockfile change.

      If the gate sizes anything else, the worker stops and returns;
    - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
    - both sweeps;
    - `check-build-memory.sh . --staged --json <scratch>` before the closeout commit.
  - **Host safety:**
    - no real `/usr/bin/sandbox-exec` in any new or changed case;
    - no network: the cases open no socket, loopback included;
    - nothing written: the cases and the fixture write no file, and need no temporary root;
    - no real home: the child runs with an empty environment, and `ps` with `LC_ALL` and `TZ` only;
    - no wall-clock sleep: only bounded waits for a child's line and its exit;
    - every child killed with `SIGKILL` in teardown, and the fixture exits when its stdin closes;
    - the gate runs under the coordinator's resource cap in force when the worker starts. At drafting, that is worker ruling 6 for T100e: `TURBO_CONCURRENCY=2` and `VITEST_MAX_WORKERS=2`. The coordinator names the cap in the worker's START.

  The PR records the size against this budget, read at up to 1.75 times, with a per-file breakdown. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — ADR owned: one (ADR-405). It is **taken out of turn**: ADR-401 to ADR-404 are held by FIX.9, FIX.10, FIX.11 and FIX.11a, which land after FIX.12. It records:
  1. **the reading:** macOS's source and the `ps` bounds; no reader on any other platform, whose probe answers as before; this process's start from Node's time origin on every platform;
  2. **the comparison:** the late-side tolerance of 5 s and its reasons and bound, and how a match, a later start and no start are reported, so `holderDead`'s landed rule decides unchanged;
  3. **the fail-safe:** each unreadable reading, `EPERM` (a process holds the pid, so its start is read), `ESRCH`, any other code and a non-positive pid; the self-check and why its failure is not kept; why no wall-clock step after a live holder's start, and no host sleep, reads it dead (`lstart` and Node's time origin are each the wall clock read once as the process starts, fixed for its life); and the residual: a step of more than 5 s backward between a macOS process's fork and Node's start, or, for a record by today's formula (only when the time origin is not finite), backward before its first `localHost()`, could read a live holder dead, which R3 §5.3 and REQ-RUN-331 do not allow, so the fence's refusal of the superseded writer limits the harm but does not license it;
  4. **the own-process path and the kept start:** this refines ADR-118's Consequences :30 ("computed once per `localHost()`", from the clock and `process.uptime()`) to once per process, at the first call, from Node's time origin, with no child process;
  5. **where it lives:** the internal module, the import rules that admit it (REQ-PLAT-101's scan and the graph's built-in rule), the main entry still loading no built-in, and the README's built-ins sentence;
  6. **why ADR-118's rejected reader is now taken:** each of its three objections answered (platform-specific: one reader, for macOS, none elsewhere, and the self-check; slow: no spawn for a dead pid or for this process's own start, one bounded spawn on macOS for another live one; local-time text: a fixed `TZ` and `LC_ALL`, parsed as UTC). Its revisit trigger asks for a portable reader; this takes one for macOS, the build host, and leaves the rest to REC.2 (decision 9). And T100e's evidence;
  7. **the cost:** on macOS, a synchronous child process of at most 2 s per probe of another live process, blocking the event loop and this process's renewal timers meanwhile. `acquire` probes once per attempt; the drain probes every unexpired lease at each poll (`ledger.ts:1266–1270`); `open()` probes every unreleased lease, expired ones included, before its expiry check (`ledger.ts:1749–1750`), and `sdk` calls it at each fresh run (`composed-run.ts:2521–2522`) and each scorer admission (`eval-scorer.ts:345`). So one `open()` or drain poll takes one read per probed lease whose pid answers the signal, this process's own aside: each lease another live process on this host holds and, since `open()` probes expired leases too, each lease of a crashed run not yet taken over whose pid another process has since taken (on this host within minutes), with one engine per home as well: about N × 2 s for N of them at worst, under load, with no bound on N. Nothing spawns on any other platform;
  8. **what stays:** the out-of-scope list; `ledger` 0.18.1 with no peer move;
  9. **what it leaves:** pid reuse on every platform but macOS, answered as before, because no Linux run in round 1a can test a reader, left to REC.2; on macOS, pid reuse within 5 s of a holder's start; unreaped zombies and an unreadable start, each answered as before; decision 3's residual; a holder in another pid namespace, or on another machine, under the same host name, which the landed probe already read `gone` when its pid was free here, and which on macOS now also reads dead when a later-started process here holds that pid; and decision 7's unbounded reads per `open()` or drain poll, for REC.2: one per crashed run left in a home, more when several local processes share it.

  It cites, never amends, ADR-118, ADR-119, ADR-116, ADR-299, ADR-248, ADR-263 and ADR-340, and names its consumers (§ Notes). It says which landed statements it outdates without editing them:
  - ADR-118 :20 ("It cannot read another process's start time"), :29, :30 and :38;
  - ADR-116 :15 ("The subpath is the only module that loads a built-in, `node:sqlite`");
  - ADR-119 :31.

  It says that no `@heniochos` package has been published, so the fix lands at this pre-release version. *(agentic · layer: engineered)*
- [ ] AC9 — **The records** (deliverable 6). At the close:
  - **two CLOSED lines** in the LEDGER's OPEN FINDINGS, in FIX.7's CLOSED line's form, each citing `(<change>; ADR-405)` (ledger lines § 5): one for the watched line T100e's close added (owner FIX.12), one for the 2026-11-25 watched line;
  - **D-T25-1 takes ledger lines § 6's note,** as drafter ruling 1 for FIX.12 rules (point 6); no `DEFERRALS.md` row opens or flips.

  *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

The manifest's generated index assigns this requirement to T25. This ticket stamps it as a part:
- **REQ-RUN-331:** "its holder is a dead process on the same host". On the local tier on macOS, a holder whose pid now belongs to a process with a later start time is found dead at once, as R3 §5.3 item 3 states; before, only a gone pid was. On other platforms a gone pid still is, and a reused one waits for the expiry (ADR-405 decision 9). The legs stay T103's at GATE-LIVE-0 and T121's at GATE-LIVE-1 (D-T25-1).

§ Notes names the ids this ticket binds but does not stamp.

REQ-RUN-331

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:**
  - the change stays inside `ledger`'s SQLite subpath, which alone loads built-ins;
  - the main entry loads none, and `opaqueHost` stays its default;
  - no new export, dependency or graph edge.
- **enforced safety by default.** Each check comes with the case that fails without it:
  - **a later start is dead:** AC1 g, h and l, AC5 b, with M2;
  - **a live holder is never dead:** AC1 e, f and i, AC2's start leg, AC5 a and c, with M1 and M9;
  - **the self-check:** AC1 n and AC2, with M3 and M6;
  - **`EPERM` read, never assumed:** AC1 j and AC5 e, with M4 and M5;
  - **the own process:** AC1 a, with M7;
  - **the bounded child process:** AC4's first leg, with M8;
  - **every other platform as before:** AC4's last leg;
  - **unchanged:** the fence, the lease's expiry and every takeover reason.
- **one ledger identity:** every record kind and schema is unchanged. A takeover from a reused pid records `holder_dead`, as from a gone one.
- **secrets:** none read; no environment is read or passed on.
- **live-first acceptance:** no LV cell is claimed.
- **reserved strings:** `holder_dead`, `held`, `gone`, `running` and `unknown`, exactly as landed.
- **precedence and the settled-wording table.**
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points** (notes.md § 2 gives the evidence; the coordinator rules any other at the insert):
  1. **Why the start time, and not the lease.** R3 §5.3 item 3 and REQ-RUN-331 already define a holder whose pid has another start time as dead, and `holderDead` already decides it. Only the local host could not see it. Shortening `DEFAULT_LEASE_MS`, retrying in the rig or loosening the rig's expectation would each change a landed contract or hide the defect.
  2. **Why the own start, and a late-side tolerance of 5 s.**
     - No clock step after a live holder's start moves its record against a reading. On macOS `lstart` is the wall clock at the fork, floored to the second, and `performance.timeOrigin` the wall clock at Node's start moments later; each is fixed for the process's life, so a reading is never later than the record, whatever the clock or a host sleep does afterwards. Neither the self-check nor the kept start closes this alone: the self-check reads only this process, and its pass is kept; the kept start fixes the record's value, not its clock. Were the time origin computed at each read, the kept first read would equal today's formula, so it is never worse than the formula. A `ps` read of this process at `localHost()` is not taken: the packed box records every child process (notes.md § 3). In a `worker_threads` worker Node documents the time origin as the process's start ("at which the current node process began"), so every thread of a process records the same `processStart`, and another thread's holder takes the own-process path; were a Node line to give the thread's own start instead, it is later than the process's `lstart`, so that holder reads earlier, never dead, through the self-check and a read. No `ledger` caller runs in a worker at 944c5674.
     - The tolerance is a margin for what that leaves: a backward step inside a macOS process's start-up, between its fork and Node's start, and a record by today's formula (only when the time origin is not finite), `Date.now() − process.uptime()`. A host sleep only moves that record later, since `uptime` stops while the host sleeps; a backward step past 5 s before its first `localHost()` moves it earlier and can read it dead: ADR-405 decision 3's residual.
     - A reused pid's process starts at least one full wrap of the pid space after the holder's pid was taken. On this host the fastest wrap seen was about 20 s (18730 → 16686), and the probe's first reuse came at 85.4 s. Less the holder's start-up of a few seconds under load, that leaves about 10 s of margin over 5 s.
     - An earlier observed start is never a reuse: the reusing process started after the holder died. So that side has no bound. A symmetric window would call a holder dead after a host sleep (AC1 i, with M1).
  3. **Why the self-check.** A reader that reads late (a changed `ps` format or output) would call live holders dead. Reading this process first, against its own recorded start, catches a systematic late reading at run time and falls back to today's answer. The check is not kept on failure, because the crash rig uses one host for every seed (`harness.ts:252`). One slow `ps` under load must not disable the reading for the rest of the run.
  4. **Why the kept start.** It fixes design point 2's record for the process: today's formula, the fallback, rounds differently at each call, and the own-process path compares strings. Keeping the first call's value makes `leaseAndFence`'s second `acquire` (`cases.ts:104–105`, a fresh `localHost()` per call) take the own-process path, with no child process. The first call is lazy, so nothing runs at import.
  5. **Why an internal module.** `scan.ts` is the precedent: a `node:fs` module reached only through `sqlite.ts`. The change keeps `localHost`'s signature and adds no export, so `pnpm api` moves only the doc digest.
  6. **Why `execFileSync`.** `LeaseHost.probe` is synchronous (`lease.ts:67`), and `holderDead` is called inside `acquire`, the drain and `open()`. An asynchronous reader would change the seam, which is out of scope.
- **The landed readers** (notes.md § 3). `localHost()` is called by `ledger`'s multiprocess case and writer child, `effects`' crash rig, kill cases and child fixtures, and `sdk`'s store port (`roles.ts:404`, ADR-299). `holderDead` is called only inside `ledger` (`ledger.ts:1269`, :1580, :1750). Every other host in the tree is a fake that never calls `localHost()`.
- **Why the effects S3 scenario passes after the fix.**
  - In it, a SIGKILLed child's run is taken over before its 30 s lease expires.
  - Its pid can read alive only if another process now has it (or, at `EPERM`, one this process may not signal). On this host that takes a full wrap after the child's pid was taken.
  - So the new process's start is at least about 15 s, and in the probe 85 s, after the child's recorded start. The probe reports it, `holderDead` returns true, and the takeover records `holder_dead` as the rig expects.
  - The storm's live siblings and `leaseAndFence`'s live holder read their own starts within the tolerance, or take the own-process path, so they stay `held`.
  - The remaining failure would need a wrap within about 5 s of the holder's start, or a `ps` read that fails under load. Each answers `running` with no start, today's answer, and the rig would show it as `takeover-refused-held` again.
- **Versions** (notes.md § 4):
  - **`ledger` moves 0.18.0 → 0.18.1.** `localHost`'s doc digest moves in `api/sqlite.api.json` and no signature or export moves. `pnpm semver` sizes a doc change as a patch, which needs a bump.
  - **No peer range moves,** by ADR-340 decision 11's rule: `sdk`'s `^0.18.0` admits 0.18.1, and `effects`' and `budget`'s `workspace:*` dev edges carry no range. `sdk` stays where FIX.8 leaves it.
  - **FIX.10 follows.** FIX.10's contract moves `ledger` "0.18.0 → 0.19.0". After FIX.12 that reads 0.18.1 → 0.19.0, still a minor bump, with `sdk`'s peer `^0.19.0` as FIX.10 states. FIX.10's `ledger` changes (`ledger.ts`, `invariants.ts`, `header.ts`, `conformance.ts`, the README's `createRun` paragraph and invariant table) do not touch FIX.12's files except `package.json`'s version and the README's line numbers. The coordinator re-anchors FIX.10 at FIX.12's close (ledger lines § 7).
  - **Unchanged:** `contracts`, `effects`, `kernel`, `sdk`, `budget`, `testkit` and every other package.
- **ADR owned:** ADR-405 (AC8). Its consumers are:
  - **T103** (LV-02): its resumes after a SIGKILL take over at once when the engine's pid has been taken;
  - **T106** (LV-11): CI-11a's conformance kits, the effects kit's S3 among them;
  - **T121,** the re-checks at GATE-LIVE-1;
  - **REC.2,** for decision 7's unbounded reads and the residuals of decision 9, pid reuse on every platform but macOS among them (ledger lines § 7).
- **The records.**
  - **At the insert** (by the coordinator): the chain row, the `## Plan extensions` line, the PHASE LOG `inserted` line and the CURRENT STATE edit (ledger lines § 1 to § 4). No OPEN FINDINGS line is added at the insert: T100e's close adds the line FIX.12 owns. No `DEFERRALS.md` row changes.
  - **At the close:** the two CLOSED lines (ledger lines § 5) and the note on D-T25-1 (§ 6). The notes for T103, T106, REC.2 and FIX.10 (§ 7) are the coordinator's.
- **The outdated statements.** Each is recorded without an edit of a landed record:
  - **`sqlite.ts`'s doc above `localHost`** (:147–152, "a reused pid is never found dead here"): corrected in the source by deliverable 2;
  - **the README's built-ins sentence** (:10–11): corrected by deliverable 3;
  - **ADR-118** :20, :29, :30 and :38, **ADR-116** :15 and **ADR-119** :31: recorded by ADR-405. These ADRs take no line (BM-ADR-01);
  - **`index.ts`'s module doc** ("the only place a built-in is loaded"): still true, since `host-probe.ts` is reached only through the subpath.
- **The ids this ticket binds but does not stamp:**
  - REQ-RUN-330 (T25's: the lease records the holder's process start time, which it still does, from Node's time origin, by today's formula only when that gives no finite value);
  - REQ-PLAT-101 (T1's: core parts use only `node:` built-ins, which `node:child_process` is);
  - REQ-PLAT-302 (T24's: several local processes on one store, whose held branch (INJ-02l) stays `held`).

  The PR names them.
- **The spec.**
  - R3 §5.3 item 3 defines a dead holder as "the pid is gone, or it belongs to a process with a different start time".
  - REQ-RUN-331 allows a takeover when "its holder is a dead process on the same host", and REQ-RUN-330 records "process start time" on the lease.

  The fix reads the start time those rows already name. No spec change is needed, and no `contracts` type changes.
- **Ruled:**
  - **By worker ruling 7 for T100e,** on the operator's answer of 2026-12-15: the routing, the row after FIX.8 and the OPEN FINDINGS line it owns.
  - **By this insert's START:** the row and its file name, the ADR number taken out of turn, the scope and its limits, the cases, the host-safety rules, the versions' sizing, the records and the size.
  - **By drafter ruling 1 for FIX.12,** on review 1: this process's start from the time origin (point 2); no reader on any platform but macOS (point 3); the cost recorded and a read budget declined (point 4); the size recomputed (point 5); the review points below (point 6).
- **Review points,** the drafter's choices as drafter ruling 1 for FIX.12 rules them (point 6):
  1. **The tolerance** stays 5 s on the late side only (design point 2); symmetric is refused (AC1 i).
  2. **The kept start** stands: it changes ADR-118's "once per `localHost()`" to once per process (design point 4).
  3. **The `ps` timeout** stays 2 s: about 100 times a normal `ps` run, so a load spike does not turn a reuse back into `held`. ADR-405 decision 7 records its cost.
  4. **AC5 e,** a real `EPERM` leg over pid 1 on macOS, beyond the START's list, stays inside the named cut.
  5. **No `DEFERRALS.md` row.** The note on D-T25-1 is in ledger lines § 6, and the REC.2 note in § 7.
  6. **The 2026-11-25 line's CLOSED line** reads its cause as the same failure by its kit and stage; that run named no case.
  7. **The file name** `101f_FIX.12__…` sorts before `101f_FIX.8__…` by name. The validator orders by the chain table, so this raises no finding.
- **Points left to the worker,** each recorded in the ADR:
  - the module's internal names, and the reads' shape;
  - the fixture's form and its line;
  - the describe titles, and how AC1's rows are tabulated.
- **Stop clauses** (each returns to the coordinator):
  - a landed assertion would change (AC7);
  - anything in § Out of scope would need to change;
  - a source change outside `ledger`'s `src/host-probe.ts` and `src/sqlite.ts`, beyond the README, `package.json`, the API reports, the new tests and the records;
  - the gate sizes a version other than `ledger` 0.18.1, or `pnpm api` moves anything but `localHost`'s doc digest and the version line;
  - a live holder reads dead in a real-process case, or the self-check fails on the build host;
  - krn-221's effects S3 fails with `takeover-refused-held` at the gate;
  - the measured count at the checkpoint passes the stop-past figure (§ Size).
- **Host safety:**
  - no `sandbox-exec`;
  - no network, loopback included;
  - no file written;
  - an empty environment for the child;
  - no wall-clock sleep;
  - `SIGKILL` teardown;
  - the coordinator's cap (AC7).
- **Anchors to re-confirm at build time:**
  - the code and test lines in § Load, read at 944c5674, against the tree the worker starts from (FIX.12's insert commit on FIX.8's close);
  - `ledger` 0.18.0 and `sdk`'s peer `^0.18.0`;
  - spec :1605, :1606, :4542 and :4676.
- **Hints from earlier gates** (not requirements):
  - **The children.** The fixture imports the built subpath, as `writer.child.mjs` does, so the `ledger` build runs before its suite (turbo's order).
  - **Vitest.** A vitest called directly needs `--testTimeout=120000 --hookTimeout=120000` (chain notes, T94e).
  - **Mutants.** A mutant's kill must be its case's own assertion, and a mutant must build before its run is read (chain notes, T97b).
  - **Commands.**
    - Name binaries by absolute path, and check `pwd` inside the worktree.
    - Never use `npx` (`npx --no-install` included), a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp` (chain notes, T69).
    - Give every validator run `--json` into scratch.
  - **ADRs.** BM-ADR-01 refuses any appended note on a landed ADR other than a "Superseded by" line (chain notes, T94n.4). ADR-405 supersedes no decision (ADR-118's rule stands, and its revisit trigger names this case), so no landed ADR takes a line.
  - **Watched gates:**
    - krn-221 (this fix's own, and the kit-run-threw finding, owner REC.2);
    - LV-11's plat-100, whose line output names no case.
- **Size.** Raw counts, priced at 3.4 times with 2.9 beside it, the source and the cases apart (notes.md § 6). The 3.4-times price is the one the checkpoint and the stop use, against the read budget of about 1,050.

  | file | raw | at 3.4 times | at 2.9 times |
  |---|---|---|---|
  | `ledger`'s `src/host-probe.ts` (new): module doc 8, imports 3, the tolerance 3, the reads' type 8, this process's start 5, the holder probe 34, the macOS reader and the dispatch 16, the parser 9 | 86 | 292 | 249 |
  | `ledger`'s `src/sqlite.ts`: the import 1, the kept start 5, `localHost`'s doc 6, its body 10 | 22 | 75 | 64 |
  | `ledger`'s `README.md` (the built-ins sentence 2, "The same host" 3) | 5 | 17 | 15 |
  | `ledger`'s `package.json` | 1 | 3 | 3 |
  | **source** | **114** | **388** | **331** |
  | `ledger`'s `test/host-probe.test.ts` (new): header and imports 14, the fake reads 10, AC1 40, AC2 19, AC3 10, AC4 14, AC5 40 | 147 | 500 | 426 |
  | `ledger`'s `test/fixtures/host.child.mjs` (new) | 10 | 34 | 29 |
  | **cases** | **157** | **534** | **455** |
  | **FIX.12** | **271** | **921** | **786** |

  The API reports are generated, and the lockfile does not move. M1 to M9 are run, not committed. Totals are priced from the raw totals, so a column can differ from its rows' sum by one.
  - **At the measured rates, by class:**
    - **the source** at FIX.5's 1.6: about 182;
    - **the cases** at FIX.5's 2.5: about 393;
    - **together:** about 575;
    - **overall:** FIX.6's 1.8 gives about 488, FIX.7's 2.5 about 678, T100d's 2.6 about 705 and T100c's 3.0 about 813.
    - No measured rate puts FIX.12 past the read budget of about 1,050.
- **The worker's checkpoint.**
  - **What comes first:** the source, with the version, and the test file's header, fakes and AC1. That is about 178 raw, about 605 at 3.4 times and about 516 at 2.9. Then the worker measures, and states the measured figure.
  - **The rest** is about 93 raw: AC2 to AC5 and the fixture.
  - **The stop-past figure.** If the measured count is above about 690, the rest, run at the rate the work so far ran, would take the whole past the read budget. Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-file breakdown.
    - 690 is 1,050 × 605 / 921, so the stop catches a rate above about 3.9 times (690 / 178).
    - The measured count is compared as it stands, never multiplied.
  - **The named cut.** On a PLAN-CHECK, AC5 e (the pid-1 leg, about 8 raw) and AC3's edge rows (the padded day, and the empty, `garbage` and two-digit-year refusals; about 5 raw) go out: about 13 raw, about 44 at 3.4 times. AC1 j keeps `EPERM`'s logic, and the self-check guards a misparse at run time.
  - **No split is planned:** the whole is about 921 at 3.4 times, under the read budget. On a PLAN-CHECK the coordinator rules any move; the worker does not take one alone.
- **Why this is an insert.**
  - T100e landed with krn-221's effects S3 failure recorded as a known failure, on the operator's answer "Land, fix alongside (Recommended)".
  - The cause is in `ledger`'s local host, below every leg. LV-02's resumes (T103) and LV-11's kits (T106) run over the same probe.
  - So the fix lands right after FIX.8, before the reviewed FIX.9 to FIX.11a and the legs.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
