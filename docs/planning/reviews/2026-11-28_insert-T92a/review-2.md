REVIEW REVISE: 2 blocking findings (S6 is unsound as drafted, and one sentence contradicts it), 6 advisory. Everything else holds. Validator: 0 violations and 46 warnings, which is the 44 accepted lines plus exactly T92a's two.

1. **Blocking. The S6 scenario writes its score into the subject run.** Draft :199 records the score through `ctx.seams.sink`. That sink belongs to the loop's own run (`testkit/src/loop.ts:54–62`; the loop appends to it at :349–355). `MeasurementDeps.sink` is "the scoring run's sink" (`evals/src/measure.ts:45`), and `score.ts:63–79` keeps a sink of its own for this reason. As drafted, the scenario fails its own check at :200, breaks the separate-scoring-run rule, and a real store would refuse the write `closed`. Fix: R1a and R1b.
2. **Blocking. Draft :172 contradicts :196 and :201.** It says S6 builds its own world, but :196 and :201 say S6 reads only the hook's `KitContext`. Fix: R2.
3. **Advisory. Nothing routes the S6 hook to T101.** T101's contract at 5c9ab0b names no S6 stage, kit or hook (grep finds none). Only T106 AC2 (`110_T106…md:39`) sends S6 to the legs. Draft :197 states T101's binding as fact. D-T50-1 (`DEFERRALS.md:247`) shows the precedent: the leg row's how-to-verify carries the hook. Fix: R3a and R3b. With that row, no later contract needs a note.
4. **Advisory. The runner's re-run policy needs an S3 policy case.** REQ-KRN-222 (spec:1305) requires every embedded retry policy in each kit's S3 to be switchable off, with each attempt observable (`kit.ts:444–459`). The runner's re-run by cause is one (`trial.ts:27–34`, `:81`), but :192 leaves `policy` optional. Fix: R4a–R4d, all four or none.
5. **Advisory. D-T86-2's close skips "limits".** The row's how-to-verify names "S4's knobs and limits" (`DEFERRALS.md:443`), but deliverable 5 (:288) lists only "S4's knobs". Fix: R5.
6. **Advisory. The index row's status could pick up a comma.** The stage text on :244, "(S0–S4, S6 on LV-01)", has one. A comma in the row breaks the docs test's `split(",")` (`verify/test/docs.test.ts:118`); the keystore row writes "(S0–S4; S6 on LV-08)" (`index.csv:13`). The row's two T92 clauses (`index.csv:19`) also now belong to T92a. Fix: R6.
7. **Advisory, line pins.** `keyedRef` is at `runner-support.ts:126–134`, not :126–130 (draft :64 and :218). The `credential()` call form is ADR-291 decision 1 and `runner.ts:264`; decision 3 writes `bind(credential)` (draft :232). Fix: R7a, R7b and R8.
8. **Advisory, `ledger-lines.md` §6.** It misses that T94 names T92 at lines 30 and 77 (SD-163, the runner). The conclusion, no note needed, still holds. Fix: L1.

