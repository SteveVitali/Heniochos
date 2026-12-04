REVIEW REVISE
T94n.2a final review, round 2. Every input's hash matched: the START f2fb5ecf…, the contract dc7e780c…, ledger-lines 0fcd72ca… and notes add37585…. Every claim was checked against 0f09dfdd through `git show`, one file at a time.

**Findings**
1. **Blocking (a security check stated wrongly).** None of case (d)'s mutants fails case (d).
   - The batch names only the unanswered ordinals (deliverable 2, "every such call"; contract:555, "the batch over the unanswered ordinals"). `dispatch`'s answered-ordinal rule also leaves call 1 out (contract:160).
   - So each guard hides the other's mutant. "The batch over every restored call" still loses call 1 at `dispatch`. "`dispatch` without the rule" is never reached, because the batch never names call 1.
   - As a result, contract:376 ("Each named mutant fails its case") cannot be met, and contract:448 cites case (d) with a mutant that case (d) does not catch.
   - The fix is one mutant that drops the answered set at the restore, which defeats both guards. `dispatch`'s rule alone stays case (c)'s mutant (contract:212).
2. **Advisory.** In case (d), the stop called inside call 1's `execute` aborts `ctl.cancel` synchronously (kernel.ts:3096–3102), so the cancel racer wins `bounded` (control.ts:72–102; kernel.ts:2017–2037).
   - Call 1's kernel outcome is therefore `cancelled`, with `kernel.interrupt.applied` (kernel.ts:1333–1334, :2032), not the plane's answer.
   - The case's assertions still hold. The contract should say this so the worker does not assert the plane's result.
3. **Advisory.** The composed crash case asserts `load`, `mint` and `revoke`, and the host-stop case asserts "nothing minted".
   - Both need `backend({ brokerHop: true })` (composed-support.ts:209–230), as F6 sets it (engine-held-answer.test.ts:364).
   - Without it the backend's record states no broker hop, and the host-stop case's check passes trivially.
4. **Advisory (cites).** `catchUp` is :1206–1233, not :1206–1230 (contract:90 and :513). `resumeRun` is :2942–3074, not :2942–3060 (contract:99).

**Checked and holding**
- **Settled points 1 to 6** are consistent with the code. Review 1's 15 replacements are applied: R1 to R14 in the contract, and L1 in D-T94n.2a-1's cell. Ruling 4's re-cites hold, apart from finding 4.
- **Security.**
  - A restored call reaches an executor only through `effect` (:1905–1971).
  - The answered-ordinal rule and `dispatch`'s reset (:2179–2181) prevent a second dispatch.
  - The kept-turn test catches a later turn.
  - At C0 the helper answers nothing once an intent or rejection follows the close, so it fails safe.
- **Each case can be reached.**
  - Case (b) stops in the strategy, and `dispatch` breaks at :2199–2201.
  - In the composed crash case, the second intent group is step 2's decide group, because `requestOf` declares no workspace (composed-support.ts:489–541).
  - In the host-stop case, `commit` refolds `ks` (:1245), so the stop's record (:2656–2679) closes the turn `suspended` and adds no `error` step close.
  - The interim case crashes after call 1's settle. The reasoning for not using `settleOf` is correct.
  - Every case's probe state is correct (support.ts:798; kernel.ts:775).
- **Other hunt items.** No case needs any of T94n.2b's three items. No landed case changes. The seam beside `usage` (:1883) touches nothing T94n.2 added. The census is unchanged. Version moves are right: `kernel` 0.12.0 to 0.13.0, and `sdk`'s peer `^0.12.0` (package.json:44) is the only dependant. The `TESTS` anchor is live-safety.test.ts:231. D-T94n.2a-1 has 7 cells, and no row flips.
- **Size:** 689 / 1,171; checkpoint 302 (513); stop past 767 (1,750 × 302 / 689). These replacements leave it unchanged.
- **Validator:** run once in tree mode, on an archive of 0f09dfdd with every block placed exactly once. It exited 0 with 0 violations and 77 warnings: the 76 accepted lines plus `~ reqindex: ticket 095n_T94n.2a__resumed-proposed-calls.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`. There is no `nextTicket` line. The PHASE LOG line is 1,670 bytes filled, and the Plan extensions line is 4,996 bytes.

```
«**Mutants:** the batch over every restored call (call 1 proposed and decided again, a second intent on the record); `dispatch` without the answered-ordinal rule.» ⇒ «**Mutant:** the restore without the answered set, so neither the batch nor `dispatch` leaves call 1 out (call 1 proposed and decided again, a second intent on the record). Either guard removed alone is masked by the other here; `dispatch`'s rule alone is case (c)'s mutant.»
«Cases (c) and (d), with the mutant that dispatches an answered ordinal.» ⇒ «Case (c), with the mutant that dispatches an answered ordinal; case (d), with the restore that drops the answered set.»
«Call 1 is dispatched and settled, and its `execute` stops the run `host_shutdown`, so the batch breaks before call 2.» ⇒ «Call 1 is dispatched and settled, and its `execute` stops the run `host_shutdown`, so the batch breaks before call 2. The stop wins `execute`'s race (`kernel.ts:2017–2037`; `control.ts:72–102`), so call 1's kernel outcome is `cancelled`, with `kernel.interrupt.applied`, though its `execute` ran once.»
«in step 1 and stop at step 2's close, as T94n.1a's and T94n.2's cases do.» ⇒ «in step 1 and stop at step 2's close, as T94n.1a's and T94n.2's cases do. Both run over `backend({ brokerHop: true })` (`composed-support.ts:209–230`), as F6 does (`engine-held-answer.test.ts:364`), so the crash case reaches `load`, `mint` and `revoke`, and the host-stop case's "nothing minted" is not vacuous.»
«`catchUp` (:1206–1230);» ⇒ «`catchUp` (:1206–1233);»
«`catchUp` (:1206–1230) never» ⇒ «`catchUp` (:1206–1233) never»
«`resumeRun` (:2942–3060)» ⇒ «`resumeRun` (:2942–3074)»
```

**Operator points**
- **The `sdk` helper's fail-closed paths are untested.** No case or mutant covers a ref the store cannot read or another stored form. Case (f) covers only the kernel's side of a throw.
  - A direct case of the internal helper would fit the existing pattern: `sdk` tests already import `../src/defaults/` helpers (composed-dispatch.test.ts:22).
  - It costs about 25 lines (43 at 1.7×), for a total of about 714 / 1,214, still under 1,750.
  - It reopens settled point 6, so I propose no replacement; it is your call.
- **Finding 1 is blocking only as a misstated security check.** It changes no source the worker builds.

**Writes:** Nothing in the repository and nothing outside my directory. I wrote only in `/private/tmp/claude-501/-Users-stevenvitali-Heniochos/4a8458b2-ffe3-4b5d-8922-5b9ce31e1298/scratchpad/T94n.2a-review-2/`: the archive copy, the `mktemp` shim, the placement script, and the validator's report, output and warning lists. I deleted the directory after the single run and confirmed it is gone.