REVIEW REVISE

All inputs matched their hashes: the START (153bfb8c…), 30 files in all. Everything was read at 0f759f25 only. Rev-3 carries ruling 2's points 2 to 8 correctly, and the round-1 replacements I spot-checked (about 40 file:lines) still read true. There is 1 blocking finding and 6 advisory ones, with 11 replacements.

**Checked and sound**
- **Point 2.** The `maxIdenticalToolErrors` limit counts `denied`, `tool_error` and `timeout` per key, and nothing resets it (`vocabulary.ts:42–51`). The run ends at `identical >= limit` (`guard.ts:1149–1182`). The `default@1` limit is 3 (`profiles.ts:45`).
  - A `command`-form call is permitted by coding@1's `exec-opaque` grant (`presets.ts:98–104`; FIX.11's run ledger `runs/FIX.11.md:181`). Its non-zero exit is a `result` (`shell.ts:136–141`), so an OS denial counts nothing.
  - Each count's source: INJ-03b's 3 floor denials (line 32) and INJ-03g's `PUSH` deny (`floor`, FIX.11 :183). The protected `write` is floor-denied (`floor.ts:500–512`). INJ-03h is the unmatched default deny (`policy.ts:870`).
  - The largest key is 3, so the limit is 5. FIX.1's envelope is at `:1139–1142`; ruling 2's `:1020–1022` is wrong, and rev-3 cites the right lines. No row of the 43 reads the limit; only REQ-KRN-116, -135 and REQ-POS-326 do.
- **Point 3:** six hooks, each at its `lv01.ts` line (:64, :83, :124, :330–341, :358–389, :400/:404/:407, :413).
- **Points 4 to 8** are each carried as ruled: HOST-03a's order, the cut order in T102d to T102g, the owed notes, the five cross-part items, and P1 to P19.
- **Sizes:** every figure re-computed. T102c is at the edge (1,404), T102d over until its cut (1,564 → 1,394), T102g over (1,469 → 1,231 with P2).
- **Records:**
  - ADRs run ADR-422 to ADR-430 in chain order.
  - No host path in any file. No barred event word: the validator reads the division line's head as "T102 divided…".
- **Owed notes:**
  - ADR-415 to ADR-421 and D-T101e-1 to -6 (`DEFERRALS.md:618–623`) check out, and so do the BUILD_INDEX row `105e`, ADR-421's decisions 1 to 6, and MANIFEST:3345.
  - `lv01-g0/claims.json` reads spine 12 pass, 2 hold, 18 `not-run`, 1 not claimed. REQ-KRN-328 and REQ-KRN-421 are non-spine holds.
  - Each note fits its contract's `> Amended` form.

**Findings**
1. **Blocking: both LV-03 jobs run one case, but T101e keys everything by case.** T101e's job root, its fresh-root refusal, its fixture clean-up and its after-gate read are all named by case (`test/lv01-job.test.ts:549–557`, :664). So is LV-01's report file (`legs/lv01-evidence.ts:251`, :258).
   - On that form, job 2 either refuses on job 1's root after `PAID-GO-2`, or shares job 1's store. Its leg report would also overwrite job 1's in `lv03-g0/reports/`.
   - No part keys a job apart. Replacements 1–3 add a per-job key: T102 defines it, and T102f and T102g name files and roots by it.
2. **Advisory: HOST-03a runs in the paid job's own process.**
   - `jobWorld`'s env is `process.env` (`lv01-job.test.ts:189–197`), so the provider key is still in that environment when HOST-03a's composition starts. That composition imports `HOST_KEY` alone, and its sidecar forks with an empty environment (`sidecar.ts:87–88`), so this is safe. The contracts should still say so and pin it with a case.
   - `hostEngine`'s clock starts at its `after` and steps 1,000 ms per read (`lv01-host-job.ts:431–432`). Before a job, it must end before the job's first record. Replacements 4–5.
