REVIEW REVISE: T94m.3 review 2, read at 3de371ee. There is no blocking finding. There are 8 advisory findings, each with exact text below. The draft states the five settled points and carries them out, every review-1 finding is resolved (HSC by ruling 2's correction, which matches the landed stand-in), and nothing triggers the stop rule.

**Findings** (all advisory)
1. **Security, the `ledger` case's refusals.** The lane's condition excludes the store's own system stream, and :730 excludes a migration commit, but the case tests neither, and no recovery stream either. Some refusals only reach the lane at the store, because the ledger refuses first: an `erase` (`ledger.ts:1029–1045`), and a non-system kind on the system stream (ADR-329 decision 4). Fix: LC.
2. **Security, the release-read mutant can't fail as named.** Deliverable 1 narrows the read to `data.policy.changed` on the own system stream (`sqlite.ts:513–521`). Every lane commit is either hold records on that stream or restore facts on other streams. So a read that drops only the kind check, or only the stream check, behaves identically, and the `recovery_release`-body case can't catch it. Only today's read (:889–893) fails it. Fix: RR.
3. **Stop rule, the optional type export (EXP1).** It must join `reexports.test.ts`'s `ASSEMBLY` set (:155–214), because the no-mechanism check fails on an unclassed export (:244–255). But deliverable 4 and AC2 keep the export classes unchanged, and deliverable 6 doesn't list that file. Fix: RX1, RX2, TS.
4. **Stop rule, test support the restored-store world needs.**
   - The restored store has a new StoreId, but `composed` hands `compose` the fixed `SCOPE` (`composed-support.ts:371–379`), and `engineWorld` goes through `composed`.
   - T94m.1's held-store case still says the restore is refused, in its title (:220) and header (:9–10).
   - Deliverable 6 lists none of these changes. Fix: TS.
5. **Records, the refusal code in note 5.2.** `method_not_found` holds only for a retention change, or a hold with the input given. The other flows read:
   - a hold without the input: `seam_missing` (`governance.ts:1023–1027`);
   - a release: `hold_missing` (:1108–1115);
   - an erase: `forbidden` (`erase.ts:287`; ADR-325 decision 5).

   Fix: L:52b.
6. **Records, D-T50-4's "ends here."** At C0, production still writes no restore fact through governance, because the hold is refused before any restore. The draft's own REC.2 bullet and D-T94m.1-1's "narrowed" already say this. Fix: D50.
7. **AC8 under the conditional cut.** `sdk` 0.14.0 depends on deliverable 3's `LiveCoreDeps` member, which the cut moves out. Fix: V.
8. **Citation.** The existing-target refusal is at `sqlite.ts:1035–1040`; line :1034 only destructures the scope. Fix: C1, C2.

Findings 1, 3 and 4 add about 10 lines at the old prices, within the figures' rounding.

**These hold, with no change needed:**
- **The lane** is one commit-level condition admitting only `keystore.restore.applied`.
  - The fact beside a hold record is tested, and maintenance stays refused.
  - The narrowed release read and the store-level refusal of an `erase` or a blob are in place.
  - The lane mutant and the narrowing mutant each fail a case that otherwise passes.
- **The narrowing** opens only the restore, and only on a held store (`custody-recorder.ts:92–108, :224–231`).
  - Its fact commits before the answer (:110–152). A refused commit leaves a restore applied but unrecorded, which the draft states as ADR-329 decision 10's reading.
  - T94m.1's held-store case's change list (:235–237, :241, :243) is exact; :242 is unchanged.
- **`authorize` at C0:**
  - Production refuses every policy change.
  - A closed session (`composed-engine.ts:300–311`) or a client-built one (`identity.ts:232–240`) gets `not_authenticated`. A current one gets `method_not_found` (:342–354).
  - The hold is refused after its port check, and the release answers `hold_missing`.
  - T94l's surface case only moves to `not_authenticated`, and its hold stays `seam_missing`.
- **The ports** are bound only when the store reads `recoveryHold` and the input is given. `credentials` goes through the recorded `roles.ts:254` port. Both input types are internal, so `sdk`'s major is sized right.
- **The test-only identity** lives in test support only, and the scan check has its mutant.
- **Seam and census.** No change is an `authority`, `keystore` or `contracts` change in disguise. Nothing overlaps T94m.2's code or a T94n unit. The census is untouched (`census-world.ts:614–617`; ADR-329 decision 13). Host safety is complete.
- **Reading point.** Every file:line is right at 3de371ee except finding 8, and no [T94m.1] or [T94m.2] mark is left.
- **Size.** 873 at the old prices and 1,484 at 1.7 times check out. The rows sum to 1,485 and the by-file figures to 1,486.
  - At the landed ratios the range is 934 to 1,554. The ratios are confirmed: T94m.1 landed 1,208 against about 950, and T94m.2 1,062 against about 994.
  - The checkpoint (492, 836 at 1.7 times, stop past 986) is right, and the cut is a clean seam with a fail-closed interim.
- **Records:**
  - D-T94m.3-1 has seven cells and uses the operator's words.
  - The T107 note's erase sentence is ruling 1's, verbatim; it is re-pinned to abd6c016…8b8c, and item 32 is quoted exactly.
  - Notes 6.1 to 6.3 repeat no landed note, and the flip dates are handled.
  - The D-T94m.1-1 close note and its REC.2 bullet are T94m.3's to write, since it narrows readings 6 and 7.
  - The chain row, the Plan extensions line, the PHASE LOG line (1,668 bytes filled), the CURRENT STATE edit and ADR-334 are all right.

```
LC: «the fact on a recovered stream or on a run stream, a maintenance commit, and the fact with an `erase` or a blob.» ⇒ «the fact on the store's own system stream, on a recovered stream, or on a run or recovery stream, a maintenance or migration commit, and the fact with an `erase` or a blob. These go to the restored store's own `commit` with a `CommitRequest` (`store.ts:100–113`), since the ledger refuses some of them before the store (an `erase`, `ledger.ts:1029–1045`; a kind outside the system kinds on the system stream, ADR-329 decision 4).»
RR: «and against a release read that ignores the record's kind» ⇒ «and against the release read as it reads today (`sqlite.ts:889–893`), which takes any record whose change is `recovery_release`; a read that drops only the kind check, or only the stream check, is equivalent and cannot fail»
RX1: «`test/reexports.test.ts` holds the export classes exactly;» ⇒ «`test/reexports.test.ts` holds the export classes exactly, but for the input member's one type export, if it has one, which joins its `ASSEMBLY` set (:155–214), since its no-mechanism check fails on an unclassed export (:244–255);»
RX2: «and the export classes are unchanged.» ⇒ «and the export classes are unchanged but for the input member's one type export in `ASSEMBLY`, if it has one.»
TS: «the input's passage through `engine-support.ts`, `composed-support.ts` and `live-support.ts`; `erasingIdentity`'s extension; T94l's surface case's assertions and title; T94m.1's held-store case's restore assertions (`custody-recorder.test.ts:235–243`);» ⇒ «the input's passage, and the restored store's scope, through `engine-support.ts`, `composed-support.ts` and `live-support.ts` (`composed` gives `compose` the fixed `SCOPE`, `composed-support.ts:371–379`); `erasingIdentity`'s extension; T94l's surface case's assertions and title; T94m.1's held-store case's restore assertions (`custody-recorder.test.ts:235–243`), its title (:220) and its header's held-store clause (:9–10); `reexports.test.ts`'s `ASSEMBLY` set, by deliverable 4's one name only;»
L:52b: «meet governance's refusal before any record (`method_not_found` for a current session)» ⇒ «are refused before any record (a retention change, or a hold with T94m.3's input given, `method_not_found` for a current session; a hold without that input `seam_missing`; a release `hold_missing`, since no hold is recorded; an erase `forbidden`, ADR-325, decision 5)»
D50: «(ADR-329 decision 11), ends here;» ⇒ «(ADR-329 decision 11), ends here as that decision states it, though at C0 production still refuses governance's hold before any restore, as this ticket's REC.2 row reads;»
V: «`sdk` a pre-1.0 major for its input member, as approved (0.14.0 from 0.13.0);» ⇒ «`sdk` a pre-1.0 major for its input member, as approved (0.14.0 from 0.13.0), or, under the conditional cut, which lands no member, the move the gate sizes;»
C1: «which refuses an existing target (:1034–1039)» ⇒ «which refuses an existing target (:1035–1040)»
C2: «`restore_target_exists`, `sqlite.ts:1034–1039`» ⇒ «`restore_target_exists`, `sqlite.ts:1035–1040`»
```
**Operator points:** none new. AC3's two erase injections stay the coordinator's to carry, as note 5.1 says.

**Validator:** one run, 12:38:12Z to 12:38:47Z, with 19 GiB free.
- **What the copy held:** a fresh `git archive 3de371ee` with no stub row, plus the contract, every line and note the ledger lines place, and row D-T94m.3-1. Fills were stamped 2026-12-03T12:38:01Z, with `<rounds>` as 2.
- **Result:** exit 0, no violations, 71 warnings. They are the 70 accepted lines and 095m_T94m.3's `reqindex` line, byte-equal to ledger lines § 7. There is no `nextTicket` line and nothing else.
- **Not read in full:** the chain notes; the ADRs I didn't name above; T94l's and T94m's contracts; the T94m.1 and T94m.2 review records. I read the cited code, ADR-278, ADR-325, ADR-329 and ADR-331 directly instead.

**Writes:**
- I wrote only in `…/scratchpad/T94m.3-review-2/` (the `mktemp` shim, an apply script, the archive copy, the validator's output and its temp files), and deleted it at 2026-12-03T12:39:02Z.
- Every git command was `show`, `ls-tree` or `grep` at 3de371ee; `diff --stat e2a9fc1e 3de371ee` (one run with a width flag); two one-path diffs; or one `archive`.