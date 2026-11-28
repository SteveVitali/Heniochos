# Run-time insert T93a: fresh-context review record

Recorded 2026-11-28 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/094a_T93a__verification-binding-and-sdk-docs.md` splits T93 (the default coding definition data) at the consumer seam.

## The split

T93's worker returned a plan check before it wrote any code. It sized the contract at about 1,395 changed lines raw, over the 650-line budget read at 1.75× (about 1,140).

**The coordinator's ruling 1 for T93** took the plan check's cut, which left about 885 raw.
- **T93 keeps** the `sdk` package, the definition data with its debt records and the A1 and A3 overlays, zero spawns, and the sandbox and reviewer defaults.
- **T93a takes** the verification binding and the `sdk` docs section, with REQ-DX-303 whole and REQ-DX-305's docs clause as a part.
- The ruling accepted four readings for T93's ADR:
  - A2 is C1, handed off as D-T93-4;
  - U2's two compaction values are cited to U2:169;
  - the test argv sits in the oracle identity;
  - `sdk` is pending in krn-224.

**The insert's rulings:**
- **Ruling 0 for T93a** settled the drafter's points:
  - the refusal is at compile;
  - the conversation definition binds no gate;
  - the budget;
  - the stop rule on `sdk`'s edges;
  - A2 in T94's note;
  - the placeholders.
- **Ruling 1 for T93a** applied review round 1:
  - It moved the reading point to T93's close (17f9720, PR #117).
  - It took U2:154's policies as data cited to U2:154.
  - It dropped one tooling run that the kernel's own test already holds.
  - It set the budget at 650, read at about 1,140.

The drafter read at 53ef962, T92a's close. Round 1, the revision and round 2 read at 17f9720. No context read the build worktree.

The rulings are gitignored work files, cited by name and SHA256 in the contract and the notes.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (4 blocking, 6 advisory) | `ca9f0b33` |
| 2 | `review-2.md` | REVISE (2 blocking, 4 advisory), all exact text | `d81bd6aa` |

- **Round 1's blocking findings:**
  - the validator's binding was not readable at compile;
  - the policies had no source;
  - ADR-293's `verify.stopOn` seam was unused;
  - the `sdk` package test could not reach the kernel.
- **Round 2's blocking findings:**
  - a verified definition with its contract set to `unverified` could run unverified, so the pairing function now refuses that variant;
  - the conversation definition kept `verify-retry`'s control component, so it now rebinds it to `tool-loop`, as A3 does.
- **The coordinator applied round 2's 12 replacements word for word.** Each old string occurred exactly once. The coordinator also applied the review's own exact text for one choice it left open: a hand-off row for T95 and T96, covering U2:154's onboarding and the headless refusal. Reversing every replacement gave back the pre-round-2 files byte for byte.
- **The committed contract** is `aa578491`.
- **Round 2's validator dry run** gave 0 violations and 48 warnings: the 46 accepted plus exactly this insert's two reqindex lines.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 1. Round 2's changes are this record's, not the notes'.

## Disclosures

- **Round 1's reviewer** wrote one transient file to the session scratchpad root through a `git show` redirect, and deleted it in the same command. The coordinator confirmed it was gone.
- **Every context** otherwise wrote only its allowed directories, and deleted its scratch.
