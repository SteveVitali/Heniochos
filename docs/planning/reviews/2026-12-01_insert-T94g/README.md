# Run-time insert T94g: fresh-context review record

Recorded 2026-12-01 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095g_T94g__context-plane-and-instructions.md` is the seventh of the run-time inserts that split T94 (`sdk`, `LiveCoreComposition` and the sidecar entry). Its scope is the composed run's context plane:
- the kernel driving the plan's compaction chain at K1's points and awaiting its message projection, through one `kernel` change;
- the projection over the plan's assembler and the run's transcript, with a spilled handle printed only after its binding commits;
- each request recorded as `model.call.requested` revision 2, whose `adapter.kind` admits `model-aisdk`'s kind;
- the chain and the state port from the plan;
- the instruction set, compiled through the host port and committed before first use, and rebound on a resume;
- a resumed run's projection refolded from the transcript.

## The split and the decisions

- **Ruling 0:**
  - skills, MCP and trust, with D-T67-3 and `inspect`'s views, moved to a new T94k;
  - the `kernel` change takes form (b): the kernel drives the injected chain;
  - revision 2 is built by one additive `model` export, and T94d's capture member stays;
  - D-T82-4 moved whole to T94k.
- **Ruling 1** applied review round 1. It also made the spill revision firm here, and moved the strict warning and the byte scan to T94k.
- **Ruling 2:**
  - the spill revision moved on to T94e, so the `kernel` change stays whole here;
  - deliverable 6, the resumed run's refold, became the conditional plan-check cut, to T94j.
- **Ruling 3** was the revision before round 2, at T94f's close. It brought in:
  - T94f's landed `buildRun`, `headerProducers` and resumer projections;
  - T94e's landed facts;
  - `adapter.kind`, routed from T94d's worker ruling 6;
  - D-T69-5 as a note with no flip;
  - the letter map of ruling 0 for T94o, in which the closes and the docs page are T94o's and T94k's cut 1 is T94n's.

The drafter, round 1 and the first two revisions read at 99fd78f. Ruling 3 and round 2 read at e07b6a6, T94f's close (PR #126). No context read the build worktree.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (4 blocking, 9 advisory) | `7ce5f532` |
| 2 | `review-2.md` | REVISE (4 blocking, 6 advisory), all exact text | `5d7b6508` |

- **Round 2's blocking findings:**
  - **Earlier steps did not reach the model.** The transcript's model item is the recorded `response`, which T94d's recorder holds as the normalized terminal only. So the contract now asks the ADR to state how each earlier step's text, tool calls and tool results reach the body sent. Its case asserts that body as the scripted exchange received it, and its stop rule names the change this would need.
  - **The compile point.** `opened` is synchronous and swallows its fault, and a resume calls neither `opened` nor `createRun`. So the compile now runs where a refusal reaches the kernel, and a refusal after the header suspends the run. On a resume, `resumeInstructions` runs in `buildRun` or the resumer port's `finish`, and a lineage with no committed set is refused `instruction_not_bound`.
  - **D-T44-8 was orphaned.** Its last open clause is this ticket's `adapter.kind`, so it now flips here under the date rule, or carries its met-not-flipped note.
  - **The harness projection.** T87a's tooling harness keeps its empty projection, which the awaited form still accepts.
- **Round 2's advisory findings** covered:
  - D-T76-3, which takes a note here: the reference agent's `production: true` compile is T95's, so T95's note says so;
  - the host port's new reader, which sizes `sdk` `signature-changed`;
  - the T94a and T94b notes, which now redirect the docs page too;
  - the PHASE LOG line's deferrals;
  - the second conditional cut, which would take the chunk reuse and D-T44-8 with it;
  - the size: about 2,100 to 3,300 landed, so both conditional cuts are likely.
- **The coordinator applied round 2's 18 replacements word for word.** Each old string occurred exactly once, and reversing every replacement gave back the pre-round-2 files byte for byte.
- **Round 2 confirmed:**
  - the drafter's citations of ADR-305 decision 14 and ADR-304 decisions 6 to 8;
  - that widening revision 2's `adapter.kind` in place sizes `schema-changed`, a `contracts` patch in 0.x, with no digest pin broken.
- **The committed contract** is `a35ba7f2`.
- **Round 2's validator dry run** gave 0 violations and 55 warnings: the 54 accepted lines and the insert's reqindex line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 3. Round 2's changes are this record's, not the notes'.

## Disclosures

- **The round-2 reviewer's harness** saved two oversized `cat` outputs to the coordinator session's tool-results folder.
- **Every context** otherwise wrote only its allowed directories, and deleted its scratch. Both reviewers used only Bash and Read.
