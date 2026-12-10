# Insert T96a: fresh-context review record

Recorded 2026-12-10 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/097a_T96a__headless-run-path.md`: the reference agent's headless client's run path.
- **What it is:** the first of T96's two run-time inserts. T96 (the headless and CI client) passed its read budget at its checkpoint, and the coordinator's rulings 2 and 3 for T96 closed it at its first and third deliverables (the request and the exit table, ADR-375) and split the rest:
  - **T96a, the run path** (this insert): `cli-output@1`'s JSON and JSONL framing with its five output classes, the bounds and the slow consumer with replay from the cursor, `run wait` and `run inspect`, and the wiring: the entry reading its command line through T96's `readInvocation`, the start through T95b's onboarding with D-T93a-2's refusal before admission, and ADR-375's hand-offs;
  - **T96b, the live controls and gates** (chain row 97b, inserted at this ticket's close): the signal, pipe and wait dispatcher, the approval renderer and unattended deny, the long-wait refusal, the `presentation@1` gate with its destination's join, and encryption from the first write with the byte scan.
- **Its place:** chain row 97a, directly after T96 and before T96b and T97. It is inserted on T96's close (f735cecf, PR #178, ADR-375).
- **Its ADR:** ADR-376. T96b's is ADR-377.

**What it lands** (in `reference-agent` only): the headless entry over T96's two modules; the framing on machine stdout; every buffer, frame, attachment count and cache bounded, with a slow consumer resumed from its cursor or answered with a `resync` record; a frame reader on the reference engine's connection, which `sdk`'s `LiveEngine` already serves; `run wait` and `run inspect`; and the start's class kept, so an `outcome-unknown` start exits 8, never 3.

**Versions:** `reference-agent` moves by what `pnpm semver` sizes, its target manifest's version and digest recomputed. No other package and no lockfile line moves.

## How it came to be

1. **The draft,** by a fresh drafter, of both parts at FIX.3's close (f915b5aa), with T96's work so far read at 0a8a2686. The coordinator's ruling 1 for the T96 split settled its nine points.
2. **Review round 1** read both drafts at f915b5aa, with T96's committed work at d81d1861: REVISE, 6 blocking and 6 advisory. **Ruling 2 for the split** applied all 41 replacements.
   - The split's ruling is cited, and its points are stated as ruled.
   - Two rows T96b's close opens are added: one owed to T100 (no shipped process entry) and one for REC.2's readings.
   - The resume's pass condition is stated: the run's own resumed record and terminal outcome, seen through a CLI invocation.
   - The export decision is read from the export's `success` answer, since it is recorded on the principal's authority journal, not the run's stream.
   - ADR-375's hand-offs are T96a's.
3. **The revision,** by the same drafter at T96's close (f735cecf), re-anchored both parts on T96 as landed and re-priced them at T96's measured rate. **Ruling 3 for the split** settled its four points.
4. **Review round 2** read the revision at f735cecf: REVISE, 2 blocking and 4 advisory. **Ruling 4 for the split** applied all 11 replacements.
   - The entry's reference engine served no frame stream. T96a adds a frame reader to its connection, inside `reference-agent`, over `sdk`'s exported `LiveEngine.frames`; the coordinator checked that at f735cecf.
   - `<base>` takes the seven-character form.
   - T96b's export codes are those the engine answers at f735cecf, with T94n.9's two facts on the selection and the `deliver`.
5. **The insert,** on T96's close.

## How the contracts were written and reviewed

The contracts were written as a scoped decompose-spec mode=extend (Phase 3):
- a fresh drafter wrote and revised them;
- two read-only reviewers, each in a fresh context, reviewed them for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contracts reviewed (SHA256 prefix: T96a, T96b) |
|---|---|---|---|---|
| 1 | `review-1.md` | f915b5aa, d81d1861 | REVISE (6 blocking, 6 advisory) | `df073f02`, `13b214ac` |
| 2 | `review-2.md` | f735cecf | REVISE (2 blocking, 4 advisory) | `bfd4a821`, `a33dcc30` |

**Applying the rounds.** Every replacement was applied word for word, and each old string occurred exactly once. Reversing them by position, last first, gave back each round's input byte for byte.

**The size**, priced at 2.9 times raw (T96's landed rate: 1,046 measured lines against 365 raw), with 2.2 times beside it, against the read budget of about 2,100. A measured line count is never multiplied by the factor.
- **T96a:** about 520 raw, about 1,508 at 2.9 times and 1,144 at 2.2. Its checkpoint follows the start path and the framing, about 870 at 2.9 times, stopping past about 1,462 measured. The seam a ruling could move is `run wait` and `run inspect`.
- **T96b:** about 675 raw, about 1,958 at 2.9 times and 1,485 at 2.2. The coordinator re-prices it at this ticket's close from this ticket's measured rate; past about 2,100, its parts 4 and 5 move to a fourth part (ruling 3 for the split).

## The coordinator's edits

These are the coordinator's, recorded here:
- **Rulings 1 to 4 for the split,** as above.
- **At the insert:**
  - **The Plan extensions line** gains a sentence naming the four rulings.
  - **`<base>` takes the seven-character form,** as the ledger lines say.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts. Each reviews both parts.
- `notes.md` is the drafter's reasoning, as revised by its revision and both rounds' replacements. The contracts and the ledger lines govern where they differ.

## Disclosures

- **The drafter** read with `git show`, `ls-tree`, `grep` and `archive`. In its first round it ran one read-only `git status --porcelain` on the main checkout, and in its revision five read-only `git diff` runs, two of them against T96's replaced checkpoint commit, all outside those forms, as it disclosed. It wrote only its files in its output directories, plus its own scratch directory, which it deleted.
- **Review 1** read the same way, at f915b5aa and d81d1861, and wrote only in its own scratch directory, which it deleted.
- **Review 2** read the same way, at f735cecf, and once searched two earlier inserts' ledger lines outside its named inputs, as it disclosed. It wrote only in its own scratch directory, which it deleted.
- **None** ran a test, an install, a build or a network call.
