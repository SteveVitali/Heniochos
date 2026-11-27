# Run-time insert T85a: fresh-context review record

Recorded 2026-11-27 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/086a_T85a__deployment-kit-docs-and-transcript-template.md` splits T85 (C0 local deployment validation) at the core and kit seam.

## The split

T85's worker returned a plan check before it wrote any code. It sized the contract at about 1,560 changed lines raw, over the 650-line budget read at 1.75× (about 1,140).

**The coordinator's ruling 1 for T85** accepted the plan check's cut (b):
- T85 keeps the package, `validate`, the supervisor and the layout, with AC1 to AC3 and AC7, and writes its fakes kit-ready.
- T85a takes deliverable 4: the kit, its packed-tarball S2, the docs page and the topology-transcript template. It also takes AC4 and AC5, AC6's row for REQ-PLAT-325's CI-11a kit stage, REQ-PLAT-324 whole, and the example question.
- `deployment` is `standalone`, not `standalone-required`, so arch-901 asks no kit of it before T85a.
- **Correction:** ruling 1 also said T85's AC6 holds a REQ-PLAT-324 row. It doesn't; that requirement's `release-gate` report is T85's AC5. Review round 2 found the error, and the contract carries the correction. T85's landed PR body repeats the wrong phrase, and stays as landed.

**The insert's rulings:**
- **Ruling 0 for T85a** settled the drafter's points:
  - S4 is added, so the `platform` part can read passed in krn-221 at T106 (D-T19-2);
  - the indexed example is kept;
  - the template's path is accepted.
- **Ruling 1 for T85a** applied review round 1:
  - the S4 rule and its ignore-key test;
  - the host-safety scan over a fresh environment;
  - `examples/platform/local.ts`;
  - a budget of 600, read at up to 1.75× (about 1,050);
  - D-T85-3 for the real-home binding;
  - T85's landed fakes.
- **Ruling 2 for T85a** applied review round 2's exact text.

T85 landed (a09ec62, PR #103) between the two review rounds. The drafter and round 1 read at d57f0ea, T84's close. The revision and round 2 read at a09ec62. No context read the build worktree.

The rulings are gitignored work files, cited by name and SHA256 in the contract.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (2 blocking, 7 advisory, plus ruling 0's lines) | `735f6dbb` |
| 2 | `review-2.md` | REVISE (1 blocking, 5 advisory), all exact text | `580f998b` |

- **Round 2's findings** each gave exact text. The drafter applied all six word for word, placing the one new sentence that named no line, as notes.md records.
- **The coordinator checked the edits with a word diff** against a snapshot taken before that round, and committed on it.
- **The committed contract** is `3bd23343`.
- **The last validator dry run** gave 0 violations and 31 warnings: the 29 accepted plus exactly this insert's two reqindex lines.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning. Its Revision 2 and Revision 3 sections map rounds 1 and 2.

## Disclosures

- **Round 2's reviewer** wrote a one-line note, holding its scratch copy's path, to the session scratchpad root by mistake, and deleted it within the minute. The coordinator confirmed it was gone.
- **Every reviewer** otherwise wrote only the allowed scratch copy, and deleted it.
- **The drafter** wrote only in its insert directory and its own scratch directory, which it deleted.