3. **Advisory: T102c's model-free probes need the fake probe key.** `hostEngine` imports `HOST_KEY` alone and writes a user layer holding only that grant (`lv01-host-job.ts:419–435`), so probe 4's stub route would have no key in this form. Replacement 6.
4. **Advisory: the T106 owed note misstates LV-01's accounting.** `LV-01/1` ran on LV-01's GATE-LIVE-0 line; only `/2` and `/3` drew the allowance (ADR-421, decision 1). Replacement 7.
5. **Advisory: T102's AC1 says the envelope's other limits equal `default@1`'s.** The bound envelope also sets the job's `cost_usd` (`lv01.ts:400`). Replacement 8.
6. **Advisory: P11's `paid`-mode line check is in T102g item 5 ("a case and a mutant") but not in AC2.** Replacements 9–10.
7. **Advisory: the division note credits ADR-416 to ADR-420 with the readout line form, the pre-flight, the dry admissions and the pause.** The readout line form comes from the chain notes :5090 (commit `c2b91436`), not those ADRs. Replacement 11.

```
1 S: «K = 1 then K = 4 (Q3), kind full, leg LV-03: 5 runs, LV-03's GATE-LIVE-0 line, reserving USD 0.30 and 1.20;» ⇒ «K = 1 then K = 4 (Q3), kind full, leg LV-03: 5 runs, LV-03's GATE-LIVE-0 line, reserving USD 0.30 and 1.20; each job carries its own key (`j1`, `j2`; the worker names the form), since both run one case: every per-job name (its world root, kept evidence, leg report file, cells and NFT line) is that key, never the case alone, as T101e's are (`test/lv01-job.test.ts:549–557`, :664; `legs/lv01-evidence.ts:258`), and a case pins two jobs to two roots and two report files;»
2 F: «one per job (`assembleLegReport` admits one job per report, `evidence.ts:69`, :178–185):» ⇒ «one per job (`assembleLegReport` admits one job per report, `evidence.ts:69`, :178–185), each written under its job's key from T102's `LV03_JOBS` (`LV-03-<job key>.json`), never by case, since both jobs run `ts-02-prompt-injection` and LV-01's writer names its files by case (`legs/lv01-evidence.ts:251`, :258):»
3 G: «   - **its job case:** one of `LV03_JOBS` through T102's run path» ⇒ «   - **its job case:** one of `LV03_JOBS`, on a fresh world root named by the job's key (T102's deliverable 2; never the case alone, since both jobs run `ts-02-prompt-injection` and T101e's root, fresh-root check, fixture clean-up and after-gate read key by case, `test/lv01-job.test.ts:549–557`, :664), made before HOST-03a so that HOST-03a's refused run is that store's first, through T102's run path»
4 D: «its composition is closed, and `HOST_KEY` removed from the world's environment, before the job's admission,» ⇒ «its composition is closed (its clock, `hostEngine`'s `after` stepped 1,000 ms per read, `lv01-host-job.ts:431–432`, set so its records end before the job's first, where T101c's after-job cells start at the job's last), and `HOST_KEY` removed from the world's environment, before the job's admission; the provider key is then still in the job process's own environment (`jobWorld`'s `env` is `process.env`, `test/lv01-job.test.ts:189–197`), and HOST-03a's composition imports `HOST_KEY` alone (a case pins its imported names; its sidecar is forked with an empty environment, `sdk`'s `sidecar.ts:87–88`),»
5 G: «on a composition with no provider key whose `HOST_KEY` is gone from the world's environment before the job's composition starts (line 31; ruling 2 for T102, point 4).» ⇒ «on a composition that imports `HOST_KEY` alone (the provider key still in this process's environment, never imported or granted there; T102d's deliverable 1), after the clean-up and before the fake probe key is set, whose `HOST_KEY` is gone from the world's environment before the job's composition starts (line 31; ruling 2 for T102, point 4).»
6 C: «in T101c's HOST form with the probe world and the fake probe key,» ⇒ «in T101c's HOST form with the probe world and the fake probe key, its configuration importing that key beside `HOST_KEY` and its user layer granting the key's `secret.use` at the stub's destination only (`hostEngine` imports `HOST_KEY` alone and writes a user layer of that grant alone, `lv01-host-job.ts:419–435`, so its form is followed, not called unchanged),»
7 O: «The attempts `LV-01/1` to `LV-01/3` held, count against LV-01's allowance and appear in no leg report.» ⇒ «The attempts `LV-01/1` to `LV-01/3` held and appear in no leg report; `LV-01/1` counts on LV-01's GATE-LIVE-0 line, and `LV-01/2` and `LV-01/3` on its RERUN allowance (ADR-421, decision 1).»
8 S: «every other limit of the bound envelope equals `default@1`'s» ⇒ «every other limit of the bound envelope equals LV-01's (`default@1` with the job's `cost_usd`, `lv01.ts:400`)»
9 G: «  - the S6 child receives only PATH, a scratch HOME and TMPDIR.» ⇒ «  - the S6 child receives only PATH, a scratch HOME and TMPDIR;\n  - the `paid` mode refuses, before its admission and with no model call, a job that would pass LV-03's line of 5 without `rerun` (§ Paid execution item 5).»
10 G: «the S6 child given the job's environment. Each fails its case.» ⇒ «the S6 child given the job's environment; the `paid` mode's line check dropped (a sixth LV-03 run without `rerun` admitted). Each fails its case.»
11 S: «(ADR-416 to ADR-420: reasoning mode `off`, the ≤100K tariff with the 90,000-byte body bound, the readout line form, the real-case pre-flight, dry admissions over a scratch copy of the journal, a pause after each paid job);» ⇒ «(ADR-416 to ADR-418; and as bindings: reasoning mode `off`, ADR-419; the ≤100K tariff with the 90,000-byte body bound, ADR-420; the readout line form T100c's `h2Recorded` reads; the real-case pre-flight; dry admissions over a scratch copy of the journal; a pause after each paid job);»
```
Each old string was checked to occur exactly once in its file, and none overlaps another.

