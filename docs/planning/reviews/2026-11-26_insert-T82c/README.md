# Run-time insert T82c: fresh-context review record

Recorded 2026-11-26 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/083c_T82c__tools-mcp-kit-and-packed-loop.md` splits T82a (itself a split of T82) at its contract's fallback seam.

## The split

T82a's worker returned a plan check before it wrote any code. It sized the contract at about 1,860 changed lines raw, over the 800-line budget read at 1.75× (about 1,400). Its findings F1 to F3 were about the kit.
- **The coordinator's worker ruling 1 for T82a** (`2026-11-26-T82a-worker-ruling-1.txt`) accepted the cut:
  - T82a keeps D1 to D3: the backend session, the core's pass-through and the real-sandbox test.
  - T82c takes D4 to D6: the `tools-mcp` kit, krn-221 running every member kit of a part, and the packed install and loop. It also takes AC4 to AC6, AC9's CI-11a row, AC10's kit, krn-221, offline-form and last points, and REQ-KRN-405 whole.
- **Ruling 0 for T82c** settled the drafter's points:
  - F1 option (b), a testkit exception for Node's own ESM loader frames only, held by tests both ways, with testkit at 0.11.0 after T82b's 0.10.0;
  - top-level seams;
  - F2 and F3 as drafted;
  - a budget of 700;
  - the notes;
  - D-T82-5's flip rule;
  - the commit point.
- **Rulings 1 and 2 for T82c** applied review rounds 1 and 2. Round 1 narrowed the exception to immediate callers under `node:internal/modules/esm/`, and made the preload a connect whose start is refused.

The drafter read at 2ac506f, the T82a insert on T82's close. The reviewers read at 2ac506f, with T82b's draft. The last validator run read 735856d, the T82b insert on T82a's close. No context read the build worktree.

The rulings are gitignored work files, cited by name and SHA256 in the contract.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (2 blocking, 5 advisory, plus ruling 0's lines) | `14ef8304` |
| 2 | `review-2.md` | CLEAN (8 advisory) | `423642cb` |

- **Round 2's findings 1 to 6 and 8** each gave exact text. The drafter applied them word for word, placing finding 5's hint in Notes, as notes.md records. Finding 7, the joint-commit case, did not arise: T82b was committed on its own.
- **The coordinator checked the edits with a word diff** against a snapshot taken before that round.
- **One factual correction by the coordinator** in the D-T82-5 note: "T82a's close sets this row PARTIAL" became "T82a's close kept this row OPEN, with a dated note giving its evidence", as T82a's landed DEFERRALS row reads.
- **The committed contract** is `f97a32d9`.
- **Each validator dry run** gave 0 violations, the 28 accepted warnings and exactly the one reqindex line this insert adds.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning. Its Revision 2 and Revision 3 sections map rounds 1 and 2.

## Disclosures

- **The drafter's first run** was cut by a transient API connection outage at about 20:21Z on 2026-11-26, before it had written any output. It was resumed from its own transcript.
- **Every reviewer** wrote only the allowed scratch copy and deleted it. They ran read-only greps over the two Node binaries to read Node's embedded loader source.
- **The drafter** wrote only in its insert directory and its own scratch directory, which it deleted.
