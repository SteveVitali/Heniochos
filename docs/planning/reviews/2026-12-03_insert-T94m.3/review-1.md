REVIEW REVISE: T94m.3 review 1, read at e2a9fc1e. There are 2 blocking findings (one of them security) and 7 advisory ones. Nothing triggers the stop rule. The draft states the five settled points and carries them out. Apply the fenced block first, then F2's token map to every remaining occurrence.
1. **Blocking, security: the lane's release read.** After a lane commit, `sqlite.ts:889–893` sets `released` from any record whose `change.kind` is `recovery_release`, whatever its kind or stream. That is safe today, because every lane record is a hold record.
   - Once the lane admits `keystore.restore.applied`, a fact whose body carries that change releases the hold in memory. The ledger checks only the envelope, not what the body means (`append.ts:4`).
   - `releasedOnDisk` (:513–521) reads only the hold kind on the store's own system stream, so it still says held. The store then takes ordinary writes until it is reopened.
   - So the draft's claim that :889–893 reads a release "only for a `recovery_release` record" is wrong once the lane widens.
   - The lane at the store level also ignores `request.erase` and `request.blobs` (:730; `store.ts:103, :112`). `ledger.ts`'s ciphertext rule guards only the ledger path.
   - Fix: R1–R4. This adds about 15 lines at the earlier prices, which the figures' rounding absorbs.
2. **Blocking, records: "T107's AC3 and AC4" goes beyond the operator's answer.** AC3 has four injections, and AC4 includes a refused unauthorized override (`111_T107…:39–40`). Item 32 accepts two checks only: "restoring into a fresh installation and an authorized override".
   - Fix: AC34 and L:ROW. Then this token map, in the contract and ledger lines: «T107's AC3 and AC4» ⇒ «T107's two checks in AC3 and AC4». In ledger lines only: «its AC3 and AC4» ⇒ «its AC3's and AC4's two checks».
   - The T107 note (5.1) and the D-T84-1 note (6.1) are already exact. The filled PHASE LOG line becomes 1,625 bytes.
3. **Advisory: the restriction owner check.** Deliverable 2 makes it optional ("or the ADR says why not"), but its test-only case requires it. Make it binding, as T94l's erase `authorize` does (`engine-governance.ts:189–197`): OWN.
4. **Advisory: the closed-session citation.** A closed session is refused `not_authenticated` by the guarded identity (`composed-engine.ts:299–310`), not by `identity.ts:232–240`, which refuses only a client-built copy: CLS.
5. **Advisory, stop rule: the input member's type.** It will likely need a named type, as `exports` took `ExportDestination` (`sdk/src/index.ts:80`). The seam forbids any other `sdk` export print change, so as written the worker would stop on it: EXP1, EXP2.
6. **Advisory: T94m.1's held-store case.** It runs over a stand-in store whose descriptor reads `recoveryHold`. Once the refusal is narrowed, its restore reaches real custody, so the changed assertion should be stated: HSC.
7. **Advisory, security wording: when the restore is applied.** Custody applies a restore before its fact commits [T94m.1]. The draft is right to promise only that no restore *answers* without its fact. State what a refused commit leaves behind: APP.
8. **Advisory, records: two notes repeat landed text.**
   - Note 6.2's first sentence repeats D-T84-5's note of 2026-12-03.
   - Note 5.2's stated cause repeats T95's note at :124, with worker ruling 1's path and SHA256.
   - Fix: L:62 and L:52.
9. **Advisory: a missing mark.** Deliverable 1's composed case rests on T94m.1's recorder but carries no [T94m.1] mark: MK.

