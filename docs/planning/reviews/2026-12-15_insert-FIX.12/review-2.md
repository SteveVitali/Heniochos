REVIEW REVISE (all 9 inputs re-hashed and matched. Code read at 944c5674 and records at 837a7dd8, through `git show`, `ls-tree` and `grep` with path lists only. Nothing was run on the rev-2 files except `grep`, `sed -n` and `wc`.)

**Point 1. Finding 1 is closed on macOS.**
- **The record.** Node documents `performance.timeOrigin` as "the high resolution millisecond timestamp at which the current node process began, measured in Unix time". It is one wall-clock reading, taken by the node binary itself, so after the fork and the exec. It is stored and returned unchanged, so no later step or host sleep moves it. Nothing at 944c5674 uses it.
- **The bound.** Let e be the real time from the fork to Node's start and s the net backward step inside it. The reading is floor(W(fork)) and the record is W(fork) + e − s, so the reading minus the record is at most s − e. Dead therefore needs s > 5 s + e.
  - A long start-up only raises e, which is safer for a live holder. It shrinks only the reuse margin that design point 2 already counts.
  - A holder started by `fork` or by `spawn` of `process.execPath` is a new process with its own fork and its own time origin, so the same bound holds.
  - With the fallback (no Node line gives a non-finite origin), the window runs from the fork to the first `localHost()`, less any host sleep.
- **The exact residual:** a backward step of more than 5 s plus the start-up time, between a macOS holder's fork and Node's start; for a fallback record, between its fork and its first `localHost()`.
- **Decision 3 states this truly.** "After a live holder's start" in the row, the Plan line and the CLOSED line is true read as the recorded start.

**Point 2 holds.** A reused pid's `lstart` is at least one wrap minus e after the time origin, so it reads dead. The kit child running `recoverAll` passes its self-check, because its `lstart` is no later than its origin. The storm siblings and `leaseAndFence` read the winner no later than its record, or take the own-process path. The children are fresh `spawn(process.execPath, …)` processes (`harness.ts:122`). So S3 passes for the reason rev-2 gives.

**Point 3 holds, except finding D.** Each of these gives `running` with no start at step 5 or 6: an unreadable `ps`, `ETIMEDOUT`, a spawn error such as `EPERM`, status 1 for no process, and empty or blank output (trimmed, then refused by AC3). A signal `EPERM` with an unreadable start is AC1 j's third leg.

**Point 4: the drop is complete, except finding A.** M1 to M9 each fail a named case. Every cross-reference resolves. AC4 tests "as today", and AC5 gives its skip reason.

**Point 5: the records are right, except finding B.**
- The CLOSED lines match LEDGER :95 (owner FIX.12, OPEN) and :71.
- The D-T25-1 note follows FIX.6's form (DEFERRALS :349).
- The size is right: 271 raw, about 921 at 3.4; checkpoint 178 raw, about 605; stop past about 690 (1,050 × 605 / 921 = 689.7, a rate of 3.88).
- The PHASE LOG line measures 1,763 bytes raw and 1,793 filled.

**A. BLOCKING: AC2 contradicts AC4 off `darwin`.**
- AC2's kept-start leg runs the real `localHost()` and asserts row a's answer. Off `darwin` the probe is today's probe, which answers this process's own holder `running` with no start, as AC4's last leg asserts. So the leg goes red on any Linux run.
- AC2's real start leg says "on `darwin`" but gives no skip and no reason.
- There is no CI workflow (`.github` holds templates only), so round 1a cannot show the failure. Replacements 1 and 2.

**B. BLOCKING on the record only; the declined budget is not re-opened.** Decision 7 and the REC.2 note understate the cost.
- `store.leases()` returns "the open runs' leases (no terminal event yet)" (`store.ts:161–162`). `open()` probes every unreleased one, expired ones included, before its expiry check (`ledger.ts:1749–1750`). `sdk` lists them all to find its own run (`defaults/composed-run.ts:2522`, `defaults/eval-scorer.ts:345`).
- A crashed run that is never taken over keeps its lease. Once its pid is reused (minutes on this host), every `open()` spawns a `ps` for it, even with one engine per home.
- So the REC.2 note's "that matters only when several local processes share a home" is false. Ruling 1's "the exposure is nil now" holds only for a home with no crashed run left in it. Replacements 3, 4, 8, 9 and 10.

**C. Advisory: the design-point sentence on workers.**
- It says a worker's time origin is the thread's start. Node documents it as the moment the process began, so every thread records the same string, and another thread's holder takes the own-process path. The sentence's second clause is therefore wrong. The safety conclusion holds either way.
- Were the claim true, AC2's real leg would fail under a threads pool.
- No `ledger` caller runs in a worker at 944c5674:
  - `ledger`, `effects` and `sdk` run a bare `vitest run` (5.1.0, no pool set);
  - krn-221's kits run in child processes;
  - `budget/test/fixtures/broker.worker.mjs`, `sdk/test/fixtures/held-stub.worker.mjs` and `documents-yaml/src/bounded.ts` never import `ledger/sqlite`.
- Replacement 5.

