# Run-time insert T94n: fresh-context review record

Recorded 2026-12-03 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095n_T94n__resumed-placement-and-re-executions.md` is the resumed placement, its re-executions and the run's one admission at the hand-over, on the composed build. It is the twenty-third of T94's run-time inserts and the first of the T94n split's units (`plan-r2.md`, by ruling 2 for the split). Its chain row reads 95n and sits directly after T94m.3's 95m row. T94n.1 follows it.

Its scope:
- **The re-attach.** A resumed run's `exec` placement re-attaches to its own recorded session, with `run` taken from the stream the record is read from.
- **The action table's three executes,** each carrying recovery's re-decided authorization:
  - rematerialize;
  - the re-executed edit, with the first marker's precondition;
  - the test command, through one additive `verify` export (0.4.2).

  A step `propose` cannot rebuild is refused `recovery_unsupported`.
- **AC3's placement cases:** the re-dispatch, the open materialisation, the checkpoint case and the mutants list.
- **The run's one admission at the hand-over.** `broker.admit` and `budget.open` are awaited inside `recover`, after the crash-loop guard and before the fold or any action.
  - The port answers every refusal the hand-over throws `resume_refused`, with the lease released and the run left open.
  - A later refusal closes the broker's leases and releases the lease. The broker, with its credential, closes at that resume's exit.

Three items were cut to later units of the split, each with its interim stated:
- the stand-in fence read-back and the unfenced repeat, to T94n.3;
- the resumed lease gate, to T94n.9 (ADR-328 decision 9's fail-closed interim);
- the resumed turn's push and `interrupt` binding, to T94n.1a (ADR-331 decision 12's interim).

## How it came to be

- **The drafter's START** was written at T94m.3's insert (0d081b55, whose code is T94m.2's close, 3de371ee). It returned DRAFT-BLOCKED twice:
  1. The test command's re-execution needed a `verify` change. Ruling 2 took one additive `verify` export, with `intentOf` and `attempt` moved out unchanged. It also pinned `sdk`'s copy of the lease id, failing closed, and took the conditional cut of the stand-in read-back and the unfenced repeat to T94n.3.
  2. The re-price came to about 2,208 lines at 1.7 times. Ruling 3 cut the resumed lease gate to T94n.9.
- **The first draft** came to about 1,715 at 1.7 times.
- **Round 1** reviewed it at T94m.3's close (cadf25dc). Ruling 4 applied it and settled two findings:
  - **Finding 1 (blocking, security).** The re-executed test command was never stamped with recovery's re-decided authorization. Every re-execution now sets `dispatching` from `redecided`.
  - **Finding 2 (blocking).** Recovery ran inside the resume before the broker was admitted, so a re-dispatch would be refused `not_admitted`. The run's one admission moved into the hand-over (T94f's reading, ruling 4 for T94f, point 5). To keep the size, the resumed turn's push and binding moved to T94n.1a.
- **The revision** placed the admission inside `recover`, since the takeover hook is synchronous. Ruling 5 accepted three points before the final review:
  - that place;
  - the port's broad catch, which replaces the landed answer to a hand-over throw (`suspended` `ledger_unavailable` with the lease held);
  - the credential's window to that resume's exit.
- **Round 2,** the final round, reviewed it at cadf25dc. Ruling 6 applied it.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3), and revised it under each ruling. Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | cadf25dc | REVISE (4 blocking, 3 advisory) | `201c47ca` |
| 2 | `review-2.md` | cadf25dc | REVISE (3 blocking, 3 advisory), all exact text | `c62a6ecd` |

- **Round 1's other findings:**
  - the unfenced repeat's interim was misstated: `authority` denies a repeat proposal with no fence, and an at-most-once effect is never re-executed;
  - the lease and host-stop lease lines cut to T94n.9 were not yet re-pointed in T94m, T94m.2 and T94f;
  - two advisory points on the fixture backend and the checkpoint case's action log;
  - the check of the [T94m.3] marks against T94m.3's close.
- **Round 2's findings.** The coordinator read both security findings' evidence at cadf25dc before applying them.
  - **Finding 1 (blocking, security).** `propose` is called outside any catch (`effects/src/gate.ts:1286`). So a step it cannot rebuild rejects the resume, which the port answers `resume_refused` `recovery_unsupported` with the lease released. It is not surfaced, as ADR-307 decision 8 and ADR-308 decision 1 read. The contract's ADR records the correction.
  - **Finding 2 (blocking, security).** The revalidator answers through `point.decide` and `approved` (`authority/src/revalidate.ts`), never a point's `revalidate`. So the recording wrapper would never fill `redecided`, and a recovery-only recorder is the form.
  - **Finding 3 (blocking).** Ruling 5 was cited and stated throughout.
  - **Three advisory points:** the refused case needs a model body for a lease to exist; the T94m.2 re-points were incomplete; one citation.
- **The coordinator applied round 2's 25 replacements word for word.** Each old string occurred exactly once. Reversing all 25, last first, gave back the pre-round-2 files byte for byte.
- **The size.** The contract carries about 1,025 lines at the old prices and about 1,743 at 1.7 times. Round 2's fixes add about 25 old, so the middle is about 1,786 at 1.7 times, 2% past about 1,750. Ruling 6 accepted that without a cut: the contract's checkpoint (after the re-attach, the admission and the executes, stopping past about 1,315) stands as written, and an overflow there comes back to the coordinator.
- **The committed contract** is the reviewed text with round 2 applied. It has no placeholder to fill: its `<rule>`, `<reason>` and `<scratch>` are command forms.
- **Round 2's validator dry run:** 0 violations and 72 warnings. They are the 71 accepted lines and the insert's `reqindex` line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning through ruling 4, with round 2's two `notes.md` replacements applied. § 11 is the revision under ruling 3, and § 12 the revision under ruling 4.

## Disclosures

- **Temp files.** The drafter and both reviewers put a `mktemp` shim first on PATH in their own scratch directories, so every validator temp file stayed there.
- **The drafter's first validator run** used the wrong mode (`--planning` on the research ledger). It re-ran in tree mode and disclosed it.
- **Round 2's reviewer** grepped `notes.md` before re-hashing it; the hash then matched.
- **Writes.** Every context otherwise wrote only its allowed directories, and deleted its scratch.
