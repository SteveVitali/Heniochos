# Run-time insert T94f: fresh-context review record

Recorded 2026-11-30 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095f_T94f__composed-run-resume-and-takeover.md` is the sixth of the run-time inserts that split T94 (`sdk`, `LiveCoreComposition` and the sidecar entry). Its scope is the composed run's resume:
- the takeover through T41's real resumer over the real store, with the writer's hand-over rebinding every seam the earlier inserts bind to a fresh run's writer: through `opened`, and inside T94e's `createRun` wrap (the broker's restart, the model placement's `load` and `mint`, the lazily built route and handle, and the account and its journal);
- each composed run's grant set on an additive revision of `authority.grants.bound`, and a resumed run's `RunAuthority` reopened from the ledger alone (REQ-RUN-400, read strictly);
- the run's commands under the holder generation, the taker's after a takeover, through one narrow `sandbox` change;
- the approval mediator, the revalidator and the decision contexts, T84's generation gate, the placement's reattachment, the resume projections, and the probes and usage the kernel's resume asks for.

## The split and the decisions

- **Ruling 0:**
  - a resumed run's authority is reopened by one narrow additive `authority` export, which appends nothing;
  - the approval flows moved to T94j;
  - the resumed holder generation is in scope.
- **Ruling 1** applied review round 1. It also read REQ-RUN-400 strictly: the grant set is recorded in an additive revision of `authority.grants.bound`, and the reopen folds it with the later grant records. This is a coordinator's reading the operator may override.
- **Ruling 2:**
  - strong verification (D-T89a-4) moved to T94j;
  - the record's bound is measured before its form is chosen;
  - every composed run's header moves to the revision;
  - the revision registers after T94e's.
- **Ruling 3** was the revision before round 2, at T94e's close. It added the writer's hand-over for everything T94e binds inside `createRun`, and the journal's takeover with `ResumeBinding.usage`. It also brought in what T94e left this insert, and the letter map in which T94n is the split's last insert and the shared overflow.
- **Ruling 4:**
  - The fence case on real `sandbox-exec` with its second takeover moved to T94n, kept as text marked "Moved to T94n". The leaf cases (D-T94c-1 and D-T69-5's re-executed edit) are the worker's plan-check cut, to T94n.
  - `ComposedRunRequest.placement.fence` is removed, an `sdk` pre-1.0 major the coordinator approved.
  - A resume reads no stored plan. T41's landed code check refuses a recompiled plan whose digest differs (`resume_code_mismatch`).
  - A run suspended after its header repeats admission at the hand-over, a REC.2 reading.

The drafter, round 1 and the first revisions read at 99fd78f. Rulings 3 and 4 and round 2 read at c533fba, T94e's close (PR #125). No context read the build worktree.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (3 blocking, 9 advisory, one operator point the coordinator ruled under ruling 1) | `c0cd152a` |
| 2 | `review-2.md` | REVISE (2 blocking, 8 advisory), all exact text | `afc5fc54` |

- **Round 2's blocking findings:**
  - **The hand-over ran too late.** Recovery's actions run inside T41's resumer, in `gate.recover`, before the `resumed` answer. So the port's `effects` factory now binds what recovery uses, and the `createRun` wrap's steps run on the answer, all in the composition's port, with no `kernel` change.
  - **`currentRevision` does not judge `authority.grants.bound`.** A pre-revision run is refused at resume by the reopen's own version check. Any change to `ADMISSION_SCHEMAS`' printed entry is sized by the gate, with `sdk`'s `authority` peer range following.
- **Round 2's advisory findings** covered:
  - the request member's place in the seam list;
  - the broker records of a run refused at the hand-over;
  - the restart's gap record;
  - the transcript refold's test;
  - the producers' order;
  - the record's bound and the reopen's inputs;
  - the resume function's form for T94h;
  - two record lines.
- **The coordinator applied round 2's 18 replacements word for word.** Each old string occurred exactly once, and reversing every replacement gave back the pre-round-2 files byte for byte.
- **Round 2's size finding asked for no text change.** The centre is about 1,880. Given T94c's to T94e's overruns, the reviewer expects 2,750 to 3,500 landed, with the leaf cut likely at the plan check.
- **The committed contract** is `7375be19`.
- **Round 2's validator dry run** gave 0 violations and 54 warnings: the 53 accepted lines and the insert's reqindex line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 4. Round 2's changes are this record's, not the notes'.

## Disclosures

- **A write outside the drafter's paths.** During its revision under ruling 3, the drafter redirected a `git show` to `/tmp/null` instead of `/dev/null`, creating a 113,651-byte copy of `kernel.ts` (repository code, no secret). It deleted the file at once, and the coordinator confirmed it gone.
- **The round-2 reviewer's harness** saved one oversized `cat` of `ledger-lines.md` to its own tool-results folder.
- **Every context** otherwise wrote only its allowed directories, and deleted its scratch. Both reviewers used only Bash and Read.
