# Insert T99a: fresh-context review record

Recorded 2026-12-12 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/100b_T99a__nft1-driver-and-caps.md`, the first of T99's two run-time inserts by the coordinator's ruling 1 for T99. It takes:
- **NFT-1:** the per-step driver. It is a 200-step scripted coding run on the reference agent's composed world over SQLite, five measured runs after a warm-up run, recorded on T20's timing record and run once from a gated case on Node v26.
- **NFT-6:** the past-cap cases (the engine's three run pages, the ledger's write group, the release chunk count, and the broker's batch under fake timers), and a report line for every C0 queue or page.

**Its place:** chain row 100b, after FIX.5 and before T100, inserted on FIX.5's close (1ffdac80, PR #191). T99b (row 100c: NFT-3 and NFT-4) follows at T99a's close.

**Its ADR:** ADR-389.

**No package source or version moves.** Its code is test code only:
- the driver, the builder and their support in `reference-agent`'s `test/`;
- past-cap cases in `kernel`'s, `ledger`'s, `authority`'s and `egress`'s tests;
- two dated reports under `docs/build/reports/`.

## How it came to be

1. **T99's plan check** priced the whole at about 3,030 at 3.4 times against about 1,225. Ruling 1 for T99 cut it at the producer/consumer seam:
   - T99 kept the report and its judgement;
   - T99a took NFT-1 and NFT-6;
   - T99b took NFT-3 and NFT-4.
2. **The draft,** by a fresh drafter at FIX.4's close (697a65ea), while T99 was being built, covered both inserts.
3. **Review round 1** read both drafts at 697a65ea: REVISE, 8 blocking findings and 7 advisory, with 24 replacements.
   - **Its main fixes:**
     - the 200-step run on the host clock, since the stepped test clock spends the turn's wall budget first;
     - the broker batch under fake timers;
     - the presentation buffer and the sandbox output cap added to the census;
     - memory figures quoted only inside their envelope.
   - **Ruling 1 for the T99 split** accepted it in full, and added four replacements:
     - C1: NFT-1 is one condition and one line per run, judged by T99's `judgeNft` unchanged, met only when every run is met;
     - C2 and C3: the sandbox output cap is a reading for REC.2;
     - C4: wording.
   - **The same ruling settled the Node line.** New figures are measured on v26; landed v24 records are quoted in their envelope.
4. **T99 landed** (PR #190), then **FIX.5** (PR #191). The drafter re-anchored T99a at FIX.5's close.
   - **What it settled against T99 as built:** the warm-up layout, several lines on one target, the builder, the report path, and testkit unmoved.
   - **Three substantive changes, forced by T99's code:**
     - NFT-6's lines in T99's line form outside `judgeNft`, which judges only timings;
     - measured lines only where a case overflows five times;
     - a reading of the operations-page target.
5. **Review round 2** read the re-anchor at 1ffdac80: REVISE, 4 blocking findings and 7 advisory, with 27 replacements.
   - **The operations-page target has no C0 surface.** `operations.*` is C1 in the spec's method inventory, and no package lists operations, so its line is not-run `skipped`.
   - **Every C0 queue or page gets a line,** measured or not-run, so NFT-6's claim is never met on a partial census.
   - **The NFT-6 verdict** comes from one builder function, with its own case and mutant.
   - **Ruling 2 for the split** accepted it in full.
6. **The insert,** on FIX.5's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3): a fresh drafter wrote and re-anchored it, and two read-only reviewers, each in a fresh context, reviewed it for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | text reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 697a65ea | REVISE (8 blocking, 7 advisory; T99a and T99b) | `8ef316ff` (T99a draft 1) |
| 2 | `review-2.md` | 1ffdac80 | REVISE (4 blocking, 7 advisory) | `45a22d72` (T99a rev-2) |

**The review's validator run** gave 0 violations, the 134 accepted warnings and T99a's two reqindex lines (REQ-ARCH-909 and REQ-ARCH-911, indexed to T99). The filled PHASE LOG line is 1,541 bytes.

**The size**, priced at 3.4 times raw with 2.9 times beside it, against the read budget of about 1,225. A measured line count is never multiplied by the factor.
- **T99a:** about 360 raw: about 1,224 at 3.4 times, 1,044 at 2.9, and about 902 at the measured rates by file class.
- **The checkpoint** falls after the driver, with a stop past about 596 measured lines. The named cut there is the past-cap cases.

## The coordinator's edits

- **Review 1's replacements** and C1 to C4, applied before the re-anchor (ruling 1 for the split).
- **Review 2's 27 replacements,** applied after it (ruling 2 for the split).
- **At the insert:** D-T99-5 takes the coordinator's note, in its last cell with the full stamp, since the row already holds the insert's date.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts. Round 1 also reviewed T99b's draft.
- `ruling-1.txt` and `ruling-2.txt` are the coordinator's rulings for the split, byte-exact. Ruling 1 for T99 is cited by path and SHA256.
- `notes.md` is the drafter's reasoning for both inserts. Its T99a section lists the re-anchor's changes. Where it differs from the contract or the ledger lines, those govern.

## Disclosures

- **The drafter** read at 697a65ea and 1ffdac80 with `git show`, `ls-tree`, a path-limited `grep`, `archive` and the allowed `diff` forms. It wrote only its files in its output directories, plus its own scratch directory, which it deleted.
- **The reviewers** read in the same read-only forms, at 697a65ea and 1ffdac80 respectively. Each wrote only in its own scratch directory, which it deleted.
  - **Review 2's one read at another commit:** a single `git show` of one file at 697a65ea, used only to confirm an anchor's shift. It is disclosed in its report and noted in ruling 2.
- **None** ran a test, an install, a build or a network call.
