# Run-time insert T82b: fresh-context review record

Recorded 2026-11-26 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/083b_T82b__context-kit-s3-shards.md` runs the `context` conformance kit's slow stage as parallel shards. It is an operator-requested change, not a split.

## Why

The `context` kit became the bottleneck of every final gate on this host, where load from work outside the build runs from about 30 to 120:
- T79's gate run 2 hit repeated `context` timeouts;
- T81's gates 1 and 2 had the kit child past its cap and two context cases past 120 s;
- T82's gate runs 3 and 4 had the S0–S4 package case past 300 s.

The operator answered twice:
- **Addendum 15, item 22:** "Raise to 600 s, then speed it up (Recommended)". T82's ruling 3 raised the bound (ADR-271) and scheduled this ticket.
- **Addendum 16, item 23:** "Shards only, about 2× (Recommended)". It corrects addendum 15's option wording, "so its time stops growing with load". A shard split tops out near 2×, because one case, the summarising STATE-PRES-1 grid cell, is about 40–51% of the kit's time, and splitting that case would change case ids.

So the contract keeps every case and case id, never splits the grid case, moves no bound, and stops if the measured gain is under its thresholds.

- **Ruling 0 for T82b** settled the drafter's points: the ceiling (addendum 16), at most 3 shard children at once, a budget of 650, the stop thresholds, the D-T76-2 note, phase `1a · harness`, the commit point at T82a's landing, the seam with T82c, and ADR-271's bound.
- **Rulings 1 and 2 for T82b** applied review rounds 1 and 2.

Every context read the repository at fixed commits, never the build worktree, which T82a's worker was editing. The drafter read at 3afea01, T81a's close. The reviewers read at 2ac506f, the T82a insert on T82's close.

The rulings and the decisions file are gitignored work files, cited by name and SHA256 in the contract.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (4 blocking, 5 advisory, 1 clean records check) | `802d2e7c` |
| 2 | `review-2.md` | CLEAN (7 advisory, all exact text) | `1addfc25` |

- **Round 2's findings** each gave exact text. The drafter applied all seven word for word and changed nothing else.
- **The coordinator checked this with a word diff** against a snapshot taken before that round, and committed on it.
- **The committed contract** is `796f330e`.
- **Each validator dry run** gave 0 violations, with no reqindex line from this insert. Before T82a landed, a `ledger` warning about nextTicket also appeared in the copy.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning. Its Revision 2 and Revision 3 sections map rounds 1 and 2.

## Disclosures

- **Round 1** was cut twice by a transient API connection outage (about 20:05Z and 20:21Z on 2026-11-26). The reviewer was resumed from its own transcript each time. No scratch copy existed at either cut.
- **Every reviewer** wrote only the allowed scratch copy and deleted it.
- **The drafter** wrote only in its insert directory and its own scratch directory, which it deleted. A helper script of its own emptied one scratch copy's LEDGER.md before a validator run. It rebuilt the copy and the run was clean.
