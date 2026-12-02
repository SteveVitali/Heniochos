# Run-time insert T94l: fresh-context review record

Recorded 2026-12-02 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095l_T94l__content-release-and-governance.md` is content release and data governance on the composed build. It is the seventeenth of T94's run-time inserts. Its chain row reads 95l and sits directly after T94k.3's 95k row. T94l.1 follows it.

Its scope:
- **The content release:** one release authority over the engine's content methods. A reference-only export passes. Until T94l.1 lands, a plaintext export is refused in the adapter's `decide`, before any reservation or T70's `decide`, so nothing is recorded.
- **The export configuration,** one optional input on the composition.
- **The export's provenance,** through one new `ledger` export.
- **Governance:**
  - `authorize` runs over the engine's guarded identity, so a closed session never authorizes.
  - Policy changes are refused until T94m.
  - No scope's keys outlive a governance call.
- **The erase coordinator,** with the export's reservation.
- **The composition's surface.**

## How it came to be

- **The first draft** was written at 7e1c450, and round 1 reviewed it there.
- **Rulings 0 and 1** applied round 1. A new member became a new export, so no peer range moves.
- **Ruling 2** was the pre-review revision at 7ec430fe, after T94c to T94k.2 had landed. Re-priced at about 2,870, the draft was cut before review:
  - flow facts and secret use went to a new insert, T94l.1;
  - D-T84-5's `authorize` and restore ports went to T94m.
- **Ruling 3** applied round 2:
  - `authorize` over the guarded identity;
  - the reservation made within `decide`;
  - no second meter on a held run.

  It also took cut 1: the disclosure gate and the plaintext cases went to T94l.1.
- **Ruling 4** was the re-check at T94k.3's close (6d43787, PR #136).
- **The round-2 draft.** The coordinator recovered it byte-exact from the drafter's transcript, and kept it with T94l.1's working files as that insert's design base.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3), and revised it under each ruling. Three read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 7e1c450 | REVISE (3 blocking, 6 advisory) | (the first draft) |
| 2 | `review-2.md` | 7ec430fe | REVISE (4 blocking, 9 advisory) | `04b411dc` |
| 3 | `review-3.md` | 6d43787 | REVISE (1 blocking, 5 advisory), all exact text | `9a5b47bb` |

- **Round 3's blocking finding.** Deliverable 2's input has to be one optional member of the composition's public inputs, which the no-change rule had forbidden. The rule now names that one member, sized by the semver gate. `sdk`'s pre-1.0 major was already approved.
- **Round 3's advisory findings:**
  - the plaintext and over-bound refusals come before any reservation;
  - a copy's target scope's port is retired too;
  - `restrict` is refused until T94m;
  - the delivery path is first exercised by T94l.1;
  - note 5.1's coordinator under the conditional cut.
- **The coordinator applied round 3's 10 replacements word for word.** Each old string occurred exactly once. Reversing every replacement, at its recorded position, gave back the pre-round-3 files byte for byte.
- **The committed contract** is the reviewed text with round 3 applied. It has no placeholder to fill.
- **Round 3's validator dry run:** 0 violations and 66 warnings. They are the 65 accepted lines and the insert's `reqindex` line for REQ-DX-110 (form A).

## The files

- `review-1.md`, `review-2.md` and `review-3.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning through its re-check under ruling 4, with round 3's one notes replacement. Its § 11, "For T94l.1: the disclosure gate and the plaintext cases", is carried into T94l.1.

## Disclosures

- **Temp files.** The drafter and every reviewer put a `mktemp` shim first on PATH in their own scratch directories, so every validator temp file stayed there.
- **Validator runs.** Round 3's reviewer ran the validator twice, a baseline on the bare copy and the required run with the drafts, where its prompt said once. Both runs stayed in its own directory.
- **Oversized output.** The harness saved the drafter's and each reviewer's oversized output to the coordinator session's tool-results folder.
- **Writes.** Every context otherwise wrote only its allowed directories, and deleted its scratch.
