# Run-time insert T94c: fresh-context review record

Recorded 2026-11-30 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095c_T94c__composed-run-start-and-admission.md` is the third of the run-time inserts that split T94 (`sdk`, `LiveCoreComposition` and the sidecar entry). Its scope is the composed coding run's start, up to the command path:
- `context/compact@1`'s strategy filler, admitted through compose by a `SlotContract` member (D-T94-4), with `contracts` at 0.35.0 by the operator's answer;
- the run started from `sdk` over `createLiveCoreComposition`;
- the composed components' instance producers;
- the admission through `createAuthority`, with the definition's mode as its selection;
- the sandbox recorder and the materialise hook;
- the completion gate's validator;
- the imported-secret refusal.

## The split and the decisions

- **Rulings 1 and 2 for T94** made the split, and gave this insert the composed run's start and the instance producers. The routing of D-T94-4 added the compaction filler.
- **The operator's answer** (operator decisions addendum 19, item 27: "SlotContract member, 0.35.0 (Recommended)") settled D-T94-4's form.
- **T94c's rulings:**
  - **Ruling 0** cut the drafted scope, about 3,600 lines raw, in three. The tools plane went to T94d and spend and secrets to T94e, and the later inserts were re-lettered T94f to T94i.
  - **Ruling 1** applied review round 1. It moved D-T56-5's selection clause in, sent the admission bound and the tariff to T94e, set the cut order, and read `heniochos/slot-contract@1` as edited in place.
  - **Ruling 2** was the revision before round 2. It moved the reading point to T94b's close, and brought in T94a's and T94b's landed names and the host-held filler stand-ins. It also brought in the findings later inserts' reviews made in this draft: T94j's run-time gates, D-T89a-4 for T94f, T94b's untaken cuts, and T94b's model URL fix.

The drafter read at e97e058, T94's close. Round 1 and the first revision read at 7671cd4, T94a's insert commit. The second revision and round 2 read at 0d25cef, T94b's close (PR #122). No context read the build worktree.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (7 blocking, 11 advisory) | `1ed12fbb` |
| 2 | `review-2.md` | REVISE (4 blocking, 8 advisory), all exact text | `465cf55e` |

- **Round 2's blocking findings:**
  - The operator-decisions file was pinned by a hash, which an append-only file outgrows. It is now cited by its addendum.
  - Authority calls the backend factory before the run's `RunAuthority` exists. So the sandbox's authorization guard defers to the decision point once it is taken.
  - The `sdk` suite's stand-in replaces only the macOS provider and keeps the real sandbox core. One case calls the real `sandbox(request)` off macOS.
  - The sandbox recorder and the fence recorder switch to the handed writer while the completion section is open.
- **The coordinator applied round 2's 15 replacements word for word.** Each old string occurred exactly once. Reversing every replacement gave back the pre-round-2 files byte for byte.
- **Round 2's size finding asked for no change.** The centre is about 1,895 lines after round 2, against a read budget of about 1,750. Both cuts stay ready, in ruling 1's order, for this ticket's own plan check: first the real-`sandbox-exec` case, then the decision point, both to T94d.
- **The committed contract** is `0bda9452`.
- **Round 2's validator dry run** gave 0 violations and 51 warnings: the 50 accepted lines, plus the insert's reqindex line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its second revision under ruling 2. Round 2's changes are this record's, not the notes'.

## Disclosures

- **Every context** wrote only its allowed directories, and deleted its scratch. Both reviewers used only Bash and Read.
- **The drafter's provisional `sandbox(request)` reading** is replaced by round 2's finding 3. The coordinator had accepted it provisionally, pending that review.
- **One read beyond the named addendum.** To find addendum 19, round 2's reviewer printed the first 120 characters of each heading line in the operator-decisions file. That file is a gitignored work file, not a confidential one.
