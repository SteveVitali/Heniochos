# Insert T99b: fresh-context review record

Recorded 2026-12-13 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/100c_T99b__cold-start-and-memory.md`, the second and last of T99's two run-time inserts by the coordinator's ruling 1 for T99. It takes:
- **NFT-3:** cold start to Engine ready, warm, on the C0 composition built from the packed artifacts. One fresh offline process per sample, N = 20 after at least 3 warm-ups, recorded on T20's timing record. The cold-cache condition is not-run, since it needs a privileged purge.
- **NFT-4:** resident memory per role at idle (the kernel process and the custody child). The 200-step line is not-run, and quotes T99a's worker figure inside ADR-389's envelope.

**Its place:** chain row 100c, after T99a and before T100, inserted on T99a's close (5108afc2, PR #192).

**Its ADR:** ADR-390.

**No package source or version moves.** Its code is test code in `reference-agent` only:
- the packed box, moved into a shared support module;
- the start fixture and the driver;
- the NFT-3/4 lines in T99a's builder, `nft-lines.ts`;
- two dated reports under `docs/build/reports/`.

**FIX.6 follows it.** This commit also places the LEDGER's `OPEN FINDINGS` line for NFT-1's growth, which the coordinator's ruling 1 on that finding routes to FIX.6 (row 100d, after this insert) and to REC.2.

## How it came to be

1. **T99's plan check** priced the whole at about 3,030 at 3.4 times against about 1,225. Ruling 1 for T99 cut it at the producer/consumer seam:
   - T99 kept the report and its judgement;
   - T99a took NFT-1 and NFT-6;
   - T99b took NFT-3 and NFT-4.
2. **The draft,** by a fresh drafter at FIX.4's close (697a65ea), while T99 was being built, covered both inserts.
3. **Review round 1** read both drafts at 697a65ea: REVISE, 8 blocking findings and 7 advisory, with 24 replacements. Ruling 1 for the T99 split accepted it in full, with four coordinator replacements.
4. **T99 landed** (PR #190), then **FIX.5** (PR #191), then **T99a** (PR #192), after its own round 2 and ruling 2 for the split.
5. **The drafter re-anchored T99b** at T99a's close (rev-4).
   - **What it settled:**
     - the builder extended with `--insert T99b`;
     - D-T99-5's flip;
     - ADR-390;
     - testkit unmoved.
   - **Three substantive changes, forced by T99's code:**
     - NFT-4's measured lines in T99's line form from one function;
     - the 200-step line's sample count;
     - AC3's verdict.
6. **Review round 2** read rev-4 at 5108afc2: REVISE, 2 blocking findings and 7 advisory, with 26 replacements.
   - **The 200-step line becomes not-run `blocked`.** T99a's figure is one world's vitest worker, read at every mark. It is neither X3's N ≥ 5 runs nor the kernel process.
   - **The same-day date rule** for D-T99-5's flip was corrected.
   - **Its advisory fixes:**
     - nearest rank and phase for the NFT-4 lines;
     - a warm-start check;
     - the sidecar's reaping;
     - the record's slots and units;
     - the warm line's envelope.
   - **Ruling 3 for the split** accepted it in full.
7. **The insert,** on T99a's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3): a fresh drafter wrote and re-anchored it, and two read-only reviewers, each in a fresh context, reviewed it for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | text reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 697a65ea | REVISE (8 blocking, 7 advisory; T99a and T99b) | `0059b187` (T99b draft 1) |
| 2 | `review-2.md` | 5108afc2 | REVISE (2 blocking, 7 advisory) | `bff4f726` (T99b rev-4) |

**The review's validator run** gave 0 violations, the 136 accepted warnings and T99b's one reqindex line (REQ-ARCH-910, indexed to T99). The filled PHASE LOG line is 1,462 bytes.

**The size**, priced at 3.4 times raw with 2.9 times beside it, against the read budget of about 1,225. A measured line count is never multiplied by the factor.
- **T99b:** about 320 raw: about 1,088 at 3.4 times, 930 at 2.9, and about 853 at the measured rates by file class.
- **The checkpoint** falls after NFT-3's driver, with a stop past about 800 measured lines. The named cut is NFT-4's custody-child line.

## The coordinator's edits

- **Review 1's replacements** and the coordinator's four, applied before the re-anchor (ruling 1 for the split).
- **Review 2's 26 replacements,** applied after it (ruling 3 for the split).
- **At the insert:**
  - D-T99-5 takes the coordinator's note in its last cell, dated by the date rule;
  - the LEDGER takes the `OPEN FINDINGS` line for NFT-1's growth (ruling 1 on the NFT-1 finding, point 7).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts. Round 1 also reviewed T99a's draft.
- `ruling-1.txt` and `ruling-3.txt` are the coordinator's rulings for the split, byte-exact. Ruling 2 for the split (T99a's round 2, `2026-12-12-T99a-ruling-2.txt`, SHA256 ee8c61b0c814fefcc3da763653a65ecdba7c32b02087851270292155cf80b698) is in T99a's record, `docs/planning/reviews/2026-12-12_insert-T99a/ruling-2.txt`. Ruling 1 for T99 and ruling 1 on the NFT-1 finding are cited by path and SHA256 in the contract and the LEDGER.
- `notes.md` is the drafter's reasoning for both inserts. Its T99b sections list the re-anchor's changes. Where it differs from the contract or the ledger lines, those govern.

## Disclosures

- **The drafter** read at 697a65ea, 1ffdac80 and 5108afc2 with `git show`, `ls-tree`, a path-limited `grep`, `archive` and the allowed `diff` forms. It wrote only its files in its output directories, plus its own scratch directory, which it deleted.
- **The reviewers** read in the same read-only forms, at 697a65ea and 5108afc2 respectively. Each wrote only in its own scratch directory, which it deleted.
- **None** ran a test, an install, a build or a network call.
