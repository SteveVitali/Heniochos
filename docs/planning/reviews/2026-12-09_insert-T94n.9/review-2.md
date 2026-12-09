REVIEW REVISE — the T94n.9 round-2 drafts (contract 40f26907…, ledger-lines 8a6d714e…, notes 2c543613…), read at c70423f1. The START matched its SHA256 and every input matched its hash.
Findings:
1. BLOCKING (hunts 2–3). The registry's `erase` (:89–91) stops only opened disclosures, so an export between its slot (taken at `decide`) and its `open` is never stopped. T70 does not see the erasure, because `generations` reads an index that only `decide` refreshes, and the hook (:108) resolves at once. The export then reads content before `base.erase` destroys the keys. Its `retire` waits for `serially`, and its handoff can land after the coordinator has asked the destination to erase (`ledger/src/erase.ts:567`, then :586–637). No report lists it, since its provenance is refused `scope_frozen`. So plaintext passes the erase check (REQ-SEC-716, REQ-PLAT-528), and :108's "No handoff starts after it" is false. Fix: R2–R8, which mark unopened slots, refuse their `open` before `reserve`, and add the E2 leg and mutant.
2. BLOCKING (hunt 4, design point 1(f)). In :94, `resumed` checks for an export and then awaits `claim` (:430–439 awaits `ended` and `exit`). An export decided during that await sees no handle and no resume, so it rebuilds the meter and reserves. The resume then rebuilds the same account. A stale append, or a release refused `revision_stale`, leaves the reservation held. Fix: R9, which takes the slot before `claim`, with no await between the check and the take.
3. Advisory (hunt 10). :77 cites `composed-engine.ts:443–455`, which is `serially` and the maps; the owner index is at :450–472. Fix: R1.
4. Advisory (hunt 10). AC3 :158 cites `governance.ts:741–746`, `base.erase`'s own quiesce, which runs after the hook. The leg's freeze is the coordinator's step 3 (`erase.ts:538–543`), before the hook, and that is what makes `scope_frozen` deterministic. Fix: R10.
5. Advisory (hunt 4). The stop clause at :373 would trip on a run whose account was never opened (`view` answers `account_not_open`, and the gate already fails that closed). Fix: R11.
6. Advisory (hunt 3). :396's interim leaves out that the landed `drain` (:915–935) never reaches an export in flight. Notes § 6 and § 11.9 already say so. Fix: R12.
7. Advisory (hunt 12). :415 leaves out FIX.2's 2.2; fix: R13. The size arithmetic checks: 569 × 2.8 = 1,593; 156 × 2.8 = 437; stop past 480; headroom 157; passes 1,750 only past 3.08×.
   - R2–R9 add about 5 `src` and 8 case lines, about 36 at 2.8 times. That is inside the headroom; the checkpoint becomes about 161/451, stopping past about 484.
   - AC5 (46, 129 at 2.8 times) is the smallest move: the provenance code it checks is the kernel's, already landed.
8. Advisory (hunt 11). The D-T94l.1-1 insert note says the empty `exports` and the absent signal source "stay REC.2's". The 2026-12-03 note gave them to T94n.9, and no ruling moves them. The substance is right (ADR-326 decision 9 marks them "for REC.2", and neither part feeds `exports`), so R14 states that basis.
9. Seam (hunt 6). T94n.9a's revision must change these lines of `inserts/T94n.9a/r1-applied/…`:
   - :5 Depends on: add FIX.0, FIX.1 and FIX.2.
   - ADR numbers: ADR-361 → ADR-363 at :22, :97, :239–240 and :320; ADR-362 → ADR-364 at :232 (which also says "T94n.9 takes ADR-363") and :341.
   - :54: AC3's drain leg is no longer T94n.9's.
   - :115–117 and :209–210: drop CONDITIONAL. AC6 must write the drain leg and D1 in full, because T94n.9's AC3 no longer carries them. :116's "deliverable 2 … `drain` half" is gone.
   - :245 and :320: D-T94n.9-1 → D-T94n.9-2.
   - :56–65: re-anchor from be20d9a3 (`keep` :533–550, `resumed` :556–581, `engineRelease` :769, `drain` :915–935).
   - :363: re-price.
   - `revokeAll()` must also mark unopened slots, as R2 does; otherwise finding 1's gap reopens at `drain`.
