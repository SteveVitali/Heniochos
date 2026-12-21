# Insert FIX.15: fresh-context review record

Recorded 2026-12-21 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/101m_FIX.15__sandbox-runtime-abort-retry.md`, a fix the coordinator routed from the 2026-11-29 watched finding (the macOS sandbox runtime's SIGABRT, `intern.c:63`) and its 2026-12-12 recurrence, on the operator's answer of 2026-12-16 (batch before T101, round 2, item 3: "Small retry fix (Recommended)"). It is not one of T100's run-time inserts.
- **The finding:** a sandboxed command dies by SIGABRT inside the OS sandbox runtime, before its own program answers, with the runtime's assertion line as its only standard error. It hit different real-backend cases on both Node lines under load, and each occurrence cost a whole-gate rerun under the operator's addendum 9.
- **The fix:** test code only. In the real-backend test harnesses, a `completed` result with exit signal SIGABRT, empty standard output, standard error exactly that one line, no write listed and no stop requested is classified as the runtime's abort. The command then runs once more, at once, beneath the sandbox core's single-use guard. Each attempt is printed where the run keeps its output, and a second abort is returned unchanged, so the case fails as before.
- **What stays strict:** a refusal, a kill, a fence kill, a program's own abort, any other signal death, an abort with other output, and any path the harnesses leave out.

**Its place:** chain row 101m, directly after FIX.14 and before HUMAN-H2, so before T101 and every paid leg's gate. It was inserted on FIX.14's close (38579e9b).

**Its ADR:** ADR-408. It refines ADR-258's retry form and ADR-345 decision 1 in its own text, and no landed ADR takes a line.

**The versions:** none move. It changes test code only.

**What its close does:** it appends the CLOSED line for the 2026-11-29 finding and its 2026-12-12 recurrence, a note to D-T94n.3-1 (no flip), and notes to T102's and T106's contracts.

## How it came to be

1. **The drafter** wrote the contract at 2f4057c0, FIX.13's insert (`drafter-return-1.md`, DRAFT-READY), by reading only.
2. **Review round 1** (`review-1.md`): REVISE, with 2 blocking findings, 6 advisory findings, 27 replacements and two operator points.
   - **Finding 1 (blocking):** REQ-PLAT-416 names LV-11 CI, whose plat-100 and kit children discard the test process's output, so a retried attempt there keeps no line. The contract now says where an attempt is kept, and ADR-408 records the gap for REC.2.
   - **Finding 2 (blocking):** AC1's fake child is a `Spawner`, whose third argument is the signal, so the case checks `signal`, not options.
3. **The operator** answered both points (`operator-answers.txt`, batch 3): the retry applies everywhere, the runs that keep no line included ("Retry everywhere (Recommended)"), and in a whole-gate rerun a classified first abort whose retry answers is not a failure ("Not a failure (Recommended)").
4. **Ruling 1** (`ruling-1.txt`), under the operator's standing delegation:
   - accept all 27 replacements, applied by script, with no further review;
   - carry out both answers;
   - rule the drafter's nine points as review 1 reads them;
   - insert at FIX.14's close, re-anchored there.

## The files

- `drafter-return-1.md`: the drafter's return, byte-exact but for one path. Its absolute path to its output directory, under the operator's home, is shortened to the path inside the repository's working tree.
- `review-1.md`: the review's return, byte-exact.
- `operator-answers.txt`: the operator's answers of batch 3, as the coordinator recorded them.
- `ruling-1.txt`: the coordinator's ruling on round 1.
- `notes.md`: the drafter's reasoning. Review 1's replacements fell on the contract and the ledger lines only.
