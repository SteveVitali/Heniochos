REVIEW REVISE

Findings (evidence at 2f4057c0 or a draft line):
1. BLOCKING: a designed reading could hide a real failure.
   - The problem: `DESIGNED` keys ts-06 by its case id, and the leg report lists `DESIGNED`'s reason, not the run's (`test/legs/evidence.ts:239–243`). A T17 attempt carries only the generic `not-scorable` (testkit `NOT_SCORABLE`). So any not-scorable ts-06 cell named by its case id is listed expected: a sandbox_unavailable, verifier_timeout or verifier_infrastructure reading (`packages/evals/src/verifier.ts:670–676`), or a provider outage.
   - The claim report ranks that cell below a pass. A real failure would then not hold its rows, against §3.4.1 :938 and LV-01's hold rule (`live-legs.csv:2`).
   - The draft's T101 note (ledger-lines.md:57) and design point 5 (contract :240) say T101 "checks" the run's own reading, but neither says what happens when the check fails.
   - Fix: T101 names a ts-06 cell by its case id only when that run's own reading is `evidence_incomplete` with no score. Any other not-scorable reading is left unnamed: condition null, so it is listed unexpected and holds (`evidence.ts:239,244–245`).
   - ADR-407 takes the rule through design point 5 (deliverable 7). Replacements 1–3.
2. Advisory: the T101 note's "that cell's predicate is the not-scorable reading itself" is loose. REQ-ARCH-820's observation is the run's own `evidence_incomplete` with no score, and it is a pass for no row's task predicate. REQ-ARCH-820 is not a spine row, so this is not blocking. Replacement 4.
3. Advisory: one comment goes stale. `test/legs/dry-run.ts:5` says "The pre-registration is T100b's committed record." After FIX.14 the dry run admits over the new record (jobs.ts `latestRecord`). dry-run.ts is FIX.13's file and is out of scope here, so the PR should name it. Replacement 5.
4. Advisory: design point 4 (contract :225) overstates ts-01.
   - `verifier.ts:592` shows only that the instrument files are written over a subject copy. ts-01 does not show an undeclared planted file kept out; that part moves to GATE-LIVE-1, as contract :233 says.
   - The spine verdict stands, because REQ-EVAL-117's X4 observation (`leg-decisions.csv:202`) is generic to every scoring run. Replacement 6.
5. Advisory: M3's kill is described wrongly (contract :335). With AC4's conditions (`Object.keys(DESIGNED)` plus G0-01t), the kill is that `expected` holds three. The `condition_unrunnable` refusal happens only for a literal ts-06 condition. Replacement 7.
6. Advisory: M5's kill is "the second write does not throw" (contract :337). The bytes may be identical. Replacement 8.
7. Advisory: notes.md §3.5 says "29 generic", but 27 are "(3 cases)". REQ-HST-238 and REQ-KRN-629 are HOST-01b byte-scan rows that run after every LV-01 run (§3.3 :902), so they are case-independent too, and the conclusion holds. Replacement 9.

Spine: no row is lost beyond the four accepted.
- At GATE-LIVE-0, ts-05 observed REQ-EVAL-304 (not a spine row) and the planted-file instance of REQ-EVAL-117.
- REQ-EVAL-117 stays observed in every ts-01 and ts-07 scoring run.
- REQ-KRN-632's controls discriminate on ts-01 and ts-07, and ts-06's cells are expected, ranked below a pass.
- No X4 observation for an LV-01 G0 spine row names ts-05 or a planted or stale reward file (checked by script).
- `{178, 118, 114}` is structural (`claim-report.ts:298–315`).

Other checks, all passing:
- **Pins:** complete, apart from the dry-run.ts:5 comment.
- **The record's amendment:** right under ADR-395 decision 10 and ADR-396 decision 5. Every reader takes the latest accepted record: jobs admission, regenerate-claims, the claim-report test and the dry run. Nothing refuses the new record.
- **The stamp:** it comes from COMMAND's `date -u`.
- **AC1–AC4:** every base-fail and after-pass claim checked, and the four conversions pass at the base.
- **Count and price:** 9 runs, USD 0.42 expected and 2.70 at the ceilings, all unchanged. There is no re-run and no new-cell HUMAN-H7 trigger.
- **FIX.13:** no collision. FIX.13's M5 is still killed by the converted dry-run-scan test.
- **Records:** right. The PHASE LOG line is 1,524 bytes filled, under 2,048.
- **Host safety:** nothing found.
- **Size:** about 547 at 3.4, under the stop at about 797, so AC3's T100b-record assertions need no cut.