```
R1a «and `ctx.seams.sink`;» ⇒ «and a scoring sink of the scenario's own, since `KitContext` carries no scoring run, as `score.ts` keeps one (`score.ts:63–79`). It never records through `ctx.seams.sink`, the loop's own run sink (`loop.ts:349–355`; `MeasurementDeps.sink` is "the scoring run's sink", `measure.ts:45`), where the score would land in the subject run and a real store would refuse it `closed`;»
R1b «never a fresh fixture or a stand-in, and the ADR records how each reads it, for T101.» ⇒ «never a fresh fixture or a stand-in for a seam the context carries, and the ADR records how each reads it, for T101.»
R2 «Every run (S4's observations, the adopter and S6) builds its own world.» ⇒ «Every run of S4's observations and of the adopter builds its own world. S6 builds none: it reads only the hook's `KitContext` (below).»
R3a «A `DEFERRALS.md` row is opened at close, beside D-T92-1.» ⇒ «A `DEFERRALS.md` row is opened at close, beside D-T92-1. T101's contract names no S6 hook, so the row carries it, as D-T50-1 does for `lv08.*`: its how-to-verify states that T101's hook runs the kit's S6 over the composed run's `KitContext`, with the sandboxed verifier as its `scorer`, and that S6 passes in a live mode. The ADR names, for T101, the one bare-loop run each `lv01.` scenario makes over the context's `model`.»
R3b «which is the sandboxed verifier in the composed run» ⇒ «which T101's hook is to bind to the sandboxed verifier (`conformance.ts:92`; AC5's row)»
R4a «If `policy` is kept in `kit.config`, it takes a case too, observed as each trial's attempts under an infrastructure-scripted case. Otherwise the ADR records why it is left out.» ⇒ «The runner's re-run policy is an embedded retry policy, so S3 runs REQ-KRN-222's policy case for it (`kit.ts:444–459`): `policies` holds one `PolicyCase`, `re-run`, over a one-case world at K = 1 whose case ends `infrastructure` then `answered`. Switched off, every cause allows 0 re-runs; switched on, it is `DEFAULT_TRIAL_POLICY`. Its attempts are the report's re-run attempts, and its observed count the closure's attempts with a `rerunOf`. `policy` stays out of `kit.config`, and the ADR records why.»
R4b «     - the runner's obligatory refusal cases;» ⇒ «     - the runner's obligatory refusal cases, then `s3.policy re-run`;»
R4c «with each required key's and seam's refusal, `s3.teardown`, `evals.measurement.construction`» ⇒ «with each required key's and seam's refusal, `s3.policy re-run`, `s3.teardown`, `evals.measurement.construction`»
R4d «      - `policy`'s case or its reason;» ⇒ «      - the `re-run` policy case, and why `policy` stays out of `kit.config`;»
R5 «     - S4's knobs;» ⇒ «     - S4's knobs and limits: a knob case per key, and no limit case by deliverable 1's reading of `RUNNER_LIMITS.replicates`, which the note states;»
R6 «keeps T86's clause and names `local-task.ts`, this ticket and the kit's stages (S0–S4, S6 on LV-01), using no comma» ⇒ «keeps T86's clause, replaces its two T92 clauses ("T92 adds the local-task runner…" and "(S3; S2 and S4 with T92)"), and names `local-task.ts`, this ticket and the kit's stages as "(S0–S4; S6 on LV-01)", as the `keystore` row writes them, using no comma»
R7a «the custody stand-in's `keyedRef` (:126–130)» ⇒ «the custody stand-in's `keyedRef` (:126–134)»
R7b «`runner-support.ts:126–130`» ⇒ «`runner-support.ts:126–134`»
R8 «(ADR-291 decision 3);» ⇒ «(ADR-291 decisions 1 and 3; `runner.ts:264`);»
L:L1 «- T94, `095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md`: line 14 ("the local-task eval path"), naming no ticket;» ⇒ «- T94, `095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md`: line 14 ("the local-task eval path"), line 30 ("T92 (SD-163: the local-task runner)") and line 77 (SD-163);»
```
I checked in memory, without writing, that every old string occurs exactly once, every new string once after applying, and that reversing all of them restores both files.

**Checked and clean:**
- **Review 1 and ruling 0.** Findings 1–10 and ruling 0's points are each met in the draft's text, not just in the return. Finding 7 is met by T92 ruling 2.
- **The split.** Every "MOVES TO T92a" item is present. T92's kept items appear only as T92's (deliverable 6), so nothing is orphaned or claimed twice. T92's exports and `SCENARIOS` are used without change.
- **krn-221's predicted reading is right:** an example and a passed `s2.module-load` give a digest-bound plan (`standalone.mjs:463–491`), and only S6 blocks the summary.
- **The example and docs page.** R9's import reading holds (`examples.mjs:24–47`, :96–106), and the custody stand-in has no `keystore` import. The draft's glossary-lint and `scanPublishedText` rules hold: `@heniochos/…` passes the contact pattern, and a bare T1–T10 would fail the lint.
- **The date rule.** D-T86-2 holds only 2026-11-28, and D-T92-4 was opened on 2026-11-28. `date -u` reads 2026-11-28 now, so a same-day close writes "met, not flipped".
- **Size.** A budget of 900 (about 1,575 read) covers the by-file sum of 1,360–1,460. Comparable files make the estimate credible: `verify`'s README is 120 lines, docs test 141, kit 125, kit test 113, adopter 48. So is the example's 450–550, since testkit's `fakes.ts`, which the example cannot import, is 1,029 lines. The cut order holds.
- **The records.** The chain row, the Plan extensions line (4,131 B), the PHASE LOG line (1,703 B filled, base 5c9ab0b), the CURRENT STATE edit (T93 to T92a), T92's note (its base SHA256 matches at 5c9ab0b) and the two accepted-warning lines are all correct.

**Validator**, on scratch copies from `git archive 5c9ab0b`:

| Run | Violations | Warnings |
|---|---|---|
| Baseline | 0 | 44, equal to the accepted list |
| Insert applied, placeholders filled from `date -u` and "two" | 0 | 46: the 44 plus exactly `ledger-lines.md:86–87`, byte-equal; no `ledger` warning |

History mode was not run.

**Operator-only points:** none.

**Writes:** only the `mktemp -d` scratch directory under the scratchpad, with TMPDIR and `--json` inside it. I deleted it afterwards and wrote nothing else.