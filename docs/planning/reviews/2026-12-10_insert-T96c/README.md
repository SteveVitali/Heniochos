# Insert T96c: fresh-context review record

Recorded 2026-12-10 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/097c_T96c__presentation-gate-and-byte-scan.md`: the reference agent's headless client's presentation gate and byte scan.
- **What it is:** the third and last of T96's run-time inserts. T96 (the headless and CI client) passed its read budget at its checkpoint, and the coordinator's rulings 2 and 3 for T96 closed it at its request and exit table (ADR-375) and split the rest:
  - **T96a, the run path** (chain row 97a, PR #179, ADR-376);
  - **T96b, the live controls** (chain row 97b, PR #180, ADR-377): the signal, pipe and wait dispatcher, the unattended deny and the long-wait check;
  - **T96c, the gate and the byte scan** (this insert): the `presentation@1` gate with its destination's join, and no client persistence with the byte scan.
- **Its place:** chain row 97c, directly after T96b and before T97. It is inserted on T96b's close (60189232, PR #180).
- **Its ADR:** ADR-378.

**What it lands** (in `reference-agent` only):
- **The destination:** one `presentation@1` destination, joined through `createComposition`. Its `deliver` copies each chunk into a bounded buffer and writes nothing.
- **The gate,** under `--format jsonl` and `content: "plaintext"`: T96a's `content` records are written only after the export answers `success`, with its decision recorded and its receipt cached. Every byte is written whole or not at all. A stop while the gate writes cuts the export, and the result then says `outputComplete: false`.
- **Under `--format json`:** no export, no decision, and references only.
- **The `hello` record** says the request's content mode.
- **The byte scan:** after a completed run, an approval-asking run, a plaintext-gated run, a signalled run and a broken-pipe run, it finds no canary in the client's paths or the store's files.

**Versions:** `reference-agent` moves from 0.7.0 by what `pnpm semver` sizes, and its target manifest's version and digest are recomputed. No other package and no lockfile line moves.

## How it came to be

1. **Rounds 1 and 2** read T96b's first draft, which held this ticket's items as its parts 4 and 5. The rounds are recorded with T96a's insert (`docs/planning/reviews/2026-12-10_insert-T96a/`).
2. **Ruling 5 for the T96 split** re-priced T96b at T96a's landed rate, about 3.4 times raw, and moved those parts here. The drafter wrote this contract at T96a's close (445dca63).
3. **Round 3** read it at 445dca63 with T96b's revision (`review-3.md`, also in T96b's record). **Ruling 6** applied its replacements and had this contract re-anchored at T96b's close.
4. **The re-anchor.** T96b landed at 1,673 measured lines against 550 raw. The drafter then re-anchored this contract at 60189232.
   - **The changes:** 12 anchors, 6 names and 20 records, plus one substantive change, the stop rule.
   - **An open point:** it raised plaintext under JSON framing.
5. **Ruling 7** accepted the re-anchor. It also ruled that under `--format json`, T96's default, which writes only the final result (U2:405), a plaintext request makes no export, records no decision and keeps references. The coordinator wrote that rule into the contract and called one fresh review.
6. **Round 4** read that text at 60189232 (`review-4.md`). It returned REVISE: 4 blocking findings, 6 advisory and 17 replacements.
   - **The main finding:** T96b's `interrupt` cuts only a record waiting for queue room, so the gate needs its own check of `Dispatch.stop`, with the cut passed into the result's completeness.
   - **The others:** U2:405 for ruling 7's U2:403; the JSONL condition in the leg records; the round count.

   **Ruling 8** applied all 17 replacements. It changed two of them:
   - the `byteLength` check gains the worker's fallback and a discard on mismatch;
   - the `ask`-option run is a fifth scan run.

   It settled the review's two points: D-T96c-3, a kind-D row for REC.2 recording the JSON-framing reading against U2:380's example; and a refused export keeps the run's own exit.
7. **The insert,** on T96b's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- a fresh drafter wrote and re-anchored it;
- four read-only reviewers, each in a fresh context, reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | text reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | T96a's record, `review-1.md` | f915b5aa, d81d1861 | REVISE (6 blocking, 6 advisory) | T96b `13b214ac` (with this contract's items) |
| 2 | T96a's record, `review-2.md` | f735cecf | REVISE (2 blocking, 4 advisory) | T96b `a33dcc30` (with this contract's items) |
| 3 | `review-3.md` | 445dca63 | REVISE (2 blocking, 4 advisory) | T96b `e1db4baf`, T96c `641e1a57` |
| 4 | `review-4.md` | 60189232 | REVISE (4 blocking, 6 advisory) | T96c `221105cf` |

**Applying round 4.** The review's 17 replacements were applied in order, with the two changes of ruling 8, and each old string occurred exactly once. Then came the coordinator's own replacements for ruling 8's points 4 and 5, its record lines, and the PHASE LOG line's byte count.

**The size**, priced at 3.4 times raw (T96a's landed rate; T96b landed at about 3.0), with 2.9 times beside it, against the read budget of about 2,100. A measured line count is never multiplied by the factor.
- **T96c:** about 175 raw, about 595 at 3.4 times and about 508 at 2.9. There is no checkpoint.

## The coordinator's edits

These are the coordinator's, recorded here:
- **Rulings 6, 7 and 8 for the split,** as above.
- **Ruling 7's JSON-framing rule,** written into the contract and its ledger lines by the coordinator before round 4, which reviewed it.
- **In round 4,** the two changed replacements, D-T96c-3, a refused export's exit, the ruling citations, and the PHASE LOG line's byte count (1,457 bytes as written, 1,478 filled).
- **At the insert:**
  - **The Plan extensions line** gains a sentence naming rulings 6 to 8.
  - **D-T96-1's note** takes the full stamp, since its row already holds the insert's date.

## The files

- `review-3.md` and `review-4.md` are the reviewers' reports, byte-exact from their transcripts. Rounds 1 and 2 are in T96a's insert record.
- `notes.md` is the drafter's reasoning. Its § 11 lists the re-anchor's changes; its §§ 12 and 13 are the coordinator's, for rulings 7 and 8. The contract and the ledger lines govern where they differ.

## Disclosures

- **The drafter's re-anchor** read at 60189232 with `git show`, `ls-tree` and `archive`, plus the allowed `diff 11e00d53 60189232`. It wrote only its files in its output directory, plus its own scratch directory, which it deleted.
- **Review 4** read at 60189232 in the same read-only forms, plus one `archive` for its validator run. It wrote only in its own scratch directory, which it deleted.
- **None** ran a test, an install, a build or a network call.
