# Run-time insert T81a: fresh-context review record

Recorded 2026-11-26 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/082a_T81a__instructions-kit-matrix-and-docs-page.md` splits T81 (Agent Skills and the instructions kit) at its deliverable 5.

## The split

T81's worker returned a plan check before it wrote any code. It sized the contract at about 2,400 changed lines raw, over the 1,190-line budget read at 1.75× (about 2,085), and about 3,360 with the build's 40% margin.
- **The coordinator's ruling 1 for T81** accepted the cut it proposed:
  - T81a takes T81's deliverable 5, with AC6, AC7 and AC8's CI rows: the `instructions` kit, the hand-rolled adopter, the move of T53's and T80's case modules, the Agent Skills conformance matrix and the docs page, with REQ-KRN-700, REQ-KRN-706 and REQ-KRN-736;
  - T81 keeps deliverables 1 to 4, AC1 to AC5 and AC8's LV-07 rows, writes its new case modules kit-ready, and states no `skill.*` kind (their registry owner, `skills`, names no graph part; for REC.2).
- **Ruling 2 for T81** came from review round 1. T80's `trust/no-install-path` source scan matches `exec(` across `instructions/src`, so T81's injected `ExecHandle.exec(` call would fail it. T81 never games the scan. If its call trips it, T81 narrows the match to bare calls in its own commit, keeping the import checks and the case's name, with a test.
- **Ruling 0 for T81a** settled the drafter's six points:
  - the validator column cites K5 F1's reading of `skills-ref` at the pin, as design;
  - the example row stays planned, as for `tools` and `context`;
  - the insert is committed at T81's landing;
  - no 120 s stop for the kit child, departing from ADR-255's stop line under the operator's addendum 10;
  - T119's dated note stays, since the validator accepts it;
  - the matrix ships in the packed tarball.
- **Rulings 1 and 2 for T81a** applied review rounds 1 and 2.

T81 was building while the insert was drafted and reviewed, so every context read the repository at T80's close (630f301), never the worktree.

The rulings are gitignored work files, cited by name and SHA256 in the contract.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (4 blocking, 7 advisory, 1 clean records check) | `b910d361` |
| 2 | `review-2.md` | CLEAN (7 advisory) | `a0ad34a2` |

- **Round 2's seven findings** each gave exact text. The drafter applied all seven word for word and changed nothing else (`2c6b29bc`).
- **The coordinator then corrected the Notes size sums,** which the drafter had flagged: about 610 to 860 raw and 855 to 1,205 with the margin, under the 1,260 proceed line. The budget stays 600.
- **The committed contract** is `f8cce9eb`.
- **Each validator dry run** gave 0 violations and 24 warnings: the 21 accepted ones plus exactly the three reqindex lines this insert adds.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning. Its Revision 2 and Revision 3 sections map rounds 1 and 2.

## Disclosures

- **Every reviewer** wrote only the allowed scratch copy, built with `git archive 630f301` from the main checkout's object store, and deleted it.
- **The drafter** wrote only in its insert directory and its own scratch directory, which it deleted.
