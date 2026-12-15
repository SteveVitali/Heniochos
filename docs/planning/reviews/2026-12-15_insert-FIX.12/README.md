# Insert FIX.12: fresh-context review record

Recorded 2026-12-15 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/101f_FIX.12__holder-start-time-probe.md`, a fix the coordinator routed on the operator's answer of 2026-12-15 (worker ruling 7 for T100e). It is not one of T100's run-time inserts.
- **The failure:** T100e's gate runs 2 and 3 (LV-11) failed krn-221's `kit.s3-failed` for the `effects` kit: the crash matrix scenario `the-crash-matrix-holds-under-sigkill-on-memory-sqlite-and-the-hand-rolled-adoption` threw `scenario-threw.error.takeover-refused-held`. T100e changed only `reference-agent`.
- **The cause:** `ledger`'s `localHost().probe` answers `running`, with no start time, for any live process at a holder's pid. So `holderDead` cannot see a pid that another process has taken since the holder died, and the crash rig's immediate takeover is refused until the lease expires. On this host pids wrap within minutes: the coordinator's probe (`pid-reuse-probe.txt`) saw 16 of 100 reaped children's pids alive again within 7 minutes, the first at 85 s.
- **The operator's answer:** land T100e with that failure recorded as known, never as a pass, and insert a small `ledger` fix directly after FIX.8.
- **The fix:**
  - On macOS, the probe reads the start time of the process at the pid, by one bounded `/bin/ps -o lstart=` (an absolute path, a fixed environment, a 2 s timeout, no shell). A start more than 5 s after the holder's recorded start reads as another process, so the holder is dead.
  - Each process records its own start at its first `localHost()` from Node's `performance.timeOrigin`, a wall-clock reading fixed at the process's start, so no later clock step or host sleep can make a live holder read dead.
  - Every other platform, and every start that cannot be read, answers as before.

**Its place:** chain row 101f, shared with FIX.8, directly after it and before HUMAN-H2, so before FIX.9 to FIX.11a and T101. It was inserted on FIX.8's close (132450ac).

**Its ADR:** ADR-405, taken out of turn. ADR-401 to ADR-404 are held for FIX.9 to FIX.11a, which were reviewed earlier and follow this ticket.

**The versions:** `ledger` 0.18.0 → 0.18.1.

**What its close does:** it appends the LEDGER's CLOSED lines for the S3 failure that T100e's close recorded and for the 2026-11-25 watched line, and a note on D-T25-1.

## How it came to be

1. **The drafter** wrote the contract at 944c5674, T100e's insert (`drafter-return-1.md`, DRAFT-READY).
2. **Review round 1** (`review-1.md`): REVISE, with 2 blocking findings and 59 replacements.
   - **F1 (blocking):** with the holder's start recorded as the wall clock less its uptime, a clock step could make a live holder read dead: on Linux at any time in its life, since the kernel's boot time moves with each step. The fix is each process recording its own start from a source no later step moves.
   - **F2 (blocking, on the record):** `open()` and the drain probe every lease, so the cost on macOS is up to one 2 s read per lease another live process holds.
3. **Drafter ruling 1** (`drafter-ruling-1.txt`), under the operator's standing delegation:
   - apply round 1's replacements;
   - drop the Linux reader (round 1's operator point (b)): no Linux run in round 1a could test it, and every platform but macOS keeps today's answer, left to REC.2;
   - record the cost, and decline a per-probe read budget (round 1's point (a)), since round 1 runs one engine per home;
   - rule the drafter's nine review points.
4. **The second draft** (`drafter-return-2.md`) applied all 59 replacements and the ruling.
5. **Review round 2** (`review-2.md`) read the second draft narrowly: the clock's closure on macOS, the fail-safes and the drop's consistency.
   - **A (blocking):** AC2's real legs contradicted AC4 off macOS; they are now skipped there with AC5's reason.
   - **B (blocking, on the record):** with one engine per home, each crashed run left in a home whose pid another process has since taken costs one bounded `ps` per `open()` on macOS. The cost is recorded for REC.2.
   - **C to E (advisory):** the worker-thread sentence, a strict parse of the holder's `processStart` against the lease-holder schema's pattern, and one stale note.
6. **Ruling 2** (`ruling-2.txt`): the coordinator accepted all 11 of round 2's replacements and applied them by script, with no further review.

## The files

- `review-1.md`, `review-2.md`: the two review returns, byte-exact.
- `drafter-return-1.md`, `drafter-return-2.md`: the drafter's returns, byte-exact.
- `drafter-ruling-1.txt`: the coordinator's ruling between the rounds.
- `ruling-2.txt`: the coordinator's ruling on round 2.
- `pid-reuse-probe.txt`: the coordinator's probe of pid reuse on the build host.
- `notes.md`: the drafter's reasoning, as revised.
