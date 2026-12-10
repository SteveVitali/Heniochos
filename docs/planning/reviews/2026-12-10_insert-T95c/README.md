# Insert T95c: fresh-context review record

Recorded 2026-12-10 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/096c_T95c__packaging-and-release-admission.md`: how the reference agent is packaged and admitted for release.
- **What it is:** the last of T95's three run-time inserts, by the coordinator's ruling 1 for T95. It comes after T95b, which landed as PR #175, close 8f865b33, with ADR-372.
- **Its place:** chain row 96c, directly after T95b and before FIX.3 (planned, inserted at this ticket's close) and T96. It is inserted on T95b's close.
- **Its ADR:** ADR-373. FIX.3 therefore takes ADR-374.

**What it lands:**
- **the package's manifest:** its Node floor and its files;
- **an immutable target manifest:** the targets, the dependency and helper manifest (workspace packages by name, third-party packages by the version and integrity the lock pins), `kek-file` custody and the terminal cells, with a typed preflight;
- **the packed box:** the package packed and installed offline beside its peers;
- **release admission** (REQ-DX-309 and REQ-DX-328's C0 slices): the exact closure, admitted under the accepted policy read at fixture level, with the unaltered committed policy refusing the same readings, and the C0 terminal matrix;
- **AC3:** a degraded sandbox refused at admission, with no command run;
- **the split's close:** D-T95-1 flipped, or noted for the coordinator's flip under the date rule;
- **one leg row,** D-T95c-1 (kind V), for the LV-11 CI legs of REQ-DX-309 and REQ-DX-328.

**Versions:** `reference-agent` only, as the gate sizes it.

## How it came to be

1. **The draft,** with T95a and T95b, by the T95 split's drafter. Its two review rounds and rulings 1 to 3 for the split are recorded with T95a's insert (`docs/planning/reviews/2026-12-09_insert-T95a/`).
2. **The revision at T95b's close** (8f865b33), by the same drafter, resumed. It re-anchored the text on T95, T95a, T95a.1 and T95b as landed and renumbered the ADR to ADR-373.
   - **The install summary stays T95b's:** T95b's named move to T95c was not taken.
   - **FIX.3 follows:** it moves `sdk` 0.17.3 → 0.17.4 as a patch, so no case here pins `sdk`'s exact version or a packed byte that patch would move. `reference-agent`'s peer range `^0.17.0` already admits 0.17.4.
3. **Review round 1** read the revision at 8f865b33: REVISE, 3 blocking and 7 advisory. **Ruling 1 for T95c** applied all 24 replacements.
   - **The key:** the committed distribution policy pins only the npm registry's signature key, which no fixture can carry. The cases run under `fixturePolicy()`, as T15's release-gate cases do.
   - **Versions:** the target manifest names no *workspace* package's version but its own.
   - **AC3:** the degraded run is refused by authority's admission, ended by the kernel as `sandbox.probe_none`, with the sandbox's `checkProbe` behind it.
   - **The operator's two points,** settled by the coordinator under the operator's delegation: REQ-DX-309's accepted policy is read at fixture level, as the committed policy with only its signature key replaced, paired with the unaltered policy's refusal; and FIX.3's list of statements it makes outdated gains T95c's at FIX.3's insert.
4. **Review round 2** read the result at 8f865b33: REVISE, 2 blocking and 6 advisory. **Ruling 2 for T95c** applied all 24 replacements.
   - **The paired case** now re-binds the fixture-signed readings to the trusted digest, as T15's committed-key case does, and reads `rejected` for `signature-invalid` alone, with the two digest refusals read separately. A bundle left bound to the fixture policy is refused before any signature is read, so it proved nothing about the key.
   - **The records** state the fixture-level reading.
5. **The insert,** on T95b's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- the T95 split's drafter revised it, in its own context resumed;
- two read-only reviewers, each in a fresh context, reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 8f865b33 | REVISE (3 blocking, 7 advisory) | `ee7c674b` |
| 2 | `review-2.md` | 8f865b33 | REVISE (2 blocking, 6 advisory) | `df557436` |

**Applying the rounds.** Every replacement was applied word for word, and each old string occurred exactly once. Reversing them by position, last first, gave back each round's input byte for byte.

**The size:** about 470 lines at the earlier prices, about 1,034 at 2.2 times and about 1,316 at 2.8 times, against the read budget of about 2,012. Review 2 re-derives about 489, 1,076 and 1,369, within the estimate's rounding. A measured line count is never multiplied by the factor.
- **The checkpoint:** after packaging, at about 462 at 2.2 times. The contract says to stop past about 899; the worker is told to stop past about 876, review 2's lower figure.

## The coordinator's edits

These are the coordinator's, recorded here:
- **Rulings 1 and 2 for T95c,** after the rounds, as above.
- **At the insert:**
  - **The Plan extensions line** gains a sentence naming rulings 1 and 2 for T95c.
  - **`<base>` takes the seven-character form,** as the ledger lines say.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as revised by both rounds' replacements. The contract and the ledger lines govern where they differ.

## Disclosures

- **The drafter** read with `git show`, `ls-tree`, `grep` and `archive`, at 8f865b33, with a few reads at earlier closes for a change's own diff. It ran one read-only `git rev-parse` outside those forms, as it disclosed. It wrote only its three files in its output directory, plus its own scratch directory, which it deleted.
- **Review 1** read the same way, at 8f865b33 (one read at 71e86025), and once piped a `git show` into `node -e`, read only, as it disclosed. It wrote only in its own scratch directory, which it deleted.
- **Review 2** read the same way, at 8f865b33, and once ran a read-only `python3 -I -B -c` over the round-1 ledger lines, as it disclosed. It wrote only in its own scratch directory, which it deleted.
- **None** ran a test, an install, a build or a network call.
