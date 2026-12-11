# Insert T97a: fresh-context review record

Recorded 2026-12-11 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/098a_T97a__s1-probes-and-nft5.md`: the S1 probes on the composed build, the NFT-5 record and the sandbox kit's S6 hook.
- **What it is:** the first of T97's four run-time inserts. T97 (compute conformance and the egress kit) passed its read budget at its plan check, and the coordinator's ruling 1 for T97 kept at T97 the `egress` kit with its example and docs page and the sandbox kit's S2–S4 over the macOS backend (ADR-379, PR #182). It moved the rest to inserts:
  - **T97a, the S1 probes** (this insert): the five S1 probes on the composition's own per-run macOS sandbox, the start-up overhead as NFT-5's record for T99, and the sandbox kit's S6 hook;
  - **T97b, the broker probe set** (chain row 98b);
  - **T97c, the census scanner** (98c), and **T97c.1, the census run** (98c after T97c, owning SD-103).
- **Its place:** chain row 98a, directly after T97 and before T98. It is inserted on T97's close (84c5065b, PR #182).
- **Its ADR:** ADR-380.

**What it lands** (tests, a script and a report only; no package source):
- **The five probes,** in the one real-backend file of ADR-345: write inside, write outside, proxied egress denied, proxied egress allowed, and the direct bypass denied. Each passes with its working control and its allowed counterpart.
- **The route hand-over:** at C0 no route reaches a sandboxed command's environment, so each case's wrap hands the minted route over, test-only. The LEDGER's OPEN FINDING of this insert records the gap for the coordinator's ruling before T102.
- **The NFT-5 record:** per-spawn start-up overhead at N ≥ 20 on T20's timing record, committed as `docs/build/reports/T97a-nft5-macos.json` for T99, with its load and swap and no verdict.
- **The S6 hook:** `SANDBOX_LIVE` as the sandbox kit's `live`, with a live-leg case in its test. krn-221 still runs the kit with no live leg; S6's run on LV-03 is T102's.

**Versions:** no package moves, and no lockfile line.

## How it came to be

1. **The cut.** T97's plan check priced it at about 1,633 raw against a read budget of about 1,660. Ruling 1 for T97 cut it and moved the rest to three inserts.
2. **The draft.** A fresh drafter wrote all three contracts at T96c's close (810591cb) while T97 built, against T97's plan check and ruling 1.
3. **Round 1** read the drafts at 810591cb (`review-1.md`). It returned REVISE, with 7 blocking findings, 3 advisory and 37 replacements. The findings covered:
   - the route hand-off finding and T104's note;
   - `real()`'s options;
   - deny probes on a loopback address literal;
   - probe 3's `default_deny`;
   - NFT-5's durability;
   - the script's imports;
   - T97c's tooling import form.

   **Rulings 1 and 2 for the split** settled the drafter's points and applied the 37 replacements:
   - the route hand-off as an OPEN FINDING;
   - T97c split into T97c and T97c.1;
   - a REC.2 row for the census's readings;
   - NFT-5's qualification in T99's note.
4. **Revision 1.** The drafter split T97c into the census scanner and the census run.
5. **T97 landed** as PR #182: 841 lines measured, against about 383 raw (about 2.2 times).
6. **The re-anchor.** The drafter re-anchored this contract at T97's close: 19 anchors, 4 names, 22 records and 4 substantive changes.
   - **Accepted:** the S6 proxy answers from its own script; the live-leg case runs at every gate; `live.ts` passes krn-221's checks.
   - **Replaced:** the re-price. The drafter priced the probes and the record at T96c's case rate (about 9.9 times) and asked for a cut before the insert. **Ruling 3 for the split** kept the 3.4-times price instead, about 1,360. T97 ran at about 2.2 times, and the landed tickets closest to this one ran at about 1.13 to 2.35 times. The checkpoint after the probes, at about 750, guards a T96c-like rate. The coordinator applied the price as rev-4.
7. **Round 2** read rev-4 at 84c5065b (`review-2.md`). It covered this contract in full, the T97c/T97c.1 split in full, and T97b for consistency. It returned REVISE, with 2 blocking findings, 5 advisory and 12 replacements.
   - **The blocking findings:** ADR-258's retry form in the S6 scenarios, which ruling 3 had named, and `live.ts`' imports, which krn-221's S1 admits inside the kit's directory.
   - **Ruling 4 for the split** applied all 12 word for word and called no third round. It also corrected the coordinator's own same-day flip rule: the history check admits a flip on a day the row already names when the note carries a full stamp the row lacks.
8. **The insert,** on T97's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- a fresh drafter wrote, split and re-anchored it;
- two read-only reviewers, each in a fresh context, reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | text reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 810591cb | REVISE (7 blocking, 3 advisory) | T97a `bc317317`, T97b `6d083b94`, T97c `cf09e395` |
| 2 | `review-2.md` | 84c5065b | REVISE (2 blocking, 5 advisory) | T97a `3506cf03`, T97b `101d4f79`, T97c `5314046a`, T97c.1 `eaf81f27` |

**Applying the rounds.** Each round's replacements were applied in order by a coordinator script, and each old string occurred exactly once. The validator ran on each round's text at its commit. Round 2's run gave 0 violations, the accepted warnings and four reqindex lines, and the filled PHASE LOG line was 1,483 bytes.

**The size**, priced at 3.4 times raw with 2.9 times beside it, against the read budget of about 1,660. A measured line count is never multiplied by the factor.
- **T97a:** about 400 raw: about 1,360 at 3.4 times, 1,160 at 2.9, and about 960 at 2.4, the high end of the comparable landed rates.
- **The checkpoint** falls after the five probes, at about 750 measured lines. The named cut there is the NFT-5 record and the S6 hook.

## The coordinator's edits

These are the coordinator's, recorded here:
- **Rulings 1 to 4 for the split,** as above.
- **Ruling 3's price,** written into the contract and its ledger lines by the coordinator before round 2, which reviewed it.
- **At the insert:**
  - **The Plan extensions line** gains a sentence naming rulings 3 and 4.
  - **D-T97-1's note** takes the full stamp, since its row already holds the insert's date.
  - **The OPEN FINDING** is placed after the LEDGER's last finding.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning. Its § 11 lists the re-anchor's changes. Its § 11.3 and § 11.5 still show the 9.9-times checkpoint (about 945) and the cut that ruling 3 replaced, so the contract, the ledger lines and rulings 3 and 4 govern where they differ.

## Disclosures

- **The drafter** read at 810591cb and then at 84c5065b, with `git show`, `ls-tree`, `grep` and `archive`, plus the allowed `diff 810591cb 84c5065b`. It wrote only its files in its output directories, plus its own scratch directory, which it deleted.
- **Both reviews** read in the same read-only forms at their commits, plus one `archive` each for the validator's run. Each wrote only in its own scratch directory, which it deleted.
- **None** ran a test, an install, a build or a network call.
