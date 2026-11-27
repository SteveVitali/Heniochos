REVIEW REVISE

1. **Blocking: T89's oracle-controls case breaks once `ORACLE_CONTROLS` grows.** `verify.controls.oracle` loops over the whole table and fails any id that has no entry in `SUBJECTS` (`packages/verify/test/integrity.ts:326–332, :339–342`). T89 also has no table-level checker: `checkControl` takes one control (`controls.ts:119–128`), and `package.test.ts:115–131` only uses `arrayContaining`. So draft 197, AC4 (321), AC5 (328) and AC7 (344) cannot all hold.
   - In 197: "T89's `checkControl` is unchanged and holds each new control over its subject. Each new id gets a `SUBJECTS` entry over `world`, with `WorldOptions` (support.ts:317) extended additively. These are the only edits to T89's files. `package.test.ts`'s controls invariant names all seven ids, so it fails if either new entry is removed."
   - In AC4: replace "T89's checker passes over the whole table, and fails with either new entry removed" with "`verify.controls.oracle` passes with the two subjects added, and the controls invariant fails with either entry removed".
   - In AC5 and AC7: "unchanged" and "only this ticket's cases added" become "with only the two `SUBJECTS` entries added".
2. **Blocking: the after-the-attempt tamper reading conflicts with T87's stale reading and with T89's hold.**
   - When the snapshot moved, `gate.ts:268–279` turns any recorded result into `evidence_stale`. Editing an entry inside the workspace moves the snapshot.
   - "Whatever the command reported" (147) would turn a held `unknown` into a verdict. ADR-285 decision 8 forbids that.
   - Change 147 to: "found after a judged attempt settles … not-scorable `evidence_tampered`; a held attempt stays held (ADR-285 decision 3); through the gate, a moved snapshot reads `evidence_stale` (gate.ts:268–279, unchanged); under a retry policy the next round's check refuses `evidence_tampered` before dispatch".
   - In AC1 (294) and the control at 195: "before dispatch `evidence_tampered`; during the attempt `evidence_tampered` or `evidence_stale`, never demonstrated or allowed".
3. **Blocking: ruling 0 point 5 is not applied.** The fallback at 185 and 317 is silent. Change 185's last two sentences to: "The real keystore with T83's eraser is the case. If they do not work together, that is a finding. Fall back to `testKeystore` only with an OPEN FINDING line in the run ledger naming the incompatibility, a D-T89a row routing it to LV-08's ticket, and a statement at the top of the return." Make 317 and 367 match. Mark cut 1 (462) as "by coordinator ruling only, with the same line and row".
4. **Blocking: ruling 0 points 1–4 and 6 are not applied.** D-T89-4, -5 and -8 exist at 1500871. Lines to change:
   - 261: "One kind H row, opened by AC8, hands the binding to T94 (the protection seam from the two admissions; `capture` at the declared scope) and T100 (the tamper-case fixture's entries), beside D-T87a-6 and D-T89-5."
   - 265: "T89's close opened D-T89-8. It holds 2026-11-27, so this ticket writes a met-not-flipped note unless it closes on a later UTC date; otherwise the coordinator flips it."
   - 353: "REQ-KRN-628's row names both parts: T89's is the kit's `sandboxed-exec` path (`sandbox_unavailable`); this ticket's is the oracle's isolation or refusal and the tamper case. REQ-KRN-632's row names this ticket's part only, beside D-T89-4."
   - 420: change "T90 and T94" to "T94 and T100".
   - AC9: add "strong verification is opt-in, and who requires it on LV-01 (T100 declares, T94 binds)".
   - 144 and 409: `oracle_unprotected` becomes definitive (drop "expected"), as a part-local code beside T87's.
   - 157: "Notes, point 1" points at nothing; make it "ruling 0 point 1".
   - 161: add "(a second staging per run writer, or a scoped `ContentInput`)".
5. **Blocking: AC2 drops "and recorded" from T89 AC3.** T89 AC3 says the subject's edit is "refused and recorded". Add to AC2's first bullet and to 173: "and recorded: the edit goes through an effect gate over the run's writer, and its settle records the sandbox's refusal". If that costs too much, say where LV-01 records it (T101) and mark the gap for REC.2.
6. **Advisory: the ledger lines need the same ruling 0 changes.**
   - Drop 5b. T90 names T89 only generically (T90:29, :41), so per ruling 0 point 6 list T90 under 5d instead.
   - Plan extensions line: "T91 … by a dated note" (not "T90 … and T91 … by dated notes").
   - PHASE LOG line: "T89's and T91's contracts carry notes", and "a binding row for T94 and T100".
   - 5a: make the leg-row clause concrete, as in 353.
   - §6: name D-T89-8.
7. **Advisory: re-pin the code cites to 1500871 and use the landed names.**
   - Lines 33 and 43 ("while T89 was building", "not visible") are stale.
   - Landed names: `checkControl`, `controlVerdicts`, `INTEGRITY_CASES` (integrity.ts:420), `construct`/`kit` (kit.ts:38, :114), `foldAttempts`, `VerificationHistory`, `VerificationState`, and `CompletionGateDeps {run, validator, snapshot, head, history, clock}` (gate.ts:84–105). Add `tooling/test/verify-world.mjs` as a form to follow.
   - Moved cites: in test-command.ts, CONFIG :151–174, configDigest :236, the isolation check :357–359, admit :361, the proposal check :368–376, gate.run :378–383, attempt :266–309, observe :315–347; in verdict.ts, :67–69 and :91–101; in gate.ts, drafts :211–238 and the final block :390–398; in cases.ts, :816; in support.ts, scriptedExec :182 and capture :443–446.
8. **Advisory: the "scoped reader" in ADR-285 decision 8 has no home in the draft.** Add to deliverable 2: "`verify` reads no captured content at C0. Its scoped reader is the store's `readContent` through the scope's port (deliverable 4). ADR-285's applied-resolution rule is unchanged."
9. **Advisory: the protection check needs firmer definitions (142, AC9).**
   - Fix the entry's path form and how it matches profile rules. `WorkspacePath` is relative (compute.ts:28–35) but profile rules are absolute (custody.ts:217–218), so match canonically with no symlink.
   - Require that neither profile has `extensions` (profile.ts:130).
   - Note that the view supplies the capabilities record, while `SandboxAdmission` carries only its digest (sandbox.ts:120).
   - State the C0 reading of "execution interference": distinct admitted placements.
10. **Advisory: 5d gives the wrong reason for skipping notes.** T87 (:44, :88) and T87a (:324) do name T89 for the moved items. They need no note because they have landed, not for the reason 5d gives.
11. **Advisory: the size estimate is likely low.** T89 itself ran about 59% over its plan check (1,330 to 2,110; pr/T89.md:104); add it to the list at 459. At that rate, 1,410 raw becomes about 2,240, over the 1,925 read budget. The docs page covers four tickets, and strategies' page alone is 137 + 78 lines, so "about 270" is low and a cut is likely. The layer tags, the universal phase-gate AC and the style-gate clause are all present.

**Validator:** I ran check-build-memory on a scratch copy of `git archive 1500871` with every draft applied and filled (the PHASE LOG line comes to 1,789 bytes; T90's note skipped per ruling 0). Result: 0 violations and 41 warnings. A diff shows they are exactly the 38 accepted lines plus T89a's three, with no `ledger` warning.

**Operator-only points:** none.

**Writes:** only the permitted scratch copy, made with `mktemp -d` as a subdirectory of the scratchpad, with TMPDIR and the JSON report inside it. It has been deleted. Nothing else was written.