REVIEW REVISE T94n.9a: there are no blocking findings. Seven advisory findings follow, with eleven exact replacements that each apply once, in order (checked on copies).

**Inputs and hunts**
- **Hashes:** the START (fd1e2887), the three round-2 files (4d21affe, b862eee6, f7bb1371) and every cited ruling and notes hash (ten rulings, T94n.9 ruling 5, T94n.9's r2-applied notes) match.
- **Clean:** hunts 1 and 5 to 11 found nothing:
  - no stale state remains: no CONDITIONAL, no be20d9a3 or 1a29f1b8, no tag for a landed ticket, and ADR-364/365/366 and D-T94n.9-2 are right;
  - all 9 package versions are correct;
  - every file:line I checked holds at 1710eba4;
  - the size arithmetic is right: 577 / 1,212 / 1,616, stop past 458;
  - the amendment notes' cited lines are right;
  - the PHASE LOG line is 1,733 bytes filled;
  - the Plan extensions line is 5,292 bytes.
- **Validator:** one tree-mode run on a 1710eba4 archive with everything placed (stamp 2026-12-09T03:04:31Z). Exit 0, no violations, 107 warnings: all 106 lines of `accepted-warnings.txt` plus the one expected `reqindex` line for 095n_T94n.9a. No `ledger` line and nothing else.

**Findings (all advisory)**
1. **The resume and a held run's export can overlap (hunt 2).** Deliverable 1 says T94n.9's per-run order keeps any export from overlapping the resume, so nothing else steps on the account before `restart()`. That is not quite true:
   - `resumeRun` returns as soon as `kernel.resume` hands back the run (composed-resume.ts:87, :95). The admission runs later, from the drive's `recover` guard (composed-run.ts:1809–1815).
   - So `keep` frees the slot before `admit`, and a held run's export started in that window can step on the account while the hand-over runs.
   - It is safe: it writes through the same live meter, its reserve throws before the account opens (run-budget.ts:217), and `restart()` leaves `disclosure-` reservations alone. But the text and reading (8) should say so. Replacements 1, 2, 9, 10, 11.
2. **D4 depends on how the latch is built (hunt 4).** If the latch refuses every `open` after `revokeAll()`, mutant D4 survives and AC6 cannot pass. If the latch marks each slot as it is taken, and `open` reads only that mark, D4 and D5 each fail on their own. Replacement 6.
   - The latch itself is sound, and this answers ruling 4's question: no production path serves exports after `drain`. `drain` stops admission, drains the engine, stops every role and enters `stopped` (supervisor.ts:475–490). A restart builds a new engine.
   - The landed tests that drain go on with a fresh engine (engine-resume.test.ts:100, :146; recovery-support.ts:122), and no plaintext export passes at 1710eba4.
3. **The release ids change T94n.9's end.** The per-try ids `-release-<n>` would replace T94n.9's committed `op-disclosure-<decision id>-release` on the path that does not hold the run. Keep that id for try 1, and count `reservation_closed` as released, as run-leases.ts:125 does. Mutant G2 is still killed. Replacement 5.
4. **AC2 has no stop clause for a failed resume.** No landed case resumes a lease-world run without `modelPolicy`. Add a stop clause for a resume that is refused or does not complete. Replacement 7.
5. **A mis-tag.** "T94n.9's held check reads the run's entry [T94n.9]" describes new behaviour from this ticket, not T94n.9's. Replacement 3.
6. **An unspecified case.** A held run whose exit has settled while its handle is still listed has no kept entry, and the draft does not say what happens. Make it take the path for a run the engine does not hold, after its exit settles. Replacement 4.
7. **ADR-364's header (optional).** Also cite ADR-342 :117, which gives decision 9 to T94n.9. Replacement 8.

```
C: «T94n.9's per-run order keeps any export of the run from overlapping the resume: `resumed` takes the run's slot before its `claim`, after waiting out an in-flight export [T94n.9]. So no rival writer steps on the account meanwhile.» ⇒ «T94n.9's per-run order keeps every export begun before the resume from overlapping it: `resumed` takes the run's slot before its `claim`, after waiting out an in-flight export [T94n.9]. It frees the slot at `keep`, which can precede the drive's admission, so a held-branch export (deliverable 2) begun then may step on the account while the hand-over runs. It steps through the same live meter, never a rival journal: before the account's open its reserve fails (the committer throws, `run-budget.ts:217`), and after it `restart()` leaves its `disclosure-` reservation alone, each step retrying `revision_stale`. So no rival writer steps on the account meanwhile.»
C: «once the account is open and before anything else steps on it,» ⇒ «once the account is open and before any recovery act or resumed grant,»
C: «T94n.9's held check reads the run's entry [T94n.9].» ⇒ «The held branch reads that entry once T94n.9's held check finds the run held [T94n.9].»
C: «and an export waiting on a resume that is refused takes the unheld path.» ⇒ «and an export waiting on a resume that is refused takes the unheld path. A held run with no kept entry (its exit settled, its handle not yet gone) takes the unheld path once its exit has settled, never a gate without a meter.»
C: «each under its own operation id (`op-disclosure-<decision id>-release-<n>`), since a retried id with a new revision is refused `operation_conflict` (`meter.ts:589–606`, :620).» ⇒ «each under its own operation id, since a retried id with a new revision is refused `operation_conflict` (`meter.ts:589–606`, :620): the first T94n.9's `op-disclosure-<decision id>-release` [T94n.9], so the unheld path's one try is unchanged, and each later one `op-disclosure-<decision id>-release-<n>`. A `reservation_closed` answer counts as released, as in `settle` (`run-leases.ts:125`).»
C: «A marked slot's `open`, and the `open` of a slot taken after it, is refused `authority_revoked` before the gate's `reserve`, so nothing is reserved or decrypted.» ⇒ «The latch marks each slot as it is taken, and a slot's `open` reads only its own mark, so D4 and D5 each fail alone: a marked slot's `open`, and so the `open` of a slot taken after the latch, is refused `authority_revoked` before the gate's `reserve`, so nothing is reserved or decrypted.»
C: «  - AC2's precondition fails;» ⇒ «  - AC2's precondition fails, or its resume without `modelPolicy` over the lease world is refused or does not complete for a cause other than this ticket's settlement;»
C: «which ADR-342's Revisit trigger (:155) and ADR-362's consumer line give T94n.9» ⇒ «which ADR-342 (:117, and its Revisit trigger at :155) and ADR-362's consumer line give T94n.9»
C: «between the gate's view and its reserve;» ⇒ «between the gate's view and its reserve. One begun after a resume's `keep` may step on the account while the hand-over settles, through the same live meter: its reserve fails before the account's open, and `restart()` leaves its reservation alone after it;»
L: «when the run's guard moves the book between the gate's view and its reserve» ⇒ «when the run's guard moves the book between the gate's view and its reserve, and one begun after a resume's `keep` may step on the account while the hand-over settles, through the same live meter, its reserve failing before the account's open and its reservation left alone by `restart()` after it»
N: «So the hand-over's settlement follows any export of the run, held-branch exports included, and» ⇒ «So the hand-over's settlement follows any export begun before the resume, held-branch exports included; one begun after `keep` may overlap it on the same live meter (contract, deliverable 1); and»
```

**Operator points**
- The latch is safe in production, because `drain` always ends with every role stopped. If an engine is ever reused after `drain`, every plaintext export on it would be refused; that would need a ruling.
- T94n.9's AC7 (not yet landed) must not use `drain` and then export on the same engine. If it does, the latch refuses that export and the "other landed assertion" stop clause fires.
- A held run's reserve can still be refused `disclosure_budget_exhausted` when the run is moving its account at the same moment. Reading (8) already records this, and AC3 avoids it because its run is parked in an approval wait.

**Writes:** nothing was written outside `/private/tmp/claude-501/s/868447919166/scratchpad/T94n.9a-review-2/`, and that directory is now deleted. Git use was `show`, `ls-tree` and `grep` at 1710eba4, plus the one `archive`; no tests, builds or network.