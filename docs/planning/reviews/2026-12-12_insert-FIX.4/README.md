# Insert FIX.4: fresh-context review record

Recorded 2026-12-12 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/099a_FIX.4__disclosure-owner-index.md`. It makes a plaintext export charge the run that captured its items.
- **What it is:** a fix the coordinator routed under the operator's delegation, not one of T98's run-time inserts.
  - T97c.1's C0 census observed a plaintext `content/export` of a completed run's results answered `success` with nothing delivered (`stopped: disclosure_budget_exhausted`).
  - A read-only diagnosis traced it to the composed engine's owner index, and the coordinator's ruling 1 on that observation routed it here. D-T97c.1-3 (kind F) was opened at T98a's insert.
- **The defect:** the owner index keeps one run per erasure scope, the last to commit, and the export charges that run.
  - So an export is charged to a later run's account and slot, silently.
  - Or, when the last run is a start refused after its header, it is charged to an account that never opened, and nothing is delivered.
- **Its place:** chain row 99a, directly after T98a and before T99. It is inserted on T98a's close (834d2407, PR #188), and must land before T101, whose AC3 exports after each LV-01 run (D-T70-1).
- **Its ADR:** ADR-386.

**What it lands** (in `sdk` only):
- **The run list:** each erasure scope keeps its runs in commit order.
- **The charge:** an export is charged to the first run whose committed records reference every selected item, and only if that run is the caller's own principal's.
- **When no single run captured the selection:** a selection spread over runs is refused `bounds_exceeded` at `["selection"]`, and an item no run references is refused `forbidden`. Both are refused before anything is reserved.
- **No change to:** any check, any fallback, or the principal index (`owners`).

**Versions:** `sdk` 0.17.4 → 0.17.5, a patch. `reference-agent`'s peer range `^0.17.0` holds it, and no other package and no lockfile line moves.

## How it came to be

1. **The draft,** by a fresh drafter, at T98's close (4aed7068), with T98a's reviewed draft as a stub. T98a changes no package source.
   - **Its census:** every reader of the owner index.
   - **A second finding,** beyond D-T97c.1-3's text: the composed eval opens each scoring run in its subject's conversation, under the evaluation's principal. Once its header commits, the principal index (`owners`) names that principal for the whole scope.
2. **Review round 1** read the draft at T98a's insert (6daf681b): REVISE, 2 blocking and 8 advisory. **Ruling 1 for FIX.4** applied all 22 replacements, then exchanged the two new rows' ids.
   - **The second finding, corrected:** at C0 it is a denial only. The owner is refused its own subject run's items once a scoring run of another principal commits. No other principal reads them, since C0's identity authenticates only the owner's sessions.
   - **A per-item answer** would need an `sdk` digest index, not a `kernel` change.
   - **The ids:** the row opened at the insert takes the lower id, D-FIX.4-1.
   - **Also in the replacements:** an other-principal leg in AC4 with its mutant, and the landed answer kept for a scope with no indexed run.
3. **T98a landed** (PR #188). The drafter re-anchored the contract at its close: 42 anchor, name and record changes, none substantive, so no second review round ran.
4. **A read-only diagnosis** of the second finding read the spec and every round-1 caller.
   - **What it found:** no spec row requires a scoring run's principal to differ from its subject's. ADR-313 decision 5 already reads C0 that way ("the two need not differ").
   - **Where it bites:** the first contract it would reach is T101's AC9.
5. **Ruling 2 for FIX.4** routed D-FIX.4-1 by configuration for round 1. The composed eval's scoring runs carry the host identity's owner principal; T100 and T101 take amendment notes at this insert, and T101's AC9 checks it on fixtures. REC.2 rules the two-principal form. It changes no AC, case, mutant or path of FIX.4, so no review round ran.
6. **The insert,** on T98a's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3): a fresh drafter wrote and re-anchored it, and one read-only reviewer, in a fresh context, reviewed it for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | text reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 6daf681b | REVISE (2 blocking, 8 advisory) | `da476c79` |

**The re-anchor's validator run** gave 0 violations, the accepted warnings and FIX.4's reqindex line. The filled PHASE LOG line is 1,554 bytes.

**The size**, priced at 3.4 times raw with 2.9 times beside it, against the read budget of about 1,050. A measured line count is never multiplied by the factor.
- **FIX.4:** about 283 raw (79 source, 204 cases): about 962 at 3.4 times, 821 at 2.9, and about 651 at FIX.3's measured rate.
- **The checkpoint** falls after the source, with a stop past about 289 measured lines. The named cut there is AC2's child form and AC3's shared item.

## The coordinator's edits

- **Review 1's replacements and the id exchange,** applied in full before the re-anchor (ruling 1 for FIX.4, point 1).
- **Ruling 2's changes,** applied by script after the re-anchor:
  - D-FIX.4-1's unblocked-by, verify and compensating-control cells;
  - two amendment notes (T100, T101);
  - the route's wording in the contract, the ledger lines and the notes.
- **At the insert:** D-T97c.1-3's note takes the full stamp, since its row already holds the insert's date. D-FIX.4-1 opens after the file's last row, D-T98a-1.

## The files

- `review-1.md` is the reviewer's report, byte-exact from its transcript.
- `ruling-1.txt` and `ruling-2.txt` are the coordinator's rulings for FIX.4, byte-exact.
- `notes.md` is the drafter's reasoning. § 10 lists the re-anchor's changes and § 11 ruling 2's. Where it differs from the contract or the ledger lines, those govern.

## Disclosures

- **The drafter** read at 4aed7068 and 834d2407 with `git show`, `ls-tree`, a path-limited `grep`, `archive` and the allowed `diff` forms. It wrote only its files in its output directories, plus its own scratch directory, which it deleted.
- **The review** and **the diagnosis** read in the same read-only forms, at 6daf681b and 834d2407 respectively. Each wrote only in its own scratch directory, which it deleted.
- **None** ran a test, an install, a build or a network call.