Clean: hunt 5 (form (a), and the assertion before and after); hunt 7 (D-T94n.9-1 is exact, kind F, owner T94o, and nothing depends on the hang); hunt 8 (`sdk` 0.17.0 → 0.17.1, nothing else); hunt 9 (census); the parked cancel appends nothing on the account, so it needs no slot. The records are right: chain row, the Plan extensions line (forty-fourth, names T94n.9a), CURRENT STATE, AC9's ADR numbers (each checked against ADR-353 to ADR-362), dates, and the two flips. Host safety is clean.
```
C: «`composed-engine.ts:443–455`» ⇒ «`composed-engine.ts:450–472`»
C: «and resolves only when each T70 revoke has, so after any in-flight handoff.» ⇒ «and resolves only when each T70 revoke has, so after any in-flight handoff. It also marks every slot whose selection names a scope, opened or not (a slot names its selection's scopes from `decide`'s one-run bound), and keeps those scopes: a marked slot's `open`, and the `open` of a slot taken later on a kept scope, is refused `generation_stale` before the gate's `reserve`, so nothing is reserved or decrypted.»
C: «No handoff starts after it, and keys» ⇒ «No handoff starts after it, an export decided but not yet opened among them (deliverable 1, the registry), and keys»
C: «by `erase`, `generation_stale`.» ⇒ «by `erase`, `generation_stale`. The registry's `erase` of a slot's scope before its `open` refuses that `open` `generation_stale`, with nothing reserved on the stub meter and nothing decrypted.»
C: «  - **Three source mutants** each fail a leg:» ⇒ «  - **Four source mutants** each fail a leg:»
C: «(E1: the destination's erase adapter reached before item 1's last chunk);» ⇒ «(E1: the destination's erase adapter reached before item 1's last chunk);\n    - the registry's `erase` stopping only opened disclosures (E2: the unopened export reserves and decrypts);»
C: «AC3 with R1, E1 and G1.» ⇒ «AC3 with R1, E1, E2 and G1.»
C: «R1, E1, G1, W1)» ⇒ «R1, E1, E2, G1, W1)»
C: «`resumed` (`composed-engine.ts:556–581`) waits for an in-flight export of its run before its `claim`, and an export waits for a resume between `claim` and `keep`.» ⇒ «`resumed` (`composed-engine.ts:556–581`) takes the run's slot before its `claim`, with no `await` between finding the slot free and taking it (it first waits out an in-flight export of its run), and frees it at `keep` or at its refusal. An export that finds the slot held by a resume waits for it, then meets the held check.»
C: «The scope is frozen first (`governance.ts:741–746`)» ⇒ «The scope is frozen first, by the erase coordinator's quiesce before the wrapper's hook (`ledger/src/erase.ts:538–543`)»
C: «the meter refuses a reservation on an ended run's account by any code» ⇒ «the meter refuses a reservation on an ended run's opened account by any code»
C: «and their interim is `drain` as landed, which stops the runs.» ⇒ «and their interim is `drain` as landed, which stops the runs; an export in flight runs to its end under its own decision and every check of its channel.»
C: «1.88 (FIX.1, 985 against about 523) and 1.77 (T94n.8a)» ⇒ «1.88 (FIX.1, 985 against about 523), 2.2 (FIX.2) and 1.77 (T94n.8a)»
L: «The empty `exports` and the absent signal source stay REC.2's.» ⇒ «The empty `exports` and the absent signal source, which that note also reads as T94n.9's, change at neither part: no C0 path feeds `exports`, so they stay readings for REC.2, as ADR-326 decision 9 records them.»
```
I applied all 14 replacements in order to copies; each old string occurred exactly once when its turn came.
Operator points: none. For the coordinator:
- (a) R2 keeps the erased scopes for the engine's life. That fails closed, but after a blocked erase it also refuses that scope's later exports. The alternative is to keep them only until `base.erase` settles.
- (b) Re-price for findings 1 and 2, or let the figures stand (finding 7).
- (c) Confirm R14's routing.
Validator, run once:
- Tree mode on an archive of c70423f1, with every insert block placed exactly once: chain row, contract, Plan extensions, CURRENT STATE, PHASE LOG, T95 note, the five notes, D-T94n.9-1. Fills: 2026-12-09T02:30:30Z, 2, c70423f, t94n-8a.
- Exit 0, no violations, 106 warnings: the 105 accepted lines, each seen, plus the one `reqindex` line for 095n_T94n.9 (as § 6 gives it). No `ledger` line and nothing else.
- The filled PHASE LOG line is 1,800 bytes.
Writes: nothing outside `/private/tmp/claude-501/s/868447919166/scratchpad/T94n.9-review-2/`, and that directory is now deleted.