**These hold, with no change needed:**
- **The lane:** form (b) is one commit-level condition. Maintenance and migration commits stay refused (:730), the system stream's lane is unchanged, and `ledger` takes a patch because no export changes.
- **The narrowing** opens only the restore. The ratchet and T94m.1's four other operations stay refused.
- **`authorize`** refuses override and restrict. It refuses the hold after its port check (:1023–1032), and the release answers `hold_missing` (:1108–1115). T94l's surface case only moves to `not_authenticated` and keeps `seam_missing`.
- **The ports** bind only when the store reads `recoveryHold` and the input is given.
- **The `sdk` major** is right: `LiveCoreDeps` is exported, while `GovernanceInputs` and `EnginePlaneInputs` are not.
- **The test-only identity** is test support only, and the scan gets its check and mutant. No change is an `authority` or `contracts` change in disguise.
- **The census** is untouched: `census-world.ts:612–615` builds its own composition. Host safety is complete.
- **T94m.1's review 1:** findings 2, 3, 5, 7 (D9) and 8 are resolved.
- **The size** arithmetic checks: 843; 1,433; 467/794; 970; 2.08 times. The checkpoint is right, and the cut is a clean seam with a fail-closed interim.
- **The records** are in form: the chain row, the Plan extensions line, the PHASE LOG line (1,611 bytes filled), CURRENT STATE, and D-T94m.3-1 with seven cells.
```
R1: «The ciphertext rule keeps any erase off it (`ledger.ts:1022–1045`), and a lane commit is read as a release only for a `recovery_release` record (:889–893).» ⇒ «Such a commit carries no `erase` and no blob (`store.ts:103, :112`), at the store as under the ciphertext rule (`ledger.ts:1022–1045`). The release read after a lane commit (:889–893), which today takes any record whose change is `recovery_release`, is narrowed to the `data.policy.changed` records on the own system stream that `releasedOnDisk` reads (:513–521), so a restore fact never releases the hold, even in memory.»
R2: «the fact beside another record, the fact on a recovered stream or on a run stream, and a maintenance commit. The case fails against a mutant lane admitting every `keystore.*` kind» ⇒ «the fact beside another record (a hold record among them), the fact on a recovered stream or on a run stream, a maintenance commit, and the fact with an `erase` or a blob. A fact whose body carries a `recovery_release` change leaves the store held: `describe().recoveryHold` stays true and a run's write is refused `recovery_hold`. The case fails against a mutant lane admitting every `keystore.*` kind, and against a release read that ignores the record's kind»
R3: «with the lane mutant failing and T84's held-store case holding» ⇒ «with the lane mutant and the release-read mutant failing, no restore fact read as a release, and T84's held-store case holding»
R4: «- no other record is admitted in the hold lane: deliverable 1's `ledger` case, and its lane mutant;» ⇒ «- no other record is admitted in the hold lane, and no restore fact releases the hold: deliverable 1's `ledger` case, and its lane and release-read mutants;»
AC34: «T107's AC3 and AC4 are therefore later-phase (C1) items» ⇒ «T107's two checks that need it, AC3's restore into a fresh installation and AC4's authorized finite override (HOST-08a), are therefore later-phase (C1) items»
L:ROW: «T107's AC3, a restore into a fresh installation, and its AC4, HOST-08a's authorized finite retention override» ⇒ «the restore into a fresh installation among T107's AC3 injections, and HOST-08a's authorized finite retention override in its AC4»
OWN: «as T94l's erase `authorize` checks each scope's owner, or the ADR says why not, for REC.2.» ⇒ «as T94l's erase `authorize` checks each scope's owner (`engine-governance.ts:189–197`), and the ADR marks the reading for REC.2.»
CLS: «So a closed session, or a copy its client built, is refused `not_authenticated` first (`identity.ts:232–240`)» ⇒ «So a closed session (the guarded identity's check, `composed-engine.ts:299–310`) or a copy its client built (`identity.ts:232–240`) is refused `not_authenticated` first»
EXP1: «or any `sdk` export's print but `LiveCoreDeps`';» ⇒ «or any `sdk` export's print but `LiveCoreDeps`', beside which the input member's type may be one new type export in `ExportDestination`'s form (`sdk/src/index.ts:80`; ADR-324), named in the ADR;»
EXP2: «`pnpm api`'s drift reads the input member as the only print change» ⇒ «`pnpm api`'s drift reads the input member, with its one type export if it has one, as the only print change»
HSC: «its four other operations stay refused before custody is called, and its restore's assertion follows the narrowing.» ⇒ «its four other operations stay refused before custody is called, with the KEK epoch and master generations unchanged, and its restore now reaches custody, which refuses a file that is no keystore backup `backup_unreadable` (`custody.ts:1021–1049`) and records nothing.»
APP: «So no restore's answer, and so no hold, names a generation whose fact is not committed.» ⇒ «So no restore's answer, and so no hold, names a generation whose fact is not committed. Custody applies the restore before its fact commits, so a refused commit leaves a restore applied and unrecorded, as T94m.1's ADR reads a non-idempotent operation [T94m.1]; the hold records none, and a retried hold restores again, its generation superseding (ADR-190).»
L:62: «T94m.3 (95m, after T94m.2) is inserted as `095m_T94m.3__retention-ports-and-held-store.md`. At C0 production refuses» ⇒ «T94m.3 is inserted, as this row's note of 2026-12-03 names it. At C0 production refuses»
L:52: «, since no C0 principal session carries `data.policy` or `data.erase` (`PRINCIPAL_METHODS`, SD-110; the coordinator's worker ruling 1 for T94l, `2026-12-02-T94l-worker-ruling-1.txt`, SHA256 `f3a9d195358dd57916efbda390aad4f724a666b328c2b87fdbab8fdd88705455`)» ⇒ «, for the cause the note of 2026-12-02 on ruling 2 for T94m gives, which holds for `data.erase` too»
MK: «under deliverable 3 it records no hold;» ⇒ «under deliverable 3 it records no hold [T94m.1];»
```
**Operator points:** one, which the coordinator should confirm first. If T107 drives AC3's two erase injections through the composed erase coordinator, they meet the same C0 refusal (no session carries `data.erase`; ADR-325; D-T94l-1 (6)). Item 32 did not name them.

**Validator:** one run, about 00:57Z, on a fresh `git archive e2a9fc1e` copy.
- **What the copy held:** a T94m.2 stub row and contract, then the T94m.3 contract and row, the Plan extensions, PHASE LOG and CURRENT STATE lines, notes 5.1 and 5.2, notes 6.1 to 6.3, and row D-T94m.3-1. Fills were stamped 2026-12-03T00:56:40Z.
- **Result:** exit 0, no violations, 72 warnings. They are the 69 accepted lines, all present; 095m_T94m.3's `reqindex` line, byte-equal to ledger lines § 7; the stub's `reqindex` line; and `nextTicket 'T94m.3' … ('T94m.1'…)`. Nothing else.

**Writes:**
- I wrote only in `…/scratchpad/T94m.3-review-1/` (a `mktemp` shim, an apply script, the archive copy, the validator's output and its temp files), and deleted it at 2026-12-03T00:59:14Z.
- Every git command was `show`, `ls-tree`, `grep` or `archive` at e2a9fc1e.
- I also read `BUILD/inserts/T94n-split/carries-r2.md`, after checking its hash against the pinned one, to check decision 5.