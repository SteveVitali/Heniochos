# Insert T94n.7a: fresh-context review record

Recorded 2026-12-08 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_T94n.7a__intent-revision-and-answered-ids.md` covers the intent revision and the answered ids. It is the second part of the T94n split's unit 8, and the forty-first of T94's run-time inserts. Its chain row reads 95n and sits directly after T94n.7's, before T95. It takes ADR-358.

It lands:
- `effect-intended@2`, which adds to the intent a preview by content reference and the call's provider id as `surface: { toolCallId }`, never a join key (`contracts` 0.35.8);
- `effects`' revision export and `beginWithPreview`, so the decide path writes revision 2 through the run's own gate (`effects` 0.6.1);
- the resumed batch's answered ids, read from those intents and from the rejections. This retires the interim in which a restored batch answered nothing (D-T94n.2a-1);
- the fix for a landed defect: a nested call whose id repeats one the run prepared or claimed is refused `duplicate_call` before intake, so it can never continue another call's effect, concurrent calls included;
- the not-reloaded case, which shows that a grant minted before a stop is not reloaded on resume (D-T94n.4a-1, reading 2).

## How it came to be

1. **The draft.** T94n.7 was split at its two revisions (rulings 2 and 3 for T94n.7), and T94n.7a took the intent revision. A fresh drafter wrote it at T94n.5's close (68f48f9a), with stubs for T94n.5a to T94n.7. Ruling 1 for T94n.7a accepted it for review.
2. **Review round 1** read the draft at 68f48f9a, with stubs (REVISE, 2 blocking and 4 advisory). Ruling 2 for T94n.7a applied its 15 replacements word for word. It also ruled:
   - the answered id as `surface: { toolCallId }`, under REQ-RUN-200 and ADR-104;
   - a landed defect, which the coordinator confirmed in the code, is fixed here. A nested call whose id repeats a prepared call's continued that call's effect;
   - the nested rejection's `parent` is stored, so no tool-initiated call answers a batch call;
   - REQ-SEC-203 is left out.
3. **The revision.**
   - **Ruling 3** had the drafter re-anchor at T94n.7's close (cc094cfa), over the landed code of T94n.5a to T94n.7 and FIX.0.
   - **Ruling 4** accepted it for review 2. It kept the whole with no planned cut, and kept `duplicate_call` unregistered. A resumed run's credentialed MCP request stays REC.2's.
4. **Review round 2,** the final round, read the revision at cc094cfa with no stubs (REVISE, 1 blocking and 4 advisory). Ruling 5 for T94n.7a applied its 26 replacements word for word.
   - **The blocking finding:** two concurrent nested calls with one id both passed the repeated-id check, which ran before the call's first `await`. A run-local claim, taken before that `await`, closes it, with a second mutant.
   - **The advisories:** the versions name the `vocabulary-value-added` entries, AC4's helper cases get a two-call world, and the helper never throws on a record with no body.
   - **Two findings with no change:** the slot rule (an id equal to the intent's `e<n>` slot is left out of `surface`) is fail-closed and the smallest form, and no ratified requirement obliges `duplicate_call` to be registered.
5. **The insert,** on T94n.7's close (cc094cfa), the tree review 2 read.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- one drafter wrote it and revised it, in one context resumed between rounds;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 68f48f9a, with stubs | REVISE (2 blocking, 4 advisory) | `bf86f66c` |
| 2 | `review-2.md` | cc094cfa | REVISE (1 blocking, 4 advisory) | `ed2c53e0` |

**Applying the rounds.** Each round's replacements were applied word for word. Each old string occurred exactly once. Reversing all of a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 616 lines at the earlier prices and about 1,725 at 2.8 times. The checkpoint is about 244 (683 at 2.8 times), stopping past about 693. There is no planned cut. If a PLAN-CHECK needs a move, the not-reloaded case is the coordinator's named candidate.

## The coordinator's edits

These were not reviewed by a later round. Each is the coordinator's, recorded here:
- **Rulings 1 to 4, between the rounds.** They set the scope and the size at the start, the forms of ruling 2's points 4 to 7, the re-anchor, and the dispositions of ruling 4. The reviewers read the results of each.
- **The size,** re-confirmed in ruling 5 at about 1,725 at 2.8 times, with no planned cut.
- **At the insert:** the Plan extensions line names ruling 5 for T94n.7a. No contract text is changed.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as final.

## Disclosures

- **Git commands.** These were checked from the three contexts' transcripts:
  - **the drafter** ran only `show`, `ls-tree`, `grep` and `archive`, at 68f48f9a and cc094cfa;
  - **the reviewers** ran only those commands, review 1 at 68f48f9a and review 2 at cc094cfa;
  - no context ran a command in the build worktree.
- **The drafter's comparison reads.** In the revision, after ruling 3 named cc094cfa as the only commit to read at, the drafter read four files at 68f48f9a, read-only, to compare them for the re-anchor. The drafts cite cc094cfa throughout, and review 2 checked every anchor there.
- **The reviewer's follow-up.** After its report, the coordinator asked review 2's reviewer one read-only question outside this ticket's scope: whether a live batch can carry two model-proposed calls with one id. It answered from cc094cfa alone. The answer is recorded in ruling 5, point 7, and changes nothing here.
- **Temp files.** Each validator run put a `mktemp` shim first on PATH in its own scratch directory.
- **Writes.** Both reviewers wrote only their own scratch directories, and deleted them. The drafter wrote only its working files and its own scratch directory.
