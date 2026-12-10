# Insert T96b: fresh-context review record

Recorded 2026-12-10 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/097b_T96b__live-controls-and-gates.md`: the reference agent's headless client's live controls.
- **What it is:** the second of T96's three run-time inserts. T96 (the headless and CI client) passed its read budget at its checkpoint, and the coordinator's rulings 2 and 3 for T96 closed it at its request and exit table (ADR-375) and split the rest:
  - **T96a, the run path** (chain row 97a, landed as PR #179, ADR-376): the framing, the bounds and the slow consumer, `run wait` and `run inspect`, and the start through T95b's onboarding;
  - **T96b, the live controls** (this insert): the signal, pipe and wait dispatcher with its bounded drain and the resume through the CLI; the `ApprovalView` renderer and the unattended deny, with the observation reading on past the approval it answered; and the long wait refused at C0;
  - **T96c, the gate and the byte scan** (chain row 97c, inserted at this ticket's close): the `presentation@1` gate with its destination's join, and encryption from the first write with the byte scan.
- **Its place:** chain row 97b, directly after T96a and before T96c and T97. It is inserted on T96a's close (445dca63, PR #179).
- **Its ADR:** ADR-377, with an "Errata to ADR-376" section carrying T96a's three wording corrections. T96c's is ADR-378.

**What it lands** (in `reference-agent` only): one dispatcher per invocation joined to T96a's `runHeadless` with an abort of its observation; SIGINT and SIGTERM cancelling once with a bounded drain; a broken pipe and an expired `--wait-ms` draining to a resumable suspension, never cancelling; each suspended run resumed by a later invocation through the CLI; T62's `ApprovalView` written as T96a's widened `approval` record, passing testkit's `approvalViewSuite`; every new approval of the client's run denied through the engine's mediator, never approved or waited on; and every long wait refused at C0 with the earliest bound shown.

**Versions:** `reference-agent` moves by what `pnpm semver` sizes, its target manifest's version and digest recomputed. No other package and no lockfile line moves.

## How it came to be

1. **The draft and its first two rounds,** shared with T96a. A fresh drafter wrote both parts at FIX.3's close (f915b5aa). Review 1 (REVISE, 6 blocking and 6 advisory) and review 2 (REVISE, 2 blocking and 4 advisory) read them, and the coordinator's rulings 1 to 4 for the T96 split applied their 41 and 11 replacements. T96a's own insert record (`docs/planning/reviews/2026-12-10_insert-T96a/`) gives those rounds in full.
2. **T96a landed** at 1,756 measured lines against 520 raw, about 3.4 times. **Ruling 5 for the split** re-priced T96b at that rate. At about 2,295 lines it was past the read budget, so its parts 4 and 5 (the gate and the byte scan) moved to T96c, at chain row 97c.
3. **The revision,** by the same drafter at T96a's close (445dca63), re-anchored T96b on T96a as landed and split T96c out.
4. **Review round 3** read the revision at 445dca63: REVISE, 2 blocking and 4 advisory. **Ruling 6 for the split** applied all 15 replacements.
   - **The deny's run must be observed to its outcome.** The kernel's ask suspends the run, and an in-process answer continues it with no resumed record. T96a's loop ended at any suspension, so it would have exited 7 at its own approval. T96b reads on past an approval the client answered, amending ADR-376 decision 6. The coordinator checked this at 445dca63.
   - **The child-process cases** load a network denial by `--import` and run in a fresh environment, with no provider and no real `sandbox-exec`.
   - **T96c's refusal list** is the engine's whole set at 445dca63, with an export that answers `stopped` treated as no plaintext.
5. **The insert,** on T96a's close.

## How the contracts were written and reviewed

The contracts were written as a scoped decompose-spec mode=extend (Phase 3):
- a fresh drafter wrote and revised them;
- three read-only reviewers, each in a fresh context, reviewed them for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contracts reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | f915b5aa, d81d1861 | REVISE (6 blocking, 6 advisory) | T96a `df073f02`, T96b `13b214ac` |
| 2 | `review-2.md` | f735cecf | REVISE (2 blocking, 4 advisory) | T96a `bfd4a821`, T96b `a33dcc30` |
| 3 | `review-3.md` | 445dca63 | REVISE (2 blocking, 4 advisory) | T96b `e1db4baf`, T96c `641e1a57` |

**Applying the rounds.** Every replacement was applied word for word, and each old string occurred exactly once. Reversing them by position, last first, gave back each round's input byte for byte.

**The size**, priced at 3.4 times raw (T96a's landed rate), with 2.9 times beside it, against the read budget of about 2,100. A measured line count is never multiplied by the factor.
- **T96b:** about 550 raw, about 1,870 at 3.4 times and 1,595 at 2.9. Its checkpoint follows the dispatcher and the wiring, about 1,139 at 3.4 times, stopping past about 1,369 measured.
- **T96c:** about 165 raw, about 561 at 3.4 times, with no checkpoint.

## The coordinator's edits

These are the coordinator's, recorded here:
- **Rulings 5 and 6 for the split,** as above.
- **In round 3,** two replacements of the coordinator's own (ruling 6, point 2). The observation's continuation past an answered approval joins D-T96b-4's REC.2 readings and the contract's REC.2 note, since it reads U2's state diagram for the C0 deny.
- **At the insert:**
  - **The Plan extensions line** gains a sentence naming rulings 5 and 6.
  - **Each DEFERRALS note** takes the full stamp where its row already holds the insert's date, and the date alone where it does not.

## The files

- `review-1.md`, `review-2.md` and `review-3.md` are the reviewers' reports, byte-exact from their transcripts. The first two review T96a and T96b; the third reviews T96b and T96c.
- `notes.md` is the drafter's reasoning, as revised at T96a's close. The contracts and the ledger lines govern where they differ; round 3's replacements changed the contracts and ledger lines, not the notes.

## Disclosures

- **The drafter** read with `git show`, `ls-tree`, `grep`, `archive` and, in this revision, the one allowed `diff a67d5ed1 445dca63`. Its earlier rounds' disclosures are in T96a's record. In this revision it ran one read-only pipeline with `/tmp` as its working directory and wrote nothing there. It wrote only its files in its output directory, plus its own scratch directory, which it deleted.
- **Review 3** read at 445dca63 in the same read-only forms, run from inside the main checkout rather than through `-C`. It wrote only in its own scratch directory, which it deleted.
- **None** ran a test, an install, a build or a network call.