**D. Advisory: step 4 does not say what "parses" means.**
- V8's `Date.parse` accepts strings that are not ISO instants, such as `2026-01-01` (read as UTC midnight) and legacy forms. Those would be compared, and an early one would read a live pid dead.
- Every landed holder records the schema's form (`lease-holder.1.json:23–25`) under a fake host: conformance :210, :1318 and :1334; `ledger` `kit.ts:639`, `governance.fixture.ts:291` and `waits.fixture.ts:108`; `effects` `ledger.fixture.ts:63`, `adoption-cases.ts:29`, `gate.fixture.ts:220` and `resume.fixture.ts:300`; `kernel` `support.ts:235`; and `opaqueHost`.
- None of them reaches the real probe, because `holderDead` checks the host first, and each would parse. So nothing landed breaks; pinning the parse makes the fail-safe hold for any string. Replacements 6 and 7.

**E. Advisory: one stale sentence in notes § 2.6.** It is true now only for the fallback, since the time origin gives the same string at every call. Replacement 11.

```
1 C: «  - **The kept start:** two `localHost()` calls in the test process give equal `process` values, and each one's probe answers the other's holder as row a does (`running` with the same `processStart`).» ⇒ «  - **The kept start:** two `localHost()` calls in the test process give equal `process` values. On `darwin` each one's probe answers the other's holder as row a does (`running` with the same `processStart`); on any other platform it answers `running` with no start, as today (AC4).»
2 C: «On `darwin` the first real `localHost()` call's `processStart` is no earlier than the real reader's reading of `process.pid`, and within the tolerance of it.» ⇒ «On `darwin` the first real `localHost()` call's `processStart` is no earlier than the real reader's reading of `process.pid`, and within the tolerance of it; on any other platform that leg is skipped, with AC5's reason in the skip.»
3 C: «So one `open()` or drain poll takes one read per lease another live process on this host holds: about N × 2 s for N of them at worst, under load, with no bound on N.» ⇒ «So one `open()` or drain poll takes one read per probed lease whose pid answers the signal, this process's own aside: each lease another live process on this host holds and, since `open()` probes expired leases too, each lease of a crashed run not yet taken over whose pid another process has since taken (on this host within minutes), with one engine per home as well: about N × 2 s for N of them at worst, under load, with no bound on N.»
4 C: «and decision 7's unbounded reads per `open()` or drain poll, for REC.2 if several local processes share a home.» ⇒ «and decision 7's unbounded reads per `open()` or drain poll, for REC.2: one per crashed run left in a home, more when several local processes share it.»
5 C: «In a worker thread the time origin is the thread's start, later than the process's `lstart`, so a reading of that holder is earlier, never dead, and another thread's holder in the same process takes the self-check and a read instead of the own-process path.» ⇒ «In a `worker_threads` worker Node documents the time origin as the process's start ("at which the current node process began"), so every thread of a process records the same `processStart`, and another thread's holder takes the own-process path; were a Node line to give the thread's own start instead, it is later than the process's `lstart`, so that holder reads earlier, never dead, through the self-check and a read. No `ledger` caller runs in a worker at 944c5674.»
6 C: «4. **The holder's `processStart`** is parsed. If it does not parse, the answer is `running` with no start.» ⇒ «4. **The holder's `processStart`** is parsed: it must match `heniochos/lease-holder@1`'s `processStart` pattern (`YYYY-MM-DDTHH:mm:ss[.f]Z`, UTC) and give a finite `Date.parse`. Any other string, even one `Date.parse` reads, does not parse, and the answer is `running` with no start.»
7 C: «  - **m. a holder `processStart` that does not parse:**» ⇒ «  - **m. a holder `processStart` that does not parse** (`garbage`, and `2026-01-01`, which `Date.parse` reads but the pattern refuses):»
8 L: «for each unreleased lease another live process on the host holds, and one drain poll for each unexpired one, with no bound on their number; that matters only when several local processes share a home, and round 1 runs one engine per home.» ⇒ «for each unreleased lease whose holder's pid answers the signal (another live process's, or a crashed run's not yet taken over whose pid another process has since taken), and one drain poll for each unexpired one, with no bound on their number; with round 1's one engine per home that is one read per crashed run left in the home, more when several local processes share it.»
9 N: «and on each live lease `open()` lists, with no bound on their number» ⇒ «and on each unreleased lease `open()` lists whose pid answers the signal, a crashed run's whose pid another process has since taken included, with no bound on their number»
10 N: «- decision 7's unbounded reads per `open()` or drain poll, for REC.2 if several local processes share a home (review 1, finding 2; drafter ruling 1, point 4).» ⇒ «- decision 7's unbounded reads per `open()` or drain poll, one per crashed run left in a home and more when several local processes share it, for REC.2 (review 1, finding 2; drafter ruling 1, point 4).»
11 N: «Without the kept start the answer would be the same through the self-check and one `ps`.» ⇒ «The time origin is fixed for the process, so the kept start matters most for the fallback, whose value moves at each call; without it that answer would be the same through the self-check and one `ps`.»
```

**Size after these replacements:** about 3 raw more (AC1 m 1, AC2 2), so about 274 raw and 932 at 3.4, with the checkpoint at about 179 raw (609) and the stop past about 686. Each stays within its "about", so I left the figures as they are.

**Validator:** not run. No replacement touches a ledger line's form: the REC.2 note keeps its "> Amended <day>:" form, and no LEDGER, manifest or DEFERRALS line changes. So my directory was never created, and `test ! -e` confirms it is absent.

**Writes:** nothing, anywhere.

harness: claude-code/claude-opus-5-5/xhigh