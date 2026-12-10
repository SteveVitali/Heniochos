# Insert T95b: fresh-context review record

Recorded 2026-12-10 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/096b_T95b__session-diff-and-install-views.md`: what the reference agent's user sees of a run, its changes and its installation.
- **What it is:** the second of T95's three run-time inserts, by the coordinator's ruling 1 for T95. It comes after T95a and its second part T95a.1, which landed as PR #174, close 80bf339a, with ADR-371.
- **Its place:** chain row 96b, directly after T95a.1 and before T95c (planned) and T96. It is inserted on T95a.1's close.
- **Its ADR:** ADR-372. T95c therefore takes ADR-373.

**What it lands:**
- **the session view:** a run's lineage, world binding, parking and holds, and its immutable terminal outcome (REQ-DX-312's C0 slice);
- **the diff view:** recorded effects against the base identity, with completeness, and no edit, revert or commit. It has no `runs/diff`, which is gap MAP-MS G1, recorded in ADR-372 (REQ-DX-311);
- **the install summary:** the deployment's health and each placement's enforcement, read from records, never from configuration (REQ-DX-332's C0 slice);
- **the onboarding:** D-T93a-2's onboarding half. It asks for the task's test argv, or presents the conversation definition as unverified.

**Versions:** `reference-agent` only, as the gate sizes it.

## How it came to be

1. **The draft,** with T95a and T95c, by the T95 split's drafter. Its two review rounds and rulings 1 to 3 for the split are recorded with T95a's insert (`docs/planning/reviews/2026-12-09_insert-T95a/`). Ruling 2 for the split moved the onboarding here.
2. **The revision at T95a.1's close** (80bf339a), by the same drafter, resumed. It re-anchored the text on T95a and T95a.1 as landed, renumbered the ADR to ADR-372, and took T95a.1's three findings:
   - **one live run per engine:** the fixture runs drain and restart the engine between runs;
   - **imported secrets:** every start and restart goes through the world's `start()`;
   - **the test command:** a coding start always carries one.
3. **Review round 1** read the revision at 80bf339a: REVISE, 4 blocking and 4 advisory. **Ruling 1 for T95b** applied all 20 replacements and routed a landed `sdk` defect the review found to a fix insert, **FIX.3**, planned before T96.
   - **The defect:** a throw on the composed engine's launch path after it claims its one live-run slot leaves the slot claimed and the run's broker open. The engine then refuses every later start and resume `run_limit_reached`.
   - **One such throw** is a coding start without `verification`. T95b's text sends none.
   - **The coordinator opens its row, D-T95a.1-2,** at this insert. It is not T95b's.
4. **Review round 2** read the result and the row at 80bf339a: REVISE, 2 blocking and 4 advisory. **Ruling 2 for T95b** applied all 13 replacements, 8 to the contract and 5 to the row:
   - **a degraded probe:** authority's admission refuses it at the kernel's start, so its one record names no dimension and no level;
   - **base identity:** no C0 run's plan binding carries a workspace manifest digest, so it is read from the run's records;
   - **the row:** widened to the resume and parked-cancel paths and to `bindCodingTask`'s throw.
5. **The insert,** on T95a.1's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- the T95 split's drafter revised it, in its own context resumed;
- two read-only reviewers, each in a fresh context, reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 80bf339a | REVISE (4 blocking, 4 advisory) | `6d1d747d` |
| 2 | `review-2.md` | 80bf339a | REVISE (2 blocking, 4 advisory) | `517057c3` |

**Applying the rounds.** Every replacement was applied word for word, and each old string occurred exactly once. Reversing them by position, last first, gave back each round's input byte for byte.

**The size:** about 850 lines at the earlier prices, about 1,870 at 2.2 times and about 2,380 at 2.8 times, against the read budget of about 2,012. A measured line count is never multiplied by the factor.
- **The checkpoint:** the session view and the onboarding, at about 935 at 2.2 times, stopping past about 1,006.
- **The named move:** the install summary to T95c.

## The coordinator's edits

These are the coordinator's, recorded here:
- **Rulings 1 and 2 for T95b,** after the rounds, as above. A short erratum to ruling 2 corrects which line its first insert edit falls on.
- **At the insert:**
  - **The Plan extensions line** reads the tunnel's refusal as the one `egress.checkEnforceability` gives, matching the contract after review 2's finding 5. It also gains a sentence naming rulings 1 and 2 for T95b, FIX.3 and the row.
  - **The row D-T95a.1-2** (kind F) is appended at the end of `DEFERRALS.md`, owned by FIX.3.
  - **`<base>` takes the seven-character form,** as the ledger lines say.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as revised by review 1's replacements; review 2 changed none of it. The contract and the ledger lines govern where they differ.

## Disclosures

- **The drafter** read only with `git show`, `ls-tree`, `grep` and `archive`, at 80bf339a, with two reads at T95's close (71e86025). It wrote only its three files in its output directory, plus its own scratch directory, which it deleted.
- **Review 1** read the same way, at 80bf339a, and read the draft's `notes.md` in place, read only, as it disclosed. It wrote only in its own scratch directory, which it deleted.
- **Review 2** read the same way, at 80bf339a, and wrote only in its own scratch directory, which it deleted.
- **None** ran a test, an install, a build or a network call.
