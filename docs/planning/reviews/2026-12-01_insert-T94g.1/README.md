# Run-time insert T94g.1: fresh-context review record

Recorded 2026-12-01 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095g_T94g.1__context-plane-composition.md` is the composition half of T94g, the composed run's context plane. Its chain row reads 95g and sits directly after T94g's. T94g's close notes call it 95g.1, but the number cell takes 95g, the form the landing tools match.

Its scope is T94g's deliverables 2 to 6, the stand-ins' removal and the composed run's ADR:
- the message projection over the assembler;
- `model.call.requested` revision 2;
- the chain and the state port from the plan;
- the instruction set;
- the resumed run's refold.
It adds deliverable 7, which makes earlier steps reach the body the model receives.

## The split and the decisions

- **Worker ruling 1 for T94g.** T94g's worker sized it at about 2,585 raw against a read budget of about 1,750, so the coordinator cut it at the package boundary. T94g kept the `kernel` change and landed it (PR #127, ADR-309). This insert takes the rest, and AC2's first case moved with deliverable 2.
- **Worker ruling 2 for T94g** made two kernel points part of T94g: the summariser's request carries no tools and no `toolChoice`, and an optional `ToolPlane.rejected` takes the calls the kernel rejects itself.
- **Ruling 0** ruled deliverable 7's form. `model` builds the stored response, `sdk` wraps the client stream to hand it the events (amending ADR-302 decision 7), and `context` folds every answer and pairs each call with its result in `requestParts`. `context` 0.7.0 is approved, and nothing changes in `contracts`. The `sdk` half of the kernel's rejections is here. The three conditional cuts were set in order.
- **Ruling 1** applied review round 1. A content-less answer now becomes bytes where `liveContent` reads it. A `compaction` call's response is stored as its text, so the summary applies.
- **Ruling 2** was the revision before round 2, at T94g's close. It re-pointed to ADR-309's names, keyed everything on call ordinals, and put the `context` producer in `buildRun`'s `extra`. It also moved `kernel`'s `context` range, and withdrew the notes T94g's close already covered.

The drafter and round 1 read at ac6d098, T94g's insert commit. Ruling 2 and round 2 read at c3a4bdd, T94g's close (PR #127). No context read the build worktree.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (2 blocking, 7 advisory, with the lines ruling 0 changes) | `bebed0ad` |
| 2 | `review-2.md` | REVISE (3 blocking, 4 advisory), all exact text | `e53c931a` |

- **Round 2's blocking findings:**
  - **The projection's call and attempt.** Deriving them from the lineage fails, because a refused summariser reservation skips an ordinal and records nothing. So the composition binds its latest assembly to the first call and attempt that `invariant` or the recorder's `requested` names, the summariser's assembly included.
  - **A `tool` item that answers no call.** The validator's test command settles with content. Rendered as a `tool` message, it would end every verified run whose first validation fails at its next request. It now never pairs and never renders as a `tool` message, with a case.
  - **Cut 2 named deliverable 7's rebuild case.** That case stays, since no cut touches deliverable 7.
- **Round 2's advisory findings** covered the response forms for `plan` and `validation` calls, a call answered mid-turn with no record, the size, and two record lines.
- **The coordinator applied round 2's 15 replacements word for word.** Each old string occurred exactly once, and reversing every replacement gave back the pre-round-2 files byte for byte.
- **The committed contract** is `07da73ad`.
- **Round 2's validator dry run** gave 0 violations and 56 warnings: the 55 accepted lines and the insert's reqindex line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 2. Round 2's changes are this record's, not the notes'.

## Disclosures

- **Every reviewer's harness** saved oversized command outputs to the coordinator session's tool-results folder.
- **Every context** otherwise wrote only its allowed directories, and deleted its scratch. Both reviewers used only Bash and Read.
