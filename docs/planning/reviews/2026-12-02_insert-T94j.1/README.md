# Run-time insert T94j.1: fresh-context review record

Recorded 2026-12-02 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095j_T94j.1__broker-run-time-gates.md` is the broker's run-time gates on the composed run, the twelfth of T94's run-time inserts. Its chain row reads 95j and sits directly after T94j's 95j row.

Its scope:
- the broker's decider on every composed run, bound late on each run's broker connection;
- an egress ask answered by T94j's approval flows, through `egress`' one additive effect builder, with this ticket's own call of stage B on its approved answer;
- `load` and `mint` at each tool dispatch, and `revoke` at its settle;
- the reflection revocation;
- the decider's binding at a resumed run's restart;
- the refusal count's reading.

## The split and the decisions

- **How it arose.** T94j's worker sized T94j at about 2,735 raw. The coordinator's worker ruling 1 for T94j cut it at its contract's own seam. T94j kept the approval flows and landed (PR #131). This insert took the broker's gates and strong verification. Worker ruling 2 for T94j moved deliverable 11's broker half and the third-refusal cases here too.
- **Ruling 0** answered the drafter's nine points:
  - the restart and the third-refusal cases come here;
  - the REC.2 readings go as a note on T94j's REC.2 row;
  - the two plan-check cuts go to T94o;
  - the late-bound decider is accepted;
  - the composed-resume egress case goes to T94n with D-T94f-2.
- **Ruling 1** applied review round 1. It added this ticket's own `continue` for an egress approval, since the kernel waits only on a tool call's ask, and stated a command's credentials and the refusal count per dispatch.
- **Ruling 2** was the revision before round 2, at T94j's close (a3d72e2):
  - it named T94j's landed forms (ADR-316, ADR-317);
  - it routed the restart's dispatch case to T94n on D-T94j-1 (F6);
  - it took the first plan-check cut at the insert. At the band's middle the draft was over the read budget, and T94j had landed 45% over its figure after its own cut. **So strong verification moved on to T94o**, the split's last insert, and the file was renamed from `…broker-gates-and-strong-verification.md`.

The drafter and round 1 read at 3f24ad2, T94j's insert commit. Ruling 2's revision and round 2 read at a3d72e2, T94j's close. No context read the build worktree.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (2 blocking, 7 advisory) | `d8391322` |
| 2 | `review-2.md` | REVISE (1 blocking, 5 advisory), all exact text | `a1dee9f8` |

- **Round 2's blocking finding:** the restart binding is testable here without a command or a re-attach. A resumed run's broker decides a miss through the taken-over writer before its 403, and a start-only mutant fails. Only the dispatch case waits for T94n.
- **Round 2's advisory findings** covered:
  - T94j's landed size, 2,197 lines without the generated API reports;
  - what a skipped `revoke` does;
  - how far an egress grant's push reaches, for the ADR and REC.2;
  - the rebuild reading the request's `preview`, and the host-safety clause on real `sandbox-exec`;
  - the seams in the T94k and T94n drafts.
- **The coordinator applied round 2's 20 replacements word for word.** Each old string occurred exactly once, and reversing every replacement gave back the pre-round-2 files byte for byte.
- **The committed contract** is `d4ca1d55`: the reviewed text `8881359e` with its one `<date>` placeholder, the date of T94j's contract note, filled at commit.
- **Round 2's validator dry run** gave 0 violations and 60 warnings: the 59 accepted lines and the insert's reqindex line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 2. Its § 12, "For T94o: strong verification", is carried into T94o's drafting. Round 2's changes are this record's, not the notes'.

## Disclosures

- **The validator's two bare `mktemp` calls** (`check-build-memory.sh:202, :204`) ignore TMPDIR on this host. The drafter and both reviewers put a `mktemp` shim first on PATH in their own scratch directories, so every temp file stayed there.
- **One stray write.** During ruling 2's revision, the drafter's `cp` briefly wrote one copy of its own draft to the scratchpad's root. It moved the file into its own scratch directory within the same minute, and deleted it with that directory.
- **The harness saved oversized output** from the drafter and each reviewer to the coordinator session's tool-results folder.
- **Every context** otherwise wrote only its allowed directories, and deleted its scratch.
