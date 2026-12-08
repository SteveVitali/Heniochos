REVIEW REVISE
Findings are at 68f48f9a. C is the round-2 contract, L its ledger-lines, N its notes.
1. **BLOCKING (Hunt 1, security).** `load` builds receipts from bodies that nothing validates. The store checks only the envelope (`append.ts:4`). The kernel runs `add` inside `load`'s success callback (`engine.ts:150–165`), and a throw there leaves `ready` rejected for every later engine call. One revision-2 body without `submission.operation` stops the engine for good. A header naming another principal's or another scope's operation, or carrying `parent`/`forkOf`/`continues`, would be indexed under a key it does not own. `add` keeps the last receipt per key (:152–155), so a retry could be answered with another submission's run. Fix (C:72, :80, :81, :120): `createRun` refuses a malformed submission; `load` skips such headers and never throws on them; `record` compares canonically; AC2 gains the cases. Replacements 1–4.
2. **Advisory (Hunts 3, 6).** C:86's wrap sentence is wrong in three places:
   - There are no caller `causes`. The kernel passes four arguments (`kernel.ts:1078`; `assembly.ts:64–71`).
   - The fifth argument reaches `ledger` only through `run-model.ts:174–181`'s spread, past `contracts`' four-parameter `Ledger.createRun` (`run/seams.ts:154–159`). run-model.ts belongs in Load.
   - The wrap must add the submission to its own run's header only. "An inline composition" is the wrong example: an inline-definition `runs/start` writes revision 2.
   Replacements 5–6.
3. **Advisory (Hunt 2).** The kernel takes the schema digest over a JSON round trip of the params schema (`engine.ts:89`, :142). `accepted` is `recordOf(end)` = `{stream, seq, hash}` (`methods.ts:105–106`). Replacements 7–8.
4. **Advisory (Hunt 8).** AC4 cannot run as written:
   - The committer's key is closed once the committer holds it (`composed-engine.ts:370–377`), so no test can recompute the commitment.
   - The header holds no schema digest.
   Replacement 9.
5. **Advisory (Hunt 10, wrong anchors):**
   - `mutate` is `engine.ts:191–283`, not :187–272.
   - `requestCommitment()` is `identity.ts:154–163`; :164 is the Schema.
   - The kernel's `start` passes the operation at `methods.ts:228–238`.
   - `composed-engine.ts:11` ("`receipts` is an in-memory journal, T94n's seam") is a comment deliverable 4 must list.
   Replacements 10–14.
6. **Advisory (Hunt 10, moves; no replacements).** At 68f48f9a, `composed-run.ts` has:
   - `BuildOptions` :339–359, `startCensusRun` :475–482, `startRun` :485–564 (`kernel.start` :537), `admitting` :2025–2057;
   - also: `launch` :655–693 and composed-engine.test.ts AC1 :44–71.
   `kernel`, `ledger`, `contracts` and composed-engine.ts are otherwise unmoved. Re-anchor at T94n.6a's close.
