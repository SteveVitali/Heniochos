# Run-time insert T89a: fresh-context review record

Recorded 2026-11-27 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/090a_T89a__protected-oracle-custody-and-docs-page.md` splits T89 (verification integrity and the verify kit) at the isolation-and-custody seam.

## The split

T89's worker returned a plan check before it wrote any code. It sized the contract at about 2,410 changed lines raw, over the 900-line budget read at 1.75× (about 1,575).

**The coordinator's ruling 1 for T89** accepted the plan check's cut, which left about 1,330 raw.
- **T89 keeps** the parts `verify` enforces itself: durable attempts, holds until resolution, no critic satisfying a principal action, the positive, negative, stale and semantic-output controls with finite recovery, and the kit.
- **T89a takes** the parts that rely on other parts' real enforcement through injected seams: the protected oracle and its tamper case, verification content custody, the tampered-evidence and outside-the-executor controls, the kit's protected cases, and the docs page. It also takes REQ-KRN-629 whole, with the parts of REQ-KRN-628 and -632.

**The insert's rulings:**
- **Ruling 0 for T89a** settled the drafter's six points:
  - Custody is read on REQ-KRN-629's own words. "Separate custody" is the separately injected custody port, and "current scoped access" is the run's erasure scope at C0. No `ledger` change is made. "Its own custody scope" was only T89's paraphrase.
  - Strong verification is opt-in. T100's tamper-case fixture declares the protected entries, and T94's composition binds the protection seam, through one binding row.
  - The leg rows: REQ-KRN-628 names both parts, and REQ-KRN-632 names only T89a's part, beside D-T89-4.
  - `oracle_unprotected` is accepted as the new not-run code.
  - The erasure clause runs over the real keystore with T83's eraser. A fallback to the test keystore is allowed only with an OPEN FINDING, a D-T89a row and a statement in the return.
  - T90 gets no note, and D-T79-4 gets the coordinator's note at insert.
- **Ruling 1 for T89a** applied review round 1. It moved the reading point to T89's close and ADR-285's landed names. It preferred recording the subject's refused edit through a real effect gate's settle, and asked for a fresh size estimate.

T89 landed (1500871, PR #109) while the drafter was writing its first draft. The drafter read at 61cd8e8, T88's close. Round 1, the revision and round 2 read at 1500871. No context read the build worktree.

The rulings are gitignored work files, cited by name and SHA256 in the contract and the notes.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (5 blocking, 6 advisory) | `b85e1792` |
| 2 | `review-2.md` | REVISE (2 blocking, 5 advisory), all exact text | `47e8e926` |

- **Round 1's two substantive findings:**
  - growing `ORACLE_CONTROLS` would have broken T89's controls case;
  - the after-the-attempt tamper reading clashed with T87's stale-evidence rule and T89's hold rule.
- **Round 2's findings** each gave exact text: 12 replacements, nine in the contract and three in the drafted ledger lines. The two blocking ones:
  - the fewest edits to T89's files that the new controls need: `world`'s handling of the new options, and the frozen `ORACLE_CONTROLS` list;
  - one code for a changed digest, `evidence_tampered`, never `oracle_unprotected`.
- **The coordinator applied all 12 word for word.** Each old string occurred exactly once. Reversing every replacement gave back the pre-round-2 files byte for byte.
- **The committed contract** is `dbbd4ebb`.
- **Round 2's validator dry run** gave 0 violations and 41 warnings: the 38 accepted plus exactly this insert's three reqindex lines.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 1. Round 2's changes are this record's, not the notes'.

## Disclosures

- **The drafter** wrote a manifest copy to the session scratchpad root, and moved it into its own scratch directory in the same command. Its later revision wrote nothing to the scratchpad root.
- **Round 2's reviewer** ran `git init` and a commit inside its own scratch copy, with HOME pointed there, for the staged validator run and a probe of D-T89-8's date rule. It deleted that copy.
- **Every context** otherwise wrote only its allowed directories, and deleted its scratch.
