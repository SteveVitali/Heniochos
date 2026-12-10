# Insert FIX.3: fresh-context review record

Recorded 2026-12-10 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/096c_FIX.3__slot-release-and-typed-refusals.md`: the composed engine's live-run slot released on every path, and typed refusals for a run its own inputs cannot build.
- **What it is:** a fix the coordinator routed under the operator's delegation, not one of T95's run-time inserts. Review 1 of T95b found the defect in landed `sdk` code, and review 2 of T95b widened it. Rulings 1 and 2 for T95b routed it here and opened its row, D-T95a.1-2 (kind F), at T95b's insert.
- **The defect:** a throw on the composed engine's launch, resume or parked-cancel path after it claims its one live-run slot leaves the slot claimed and any broker it connected open. The engine then refuses every later start and resume `run_limit_reached`. A coding start without `verification` is one such throw.
- **Its place:** chain row 96c, directly after T95c and before T96. It is inserted on T95c's close (75966c35, PR #176, ADR-373).
- **Its ADR:** ADR-374.

**What it lands** (in `sdk` only):
- **typed refusals at the source:** where the run's own construction refuses (`RefusedError`), the start, resume or parked cancel answers that refusal as a value, `refused-before-mutation` with its code and path, and appends nothing;
- **a release on every path:** the slot is released from the claim to the handle's keep on all three claiming paths, the broker is closed on a throw, the parked cancel's writer lease is released, and the host drops a handle whose exit rejects;
- **the answer after any other throw** stays the kernel's `outcome-unknown` with `handler_fault`, and frees the slot.

**Versions:** `sdk` 0.17.3 → 0.17.4, a patch. `reference-agent`'s peer range `^0.17.0` holds it, and no other package and no lockfile line moves.

## How it came to be

1. **The draft,** by a fresh drafter, at T95b's insert (f0d85e18), whose code is T95a.1's close (80bf339a). T95b's contract and T95c's draft were read as stubs. Neither changes `sdk`.
2. **Review round 1** read the draft at f0d85e18: REVISE, 2 blocking and 4 advisory. **Ruling 1 for FIX.3** applied all 23 replacements.
   - **`wake`'s exit hint** (`composed-engine.ts:535`) left a rejection unobserved; it is now named and released.
   - **Form (a)'s effect on the answers** of the parked cancel, F7 and the start-up sweep is now stated.
   - **The drafter's points 3 and 4,** settled: the lease and the held handle are in scope, the lease the named cut; `handler_fault` is kept.
3. **Review round 2** read the result at f0d85e18: REVISE, 2 blocking and 5 advisory. **Ruling 2 for FIX.3** applied all 15 replacements.
   - **The sweep never ends a refused run:** it writes nothing for a refused advance, so the run stays suspended and listed, for a later sweep or a `runs/resume` with the input its build needs.
   - **The lease's test** reads the takeover's `reason: "released"`, since the store's lease expires on the composition's stepped clock and an unreleased lease would otherwise be taken over `lease_expired`.
4. **The insert,** on T95c's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- a fresh drafter wrote it;
- two read-only reviewers, each in a fresh context, reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | f0d85e18 | REVISE (2 blocking, 4 advisory) | `52fb0c4b` |
| 2 | `review-2.md` | f0d85e18 | REVISE (2 blocking, 5 advisory) | `effb2c19` |

**Applying the rounds.** Every replacement was applied word for word, and each old string occurred exactly once. Reversing them by position, last first, gave back each round's input byte for byte.

**The size:** about 287 lines at the earlier prices, about 632 at 2.2 times and about 803 at 2.8 times, against the read budget of about 2,012. A measured line count is never multiplied by the factor.
- **The checkpoint:** the `src` changes, at about 194 at 2.2 times, stopping past about 618.
- **The named cut:** the parked cancel's lease.

## The coordinator's edits

These are the coordinator's, recorded here:
- **Rulings 1 and 2 for FIX.3,** after the rounds, as above.
- **At the insert:**
  - **The contract's consumers** gain T95c's two statements of the throw (its contract's :106 and :223), by ruling 1 for T95c, point 4. T95c's contract was committed after FIX.3's reviews.
  - **The Plan extensions line** gains a sentence naming rulings 1 and 2 for FIX.3 and that edit.
  - **`<base>` takes the seven-character form,** as the ledger lines say.
- **Checked at T95c's close** (75966c35): `sdk`, `kernel`, `ledger` and `effects` are unchanged from f0d85e18 to T95c's close, so every anchor the contract cites at f0d85e18 holds. No T95c case or record pins `sdk`'s version: its target declaration names workspace packages by name only, and its packed test knows each tarball by its packed name, so `sdk` moves to 0.17.4 with no landed pin moving (the drafter's point 1). No T95b or T95c case reads the throw or the leaked slot (the drafter's point 2). ADR-373 states no throw, so the consumers gain only T95c's two contract lines.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as revised by both rounds' replacements. The contract and the ledger lines govern where they differ.

## Disclosures

- **The drafter** read with `git show`, `ls-tree`, `grep` and `archive`, at f0d85e18 and 80bf339a. It ran one read-only `git status --short` on the main checkout, outside those forms, as it disclosed. It wrote only its three files in its output directory, plus its own scratch directory, which it deleted.
- **Review 1** read the same way, at f0d85e18, and read one of its own saved tool outputs, as it disclosed. It wrote only in its own scratch directory, which it deleted.
- **Review 2** read the same way, at f0d85e18, and wrote only in its own scratch directory, which it deleted.
- **None** ran a test, an install, a build or a network call.