7. **Advisory (Hunt 11).** The slug also appears in T95's amendment note (L:58), which notes § 12 point 1 omits. Ruling 3 point 2's "T117's amendment note" has no counterpart in the drafts; it reads as a slip for T95's. Replacement 15.
Confirmed:
- Hunt 3: per-key serialization (`engine.ts:391–400`) stops the kept request being overwritten.
- Hunt 4: the other six methods' receipts are already lost on restart, and no landed case relies on them; this is REC.2 reading 1.
- Hunt 5: the `contracts/engine` import adds no graph edge or admission.
- Hunts 6–9: source order, versions (contracts 0.35.7, ledger 0.18.0, `^0.18.0`, sdk and lockfile unmoved), landed assertions, census unchanged.
- Hunt 12: size 1,333 is credible; F1 adds about 20 lines and stays under 1,750.
```
C: «without it, at revision 1 exactly as today.» ⇒ «without it, at revision 1 exactly as today. A `submission` that does not hold an `OperationRef` and a `RequestCommitment` in form, or whose `operation.scope` or `request.scope` is not the store's scope, is refused with an `AppendError` before anything commits.»
C: «A revision-1 header, another scope's commitment, or a header with no end or no plan binding gives no receipt.» ⇒ «A revision-1 header, a `submission` not in `OperationRef` and `RequestCommitment` form, an `operation.scope` or `request.scope` other than the journal's scope, an `operation.principal` other than the body's `principal`, a header with a `parent`, `forkOf` or `continues`, or a header with no end or no plan binding gives no receipt, and none of them an error: the store checks no payload against its schema (`append.ts:4`), and the kernel calls `add` inside `load`'s fulfilment callback, where a throw leaves `ready` rejected for every later call (`engine.ts:150–165`). For one operation the kernel keeps the last receipt `load` returns (`engine.ts:152–155`).»
C: «whose `submission` equals the receipt's» ⇒ «whose `submission` canonically equals the receipt's»
C: «it gives none for a revision-1 header, another scope's commitment, or a header with no end.» ⇒ «it gives none, and throws for none, for a revision-1 header, another scope's commitment or operation, another principal's operation, a header with a `parent`, `forkOf` or `continues`, a header with no end, or a revision-2 body whose `submission` is malformed (served by a stub `LedgerStreamReader`, since `createRun` refuses one, committing nothing, which the case also shows); the mutant, a `load` that keeps a malformed body, fails.»
C: «`composed-run.ts` (`BuildOptions`» ⇒ «`run-model.ts` (`ledger` as `KernelDeps["ledger"]`, its `createRun(...a)` spread, :174–181); `composed-run.ts` (`BuildOptions`»
C: «The `admitting` wrap (:2000–2032) adds it to `createRun`'s fifth argument, keeping the caller's `causes`. A run with no submission (a census run, a child, a fork, an inline composition) writes revision 1 as today.» ⇒ «The `admitting` wrap (:2000–2032) passes it as `createRun`'s fifth argument (`ledger.ts:284–290`) for its own run's header only, one with no `parent`, `forkOf` or `continues`. The kernel passes four arguments (`kernel.ts:1078`; `assembly.ts:64–71`), so there are no caller `causes` to keep, and the fifth reaches `ledger` through `run-model.ts:174–181`'s spread past `contracts`' four-parameter `Ledger.createRun` (`run/seams.ts:154–159`). A run started outside the engine (`startComposedRun`, `startCensusRun`, a child or a fork) writes revision 1 as today.»
C: «digest: digest(runs/start's params schema) }` from `ENGINE_METHODS` (the kernel's own derivation, `engine.ts:135–144`)» ⇒ «digest: digest(json(<runs/start's params schema>)) }` from `ENGINE_METHODS`, `json` being the kernel's JSON round trip (the kernel's own derivation, `engine.ts:89`, :142)»
C: «as a record reference; `targets: []`;» ⇒ «as `recordOf`'s `{ stream, seq, hash }` (`methods.ts:105–106`); `targets: []`;»
C: «AC3's case recomputes `binding.schema.digest` from `ENGINE_METHODS`, and the commitment through the engine's committer over the retry's request, each equal to the header's.» ⇒ «AC3's case recomputes `binding.schema.digest` from `ENGINE_METHODS` as the kernel does (`engine.ts:89`, :142), equal to the replayed receipt's, and finds the header's `submission.request` equal to both answers' `binding.requestDigest`, which the engine's committer computes (`engine.ts:388`); its key is closed once the committer holds it (`composed-engine.ts:370–377`), so no case recomputes the commitment itself.»
C: «`mutate` :187–272» ⇒ «`mutate` :191–283»
C: «`requestCommitment` (:164)» ⇒ «`requestCommitment` (:154–163)»
C: «(`requestCommitment()`, `identity.ts:164`)» ⇒ «(`requestCommitment()`, `identity.ts:154–163`)»
C: «`methods.ts:229–236`» ⇒ «`methods.ts:228–238`»
C: «`composed-engine.ts` :836's comment goes with the journal it names;» ⇒ «`composed-engine.ts` :836's comment goes with the journal it names, and :11's ("`receipts` is an in-memory journal, T94n's seam") is reworded;»
N: «Renaming touches the Run line, the chain row, the Plan extensions line, the DEFERRALS notes and the accepted-warning line, each by the slug alone.» ⇒ «Renaming touches the Run line, the chain row, the Plan extensions line, T95's amendment note, the DEFERRALS notes and the accepted-warning line, each by the slug alone.»
```
**Validator.** Ran once, tree mode, 2026-12-08T00:40:02Z–00:40:46Z.
- Result: exit 0, no violations, 90 warnings.
- These are the 85 lines of accepted-warnings.txt (it already holds T94n.5a's `reqindex` line; the START said 84), the `reqindex` lines of T94n.5b, T94n.6 and T94n.6a, the T94n.7 line (byte-equal to L § 6), and the expected `ledger` line ('T94n.7' not lowest, 'T94n.5a'). No other.
- Placement: each block placed once, in order.
- Fills: clock stamp 2026-12-08T00:39:53Z; `<date>` 2026-12-08; base a1b2c3d; rounds 2. The Plan extensions bullet's lead and T95's "line of" took the full stamp, as the landed lines do; the validator reads neither.
- The filled PHASE LOG line is 1,591 bytes, as notes § 10 says. It does not contain the slug, so the rename leaves it unchanged.
- The UTC date is now 2026-12-08.

**Coordinator points**
- (a) **D-T77-4: recommend a flip at the close.** AC3 meets the closing evidence for `runs/start`. Route its note of 2026-11-25 and the store-wide lookup to D-T94n.7-1 readings 2 and 3. If ruled, AC8's first bullet becomes: «D-T77-4 flips DONE (AC3; its fence-record clause met at T94n.3, ADR-345), its note of 2026-11-25 and the store-wide lookup carried by D-T94n.7-1's readings 2 and 3;».
- (b) **ADR-312.** Its Revisit trigger says it "is then superseded by that insert's record", but C AC9 and notes § 12 point 7 keep it "as written". Rule either way:
  - ADR-357 takes BM-ADR-01's "Superseded by" line and restates decision 1's hold for the six other methods; or
  - AC9 says the trigger is met for `runs/start` alone and ADR-312 stays, not superseded, because decision 1 still holds those six (my preference).
- (c) Ruling 3 point 2's "T117" (finding 7).

**Operator points:** none.

**Writes:** I wrote only inside /private/tmp/claude-501/s/415467495153/scratchpad/T94n.7-review-1/ (the archive copy, place.py, the mktemp shim, the run's output and its 20 temporary files) and deleted the whole directory afterwards. I wrote nothing anywhere else.