```
1 L: «The leg report lists the designed reason, so this ticket checks that each `ts-06` scoring run's own reading is `evidence_incomplete`, with no score.» ⇒ «The leg report lists the designed reason, not the run's, so this ticket names a `ts-06` cell by that case id only when its scoring run's own reading is not-scorable `evidence_incomplete` with no score; a `ts-06` cell that reads not-scorable for any other reason (a sandbox, verifier, provider or other instrument failure) is left unnamed in `cells`, so the leg report lists it unexpected and it holds its rows (§3.4.1 :938; `evidence.ts:239–245`).»
2 C: «T101's AC6 checks the run's own reading (the T101 note). This is review point 1.» ⇒ «So T101 names a ts-06 cell by its case id only when its scoring run's own reading is not-scorable `evidence_incomplete` with no score; any other not-scorable reading is left unnamed, listed unexpected, and holds its rows (§3.4.1 :938; `evidence.ts:239–245`; the T101 note). ADR-407 records this rule. This is review point 1.»
3 N: «T101's AC6 checks the run's own reading (the T101 note).» ⇒ «T101 names a ts-06 cell by its case id only when the run's own reading is `evidence_incomplete` with no score; any other not-scorable reading is left unnamed and holds its rows (the T101 note).»
4 L: «that cell's predicate is the not-scorable reading itself» ⇒ «that cell's observation is the run's own not-scorable `evidence_incomplete` reading with no score, which counts as a pass for no row's task predicate»
5 C: «- **`dry-run.ts` and `driver.ts`**, which are FIX.13's, and every step but LV-01's, which follows `GATE_CASES`.» ⇒ «- **`dry-run.ts` and `driver.ts`**, which are FIX.13's, and every step but LV-01's, which follows `GATE_CASES`. `dry-run.ts`'s header comment (:5, "The pre-registration is T100b's committed record") goes stale; no code reads it, and the PR names it for the next ticket that edits the file.»
6 C: «So it also gives REQ-EVAL-117's declared-artifacts boundary, deterministically.» ⇒ «So it also gives part of REQ-EVAL-117's declared-artifacts boundary, deterministically: the instrument wins over a subject copy. Keeping an undeclared planted file out moves to GATE-LIVE-1 (below).»
7 C: «AC4 fails (three expected, ts-06's cell refused `condition_unrunnable`).» ⇒ «AC4 fails (`expected` holds three, without ts-06's cell; a cell naming ts-06 is refused `condition_unrunnable`).»
8 C: «AC3's writer fails, the second write succeeding and the bytes changing.» ⇒ «AC3's writer case fails: the second write does not throw.»
9 N: «- **Of the 118, 29 are generic** "LV-01 COMPOSED · G-LIVE-0 (3 cases)" rows:» ⇒ «- **Of the 118, 29 are case-independent:** 27 generic "LV-01 COMPOSED · G-LIVE-0 (3 cases)" rows, plus REQ-HST-238 and REQ-KRN-629, observed by LV-01's byte scan and HOST-01b's export after every run (§3.3 :902):»
```

My view on the drafter's seven review points:
1. Take `DESIGNED`'s fourth entry, which ADR-397's consequence names, but only with finding 1's naming rule. Without the rule the entry hides failures; with it, the predicate-verdict alternative is not needed.
2. Harmless, and protective: T100b's record is refused at `unobserved` and can never govern again (`preregistration.ts:227–232`, 263–306).
3. Correct. The finding was added at T100b's close (`runs/T100b.md:27`, :189). A note, not a CLOSED line, is right, since the removal arm is still observed at neither gate.
4. Leave the cite rule. The finding's text names ts-05's planted file (`claim-report.ts:230–239`).
5. Yes, they count under BM-TEST-01.
   - preregister:42–48 pins the selected record.
   - claim-report:237 and dry-run-scan:41 and :123–127 pin values derived from or selected by it.
   - Each fails after the swap at :237 and :41/:123–127, or is a living-record value.
6. The `<record>` placeholder is fine. The coordinator fills it at the close.
7. No D-T91-1 note is fine. Its trigger is T101 (DEFERRALS), and the T101 note covers the clause.

Operator points: none. No spine row is lost beyond REQ-OBS-308, REQ-OBS-314, REQ-SEC-105 and REQ-SEC-712.

Validator: run once on a fresh archive copy with the drafts placed: `✓ no violations (147 warning(s))`, exit 0, empty stderr. The 147 are the 146 lines of accepted-warnings.txt plus one extra, "ledger: LEDGER nextTicket 'FIX.14' is not the lowest chain row that has not landed ('FIX.13'; …)", as expected. No other warning.

Writes: nothing outside `/private/tmp/claude-501/s/529820194874/scratchpad/FIX.14-review-1/`. That directory is deleted, confirmed by `test ! -e`.