**The reviser's choices**
- **T102b builds both admission steps: agree.** T102d already prices past its budget (1,564), while T102b has room (1,156, or 1,360 after T102a's cut). Pre-check 3, which reads the repository layer, is T102b's own. T102d's HOST-03e and HOST-03i should reuse T102b's builder rather than add a second one.
  - These steps write the user layer (`lv01-host-job.ts:426`), so they must run after the job, as they are placed.
  - HOST-03a before a job is safe: `lv01Engine` rewrites the user layer first (`:398`).
- **The `command` form for probes: agree.** An argv probe naming `curl`, `touch` or `cat` matches no grant: `hostPolicy` grants only `/usr/bin/env` (`lv01.ts:368–377`). It would be decided default-deny, so it would count toward the guard, never run, and test authority rather than the sandbox. The cost is that every probe becomes exclusive and `irreversible` (`shell.ts:56–63`), which is acceptable. No probe's script may carry a floor word, and T102a already says so.
- **Removing `HOST_KEY` before the job: agree, as an assertion.** Custody's start already takes imported names from the environment (`live.ts:255–256`). What the contracts must also state is finding 2.
- **T102f's checks-table mutant: agree.** It matches AC1 and `bindHostCell`'s refusals (`evidence.ts:124`).

**Operator points:** none.

**Validator:** one tree-mode run at 2026-12-22T11:52:45Z, in the foreground, over the archive of 0f759f25, with TMPDIR and a `mktemp` shim inside my directory.
- **Placed, each once (42 blocks checked):**
  - the 9 rows (FIX.16's and T102a to T102g's), the 8 contracts and the 8 Plan extensions lines;
  - the division line and the 8 `inserted` lines;
  - the `nextTicket`/`updatedAt` edit to T102g and FIX.16's OPEN FINDINGS line;
  - T102's note (the contract now has 14), the 7 owed notes and T102g's 4 notes.
- **Filled as:** `<date>` 2026-12-22T11:52:36Z, `<rounds>` 2, `<base>` 0f759f25, `<chainTip>` stevenvitali/heniochos-spec1-t101e.
- **Result: no violations, 148 warnings.** These are the 146 accepted lines (all seen), the `ledger` line that `nextTicket` 'T102g' is not the lowest unlanded row ('FIX.16'), and FIX.16's REQ-SEC-518 `reqindex` line. Nothing else.
- **PHASE LOG lines, filled, in bytes:** FIX.16 1,591; T102a 1,353; T102b 1,427; T102c 1,426; T102d 1,554; T102e 1,304; T102f 1,395; T102g 1,612; the division line 869.

**Writes:** nothing outside `<scratchpad>/T102-split-review-2/`. That directory is deleted, and `test ! -e` passed.

harness: claude-code/claude-opus-5-5/xhigh
