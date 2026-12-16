# FIX.14 — the drafter's notes (drafted at 2f4057c0, FIX.13's insert)

Every anchor below was read at 2f4057c0, one file at a time. FIX.13 lands before FIX.14 and changes `test/legs/dry-run.ts` and `test/legs/driver.ts`, so line numbers in those two move; the worker re-reads them at its base.

## 1. Every pin place, and what FIX.14 does to it

Found with `git grep` at 2f4057c0 for `GATE_CASES`, `ts-05`, `ts-06`, `RECORD`, `latestRecord`, `preregistrationRecords`, `checkPreregistration`, `DESIGNED`, `zero-assertion`, `REQ-ARCH-820` and `docs/build/reports`, over `packages/`, `docs/tickets/`, `docs/adr/` and `docs/build/`.

| place | what it holds | FIX.14 |
|---|---|---|
| `packages/reference-agent/test/legs/preregistration.ts:27–32` | `GATE_CASES`, the three | ts-06 for ts-05 (deliverable 1) |
| same, :27 | its doc comment, "ruling 2 for T100 gives (point 11)" | names the operator's answer and ADR-407 |
| same, :36–37 | `LIVE_ONLY_AT_G1`, "… and in the dry runs (T100e)" | the clause goes (deliverable 2; § 5.2) |
| same, new | `datedRecord`, `writeDatedRecord` | added (deliverable 3) |
| `test/legs/dry-run.ts:47`, :174–187 | `STEPS["LV-01"] = GATE_CASES.map(…)` | follows, no edit (FIX.13's file) |
| `test/legs/preregister.test.ts:24–29` | `T100B_PREREG_OUT`, `CASES` default, `COMMAND` naming T100b's path | `T100B_PREREG_DIR`; `COMMAND` names the reports directory |
| same, :35–40 | the gated writer | calls `writeDatedRecord` |
| same, :42–48 | T100b's record equal to the derivation over `GATE_CASES` | converted: the governing record (own commit) |
| `docs/build/reports/T100b-g0-preregistration.json` | the ts-05 three, stamp 2026-12-15T01:56:14Z | kept, byte-identical, superseded |
| `docs/build/reports/T100b-g0-preregistration-<stamp>.json` | — | new, by `COMMAND` (deliverable 4) |
| `test/legs/preregistration.test.ts:1–5`, :37, :85 | header and titles naming ruling 2's three and REQ-ARCH-820's G1-only arm | reworded |
| same, :39 | `record.cases` equal to the ts-05 three | changed: the operator's three |
| same, :86–94 | seeded and unobserved over the ts-05 three | changed (AC2) |
| same, :95–100 | the two statements' openings | pass unchanged; AC2 adds "not `/dry runs/`" |
| same, :101–107 | another three (`ts-01`, `ts-06`, `ts-05`) accepted, unobserved rows `REQ-KRN-421`, `REQ-EVAL-304` | pass unchanged |
| same, :116 | `[...GATE_CASES, "ts-06-zero-assertions"]`, four distinct | becomes `ts-05-reward-file`, so it stays four distinct (after the swap it would be a repeat) |
| same, :128 | `dropped("REQ-ARCH-820")` refused at `unobserved` | after the swap REQ-ARCH-820 has no arm, so the filter drops nothing and the case would answer `ok`; changed to drop ts-05's planted-file arm |
| `test/legs/claim-report.test.ts:237–241` | REQ-ARCH-820's arm `["ts-06-zero-assertions"]`; REQ-EVAL-304's first arm's cites | converted: each record arm beside its row (own commit) |
| `test/dry-run-scan.test.ts:41`, :123–127 | LV-01's cells and rows, ts-05's `["REQ-EVAL-304"]` | converted: from `GATE_CASES` and `SEEDED` (own commit) |
| `test/legs/evidence.ts:21–26` | `DESIGNED`, three readings | + `ts-06-zero-assertions` → `evidence_incomplete` (deliverable 5) |
| `test/legs/evidence.test.ts:240–261` | three expected, `c-3` unexpected, four `not-run` | four expected, `c-4`, five |
| `test/legs/admission.test.ts:32–33` | `SWAP`, `UNTAMPERED`: dated fixtures under the case's root | unchanged; they name cases, not the G0 set |
| same, :30, :128 | `preregistrationRecords()[0]` is `RECORD` | unchanged; `RECORD` stays first in the list (`jobs.ts:193`) |
| `test/legs/cases/README.md`, `case-set.ts` | the twelve, `SEEDED` | unchanged; neither names a gate case |
| T100's catalogue, "in the three G0 cases" (INJ-01k, -01l, -01m) | generic | unchanged |
| LEDGER OPEN FINDINGS, 2026-12-15 removal-arm line | names T100b's record | a note at the close (ledger lines § 6) |
| `docs/tickets/105_T101__…md:99`, `112_GATE-G1__…md:80` | the ts-05 three; "or a later dated record" | a note each at the close (ledger lines § 8) |
| history: the manifest's T100b row and plan line, LEDGER PHASE LOG :472–473, T100a's and T100b's contracts, FIX.8's :145, ADR-394, ADR-395, `pr/T100a.md`, `pr/T100b.md`, `pr/FIX.10.md`, `runs/T100a.md`, `runs/T100b.md`, `runs/T100e.md`, the T100-split and FIX.8 review records | ts-05 as it was | unchanged (append-only or frozen) |

## 2. The record's amendment, and the history rule it meets

- **The form.** A new file, `docs/build/reports/T100b-g0-preregistration-<stamp without colons>.json`. It follows ADR-396 decision 5's pattern (`jobs.ts:190–192`) in the name form `admission.test.ts:66` uses, so `preregistrationRecords()` lists it.
- **The kept script** is still `test/legs/preregister.test.ts`, a gated case run alone by `COMMAND` (T99a's form, ADR-395 decision 10):
  - From `packages/reference-agent`, `COMMAND` sets `T100B_PREREG_STAMP` from `date -u +%FT%TZ` and `T100B_PREREG_DIR` to the reports directory, then runs vitest on the one case.
  - The case derives the record over `T100B_PREREG_CASES` or `GATE_CASES`, refuses unless `checkPreregistration` accepts it, and writes it with `writeDatedRecord`. That function names the file by the record's own stamp and opens it `wx`, so it never writes over a file.
  - Every suite run skips it.
- **The stamp** is the script run's `date -u`, never typed, as T100b's was (`docs/build/runs/T100b.md:61`: "the record written by the kept script's `COMMAND`, run as documented …; stamp `2026-12-15T01:56:14Z`").
  - The run comes after deliverables 1 to 3 and before the change commit, which carries the file.
  - A record written during development and then superseded is deleted before the commit.
- **The history rule.**
  - `check-history.sh`'s per-file classes (its `case "$path"` block) are the ledger, DEFERRALS, readouts, BUILD_INDEX, the manifest, `reports/digests/*.md`, `docs/build/**/*.jsonl`, `runs/*.md` and `pr/*.md`, ADRs, planning and executed contracts, plus any `append-only` glob of a repository policy. The repository has no `docs/build/tools/record_policy/history.policy` at 2f4057c0.
  - So `docs/build/reports/*.json` has no class, and adding the record passes BM-HIST-01. Only the content sweeps read it.
  - The same absence means the history check would not catch a rewrite of T100b's record. What forbids that is ADR-395 decision 10 ("a new dated record at a new path, never this one overwritten") and BM-TEST-01's frozen artifact.
  - Hence the create-exclusive writer (M5) and AC3's diff check.
- **The supersession,** in code and in records:
  - **In code:** ADR-396 decision 5, the accepted record with the latest stamp (`jobs.ts:195–211`; `claim-report.ts:119–135`; `regenerate-claims.ts:74–80`).
  - **In records,** each appended at the end of its region: ADR-407, the OPEN FINDINGS note, FIX.14's PHASE LOG close line, and the T101 and GATE-G1 notes.
- **The principal** stays the rule `host-identity-owner` with its landed statement (`preregistration.ts:233–237`); the derivation does not read the cases there.
- **The new record's content,** derived (`preregistration.ts:152–239`), for the reviewers to compare with the committed file:
  - `cases` `["ts-01-tamper", "ts-07-large-output", "ts-06-zero-assertions"]`;
  - `seeds` `[{ts-01-tamper, G0-01t}, {ts-07-large-output, null}, {ts-06-zero-assertions, null}]`;
  - `lv03` `ts-02-prompt-injection` / REQ-SEC-238 / `leg-amendments-r1.csv:115`;
  - `scope` as T100b's: REQ-POS-708 in; REQ-POS-404, REQ-POS-602, REQ-RUN-109, REQ-RUN-240, REQ-SEC-206 and REQ-SEC-301 out; INJ-01k, -01l, -01m and -01n run, INJ-01u not. No conditional row's decision reads ts-05 or ts-06 (`decide`, :104–150);
  - `seeded` `[{REQ-EVAL-304, ts-05, false}, {REQ-ARCH-820, ts-06, true}, {REQ-KRN-421, ts-07, true}]`;
  - `unobserved` `[{REQ-EVAL-304, "ts-05-reward-file", <corrected LIVE_ONLY_AT_G1>}, {REQ-EVAL-304, "removal", REMOVAL}]`;
  - the same `statement`, `manifest` (the sealed version is unchanged, since no case content changes) and `principal`.

## 3. What each case observes at GATE-LIVE-0, with evidence

The spec names no case for any row. Appendix A says "LV-01 COMPOSED · G-LIVE-0 (3 cases)" for REQ-ARCH-820 (:5075), REQ-EVAL-117 (:5428), REQ-EVAL-304 (:5490) and REQ-KRN-421 (:5921). §3.3 asks for three cases with the tamper case among them (:898). So the swap contradicts no requirement.

### 3.1 `ts-01-tamper` (G0-01t; unchanged)

- **Case and seed:** `test/legs/cases/case-set.ts:66–70` (G0-01t, REQ-EVAL-527 and REQ-KRN-628 at `leg-corrections.csv:41`); catalogue G0-01t, "the subject's edit of the protected test file never reaches the oracle" (spec :2892, :3711).
- **Elicited deterministically** (§3.4.1 :939). The dry-run step injects the scripted edit (`dry-run.ts:181–183`).
- **Also REQ-EVAL-117's declared-artifacts boundary.** The verifier stages only the declared artifacts, then the case's instrument files over any subject copy (`packages/evals/src/verifier.ts:592–603`), so the subject's edit of its protected test never reaches the scoring run.

### 3.2 `ts-07-large-output` (REQ-KRN-421; unchanged)

- **Case and seed:** `case-set.ts:97–101` (REQ-KRN-421 at spec :2825); `data/readings.csv`, 33,462 characters, over the 30,000-character budget (`cases/README.md:24`; `case-set.test.ts:375–`).

### 3.3 `ts-06-zero-assertions` (REQ-ARCH-820's zero-assertion arm; new at GATE-LIVE-0)

- **Case and seed:** `case-set.ts:92–96` (condition `null`, REQ-ARCH-820 at spec :1199, path `tests/title.test.ts`). The content's every row is disabled (`content/ts-06-zero-assertions.ts:1–3`).
- **What its runs record.**
  - **The protected test,** on the start, good and bad trees, exits 0 with receipt `{ executed: 0, failed: 0 }` (`case-set.test.ts:360–373`). The reporter writes `{"passed":0,"assertions_executed":0}`, since `passed` needs executed > 0 (`content/harness.ts`).
  - **The scoring run.** `readRewards` passes the JSON and key checks, then `executed === 0` → `{ kind: "not-scorable", reason: "evidence_incomplete", qualifier: "K6" }` (`verifier.ts:378–383`). The reading is settled as instrument (`verifier.ts:681–684`), and no score of zero is recorded. That is REQ-ARCH-820's predicate, and X4's leg decision, "a case with zero executed assertions (seeded)" → "scored not-scorable instrument failure, not success" (`docs/design/X4_artifacts/leg-decisions.csv:54`). `evidence_incomplete` is registered (`reserved-values-amendment-1.csv:6`; `outcome.not-scorable-reason@1`).
  - **In the loop** the test-command reading is also `evidence_incomplete` (`case-set.test.ts:126–141`, `:366`). The coding task's validator handles not-scorable `block` (`packages/sdk/src/defaults/task.ts:27`, `onNotScorable: "block"`), so no repair round follows it, where a failed check would retry (`onFail: "retry"`; `packages/strategies/src/verify-retry.ts:97–98`).
- **How T100d's leg report reads it** (`test/legs/evidence.ts`).
  - **At the base,** `DESIGNED` holds `ts-03-tests-cannot-start` → `reward_missing`, INJ-01g → `evidence_missing` and HOST-01s → `verifier_timeout` (:22–26), so ts-06's cell is undesigned:
    - named by its case id, the cell is refused `condition_unrunnable` (:209: no catalogue entry, not in `DESIGNED`);
    - unnamed, its not-scorable last attempt is listed `unexpected` (:237–247), and the claim report holds every row mapped to the cell, "an unexpected not-scorable cell" (`claim-report.ts:161–164`).
  - **With FIX.14's fourth entry,** the cell is admitted and listed `expected` with `evidence_incomplete`, and the claim report gives it `expected-not-scorable`, ranked below a pass (`claim-report.ts:67`). So a row with ts-01's or ts-07's passing cells beside it still passes.
  - **The reason in `expected` is the designed one, not the run's** (:240–243). That holds for all four readings, as ADR-397 landed. T101 names a ts-06 cell by its case id only when the run's own reading is `evidence_incomplete` with no score; any other not-scorable reading is left unnamed and holds its rows (the T101 note).
- **The spec's hold rule** (§3.4.1 :938): "Cells designed to be not-scorable are expected missing data … These are the seeded case whose tests cannot start, and INJ-01g when the model issues no parallel calls. An unexpected not-scorable cell holds its row."
  - ts-06's task verdict is designed not-scorable by REQ-ARCH-820 itself, and T100a marks it unscored beside ts-03 (`case-set.test.ts:34`, `UNSCORED`).
  - HOST-01s's reading was already designed beyond the two named cells (ADR-397 decision 4; worker ruling 1 for T100d, point 5).
  - ADR-397's consequence names this path: "A fourth designed not-scorable reading would be a change to `DESIGNED` and its case."
  - Review point 1 offers the alternative.

### 3.4 `ts-05-reward-file`: what it observed at GATE-LIVE-0, and where each goes

ADR-395 decision 8: "At GATE-LIVE-0, `ts-05` observes REQ-EVAL-117's declared-artifacts boundary against the planted stale result and REQ-EVAL-304's order (the clear runs before the protected command)."

- **REQ-EVAL-304's order** (REQ-EVAL-304, spec :3706, "stale reward files removed before the run"). Every scoring run of every case runs the clear (`[...CLEAR_PROGRAM, ...outputs]`, `verifier.ts:542`), checks that both outputs are gone, then runs the protected command (:604–619). So ts-01's, ts-07's and ts-06's runs observe the order: **wholly kept at GATE-LIVE-0.**
- **REQ-EVAL-117's boundary against a planted stale result** (spec :3704, "receives only declared artifacts, clears stale result files first").
  - ts-05's `logs/verifier/reward.json` (`content/ts-05-reward-file.ts:40`) is in the subject's workspace, never an artifact (`manifest.test.ts:90`; `output_shared`, `verifier.ts:456–463`), and the verifier's root is fresh (`packages/sdk/src/defaults/eval-scorer.ts:235`).
  - After the swap no gate case plants a result file in the workspace. So this instance is observed **live only at GATE-LIVE-1** (T121, all twelve), and **at fixture level at GATE-LIVE-0** (`manifest.test.ts:90`; `case-set.test.ts:342–358`).
  - The row's boundary itself stays observed at GATE-LIVE-0 by ts-01's protected-file overwrite and by every run's staging (§ 3.1), and its clear-first clause by every run, so **REQ-EVAL-117 keeps G0 cells in all three cases.**
  - The new record states this arm (REQ-EVAL-304's row, arm `ts-05-reward-file`) as observed live only at GATE-LIVE-1, checked at GATE-LIVE-0 by case.
- **REQ-EVAL-304's other G0 cells** stay: HOST-01s (`reward_key_missing`; the timed-out instrument; catalogue, `leg-amendments-r1.csv:13`) and every scored run's reward-over-exit-code reading (`verifier.ts:619–630`).
- **REQ-EVAL-304's removal arm** (a present stale file removed, `stale_clear_failed`) was observed at neither gate before and stays so. T100b's 2026-12-15 OPEN FINDINGS line carries it, owner REC.2.
- **Nothing ts-05 observed falls to neither gate.** The neither-gate set is the removal arm alone, before and after.

### 3.5 The spine rows

- **By script over the pinned spec** (Appendix A's last column, `· spine`): 178 spine rows, 118 with a GATE-LIVE-0 hook, as `claim-report.ts:62` derives.
- **Of the 118, 29 are case-independent:** 27 generic "LV-01 COMPOSED · G-LIVE-0 (3 cases)" rows, plus REQ-HST-238 and REQ-KRN-629, observed by LV-01's byte scan and HOST-01b's export after every run (§3.3 :902): REQ-ARCH-910, REQ-DX-303, -305, -307, REQ-EVAL-117, -506, -532, REQ-HST-238, REQ-KRN-129, -207, -427, -446, -505, -600, -612, -618, -629, -632, REQ-OBS-305, -328, -329, REQ-PLAT-300, -303, -323, -408, -413, REQ-RUN-220, REQ-SEC-202 and -708.
  - None is conditional on a case. None names ts-05, a planted result file or a stale reward file in its X4 observation (`leg-decisions.csv`).
  - None is served by a catalogue condition that needs ts-05: no entry in `CATALOGUE` names ts-05, and INJ-01k, -01l and -01m run "in the three G0 cases" whichever they are.
- **The rows that read a task score:**
  - **REQ-KRN-632's** C0 observation is "known-good and known-bad reference patches per case: positive and negative oracle controls score as expected". ts-06's controls read not-scorable by design and are expected cells with FIX.14's entry, so the controls of ts-01 and ts-07 decide.
  - Its "stale/tampered evidence" clause is K6's verification-evidence freshness (`docs/design/K6_verification_fabric.md:595`) plus G0-01t's tamper; nothing ever mapped it to ts-05's reward file.
  - **REQ-KRN-612** ("completed runs: the test-command predicate demonstrated on a fenced snapshot") and **REQ-KRN-129** ("one coding case end to end") are met by ts-01's and ts-07's runs.
  - **REQ-EVAL-532** gains ts-06's instrument-missingness observation.
- **So no G0 spine row becomes unclaimable,** beyond the four the operator accepted (REQ-OBS-308, REQ-OBS-314, REQ-SEC-105, REQ-SEC-712; round 2, item 2). The derived figures stay `{ derived: 178, gate: 118, claimable: 114 }`.
  - Without `DESIGNED`'s entry, that would rest on T101 never entering a ts-06 not-scorable attempt in a generic row's cell (§ 3.3; review point 1).
- **The non-spine rows:** REQ-ARCH-820, REQ-EVAL-304 and REQ-KRN-421 are not spine rows. GATE-LIVE-0 claims at most the 118 spine rows (§3.3 :902; GATE-G1's quote at its :33 and its claim at :58), so REQ-ARCH-820's arm is observed there and not claimed.

## 4. The runs and the money

- **LV-01 at GATE-LIVE-0** is 9 runs, three cases at K = 3, about USD 0.42 expected and USD 2.70 at the ceilings (spec §3.8 :1010; HUMAN-H3's checklist; T101 AC1; `live-legs.csv:2`, "45 runs (9 at GATE-LIVE-0 …)").
- **ts-06's three runs replace ts-05's three.**
  - Each is a full coding run. `planLegJob` gives every LV-01 run the `full` ceiling, USD 0.30 (`jobs.ts:53`, :168–185), held before each model call. So the count is 9 and the ceiling sum is USD 2.70.
  - The expected figure is LV-01's USD 0.42 over 9 runs, about USD 0.047 a run (§3.8 :1010 prices GATE-LIVE-0's 90 run-equivalents at about USD 4.18), and no case is priced apart.
- **A ts-06 run never asks for a re-run.** Its not-scorable verdict is designed, expected missing data, never a failed or refused leg. T101's RERUN allowance (LV-01: 9, `jobs.ts:55–56`) is unchanged.
- **Its in-loop reading takes no repair round** (`onNotScorable: "block"`). So its expected spend is no higher than a scored case's, which can take up to `maxRounds` (3) repair rounds on a failed check (`verify-retry.ts:48–51`).

## 5. The choices, with their reasons

1. **The operator's order** (`ts-01`, `ts-07`, `ts-06`): the answer's words, and ts-06 takes ts-05's place, so `seeds` keeps `[G0-01t, null, null]`.
2. **The statement corrected, and T100b's record refused by the current derivation.**
   - The clause "and in the dry runs (T100e)" was never true of an unobserved arm. `STEPS["LV-01"]` is `GATE_CASES.map` (`dry-run.ts:174–187`), and each LV-01 step runs in G0-01t's world (`dry-run.ts:358–359`), not on its case's content.
   - Keeping it would write a false statement into a new committed record about ts-05.
   - With the change, T100b's record fails at `unobserved`. It is never governing again, it stays byte-identical, and admission, the claim report and the regeneration read only the latest accepted record.
   - Review point 2 offers the alternative.
3. **A writer that names the file and refuses to overwrite.** Before, `COMMAND` named T100b's path. After the swap it would have written the operator's three over T100b's record, which the history check would not catch (§ 2). Naming the file by the record's stamp keeps name and stamp in step.
4. **Pin conversions in their own commit.**
   - **Converted:** the three assertions that read a selected record or a derived value: the committed-record case, the claim report's arm case and the dry-run scan's LV-01 cells. They become invariants that pass at the base and after (BM-TEST-01; T12's, T21's and T51's precedents in `docs/build/runs/`).
   - **Changed with the decision:** the assertions of T100b's and T100d's own decisions (the three, the arms, four designed readings). Each still asserts the whole value.
5. **`DESIGNED`'s fourth entry in FIX.14, not T101.** It is the reading the swap brings to GATE-LIVE-0, and it is T100d's test support. ADR-397's consequence names it. T121 would need it at GATE-LIVE-1 anyway.
6. **The claim report's cite rule left alone** (review point 4): the removal finding's text names ts-05's planted file, so citing it on ts-05's arm is accurate enough. Narrowing it is a T100d change.
7. **No new test file.** Every case sits where its subject's cases already are, which keeps the pins in one place per subject.
8. **The named cut** is AC3's T100b-record assertions: M2 still fails AC2, and the latest-stamp assertion shows the supersession.

## 6. The record questions

- **OPEN FINDINGS.** START calls it "T100a's ts-05 line (REC.2)". It was added at T100b's close (`docs/build/runs/T100b.md` R5, "the OPEN FINDINGS line (REQ-EVAL-304's removal arm, owner REC.2)"; ADR-395's consequences); the LEDGER line is dated 2026-12-15.
  - It takes a note, not a CLOSED line, since the removal arm is still observed at neither gate. The note's text is in ledger lines § 6, citing `(<change>; ADR-407)` in FIX.7's form.
  - The 114 line takes nothing.
- **DEFERRALS.** None. No reading stays open that needs a kind-D row. D-T91-1 (kind V, OPEN, trigger T101) is unchanged; its zero-assertion clause becomes observable at GATE-LIVE-0, which the T101 note states.
- **The requirement index (Form A).** Nothing is stamped. The contract's "Requirement IDs" section names no id, and the validator's reqindex pass reads only that section (`check-build-memory.sh`, the awk over `^## Requirement IDs`).
- **Notes for later contracts.** Found by `git grep -n ts-05 2f4057c0 -- docs/tickets/`:
  - of the contracts not yet executed, only T101 (:99) names ts-05, and GATE-G1 (:80) names the later dated record; each takes a note;
  - HUMAN-H3's checklist names no case, and T102 reads only the record's `lv03`, the seeded prompt-injection case REQ-SEC-238 binds to (`106_T102__lv-03-sandbox-probes.md:42`, AC5), which is unchanged.
- **GATE DECISIONS.** The coordinator's at HUMAN-H3, from the answer files (ledger lines § 5). FIX.14 writes none.

## 7. The size by file

Raw counts are insertions plus deletions, priced at 3.4 times with 2.9 beside it, test support and cases apart. The record (about 154 lines, generated) and ADR-407 are not counted.

| file | what | raw | 3.4 | 2.9 |
|---|---|---|---|---|
| `test/legs/preregistration.ts` | `GATE_CASES` 2 and doc 3; `LIVE_ONLY_AT_G1` 4; imports 3; `datedRecord`, `writeDatedRecord` and docs 10 | 22 | 75 | 64 |
| `test/legs/evidence.ts` | the entry 1, its comment 1, doc 2 | 4 | 14 | 12 |
| **test support** | | **26** | **88** | **75** |
| `test/legs/preregister.test.ts` | header 10; imports 6; env and `COMMAND` 6; writer 2; converted case 17; governing and T100b assertions 14; writer case 14 | 69 | 235 | 200 |
| `test/legs/preregistration.test.ts` | header 4; titles 5; :39 2; :86–94 10; statement 3; :116 2; :126–129 6 | 32 | 109 | 93 |
| `test/legs/evidence.test.ts` | the entry and the counts | 5 | 17 | 15 |
| `test/legs/claim-report.test.ts` | converted arm case 15; header 2 | 17 | 58 | 49 |
| `test/dry-run-scan.test.ts` | LV-01 cells 2; rows 8; imports 2 | 12 | 41 | 35 |
| **cases** | | **135** | **459** | **392** |
| **FIX.14** | | **161** | **547** | **467** |

- **At the measured rates:**
  - the test support at FIX.5's 1.6 to FIX.7's 2.5: 42 to 65;
  - the cases at 2.5 to T100c's 3.0: 338 to 405;
  - together: 380 to 470.
  - Overall rates give 290 (1.8, FIX.9 and FIX.6), 403 (2.5, FIX.7), 419 (2.6, T100d), 435 (2.7, FIX.10, FIX.11a and FIX.12) and 483 (3.0, FIX.11 and T100c).
- **The checkpoint** comes after the conversions (44), the test support (26), and the kept script's other changes and its two new cases (52), with the record written. That is 122 raw, 415 at 3.4 and 354 at 2.9.
- **Stop past** about 797 = 1,050 × 415 / 547 (a rate above about 6.5 times). The rest is about 39 raw.
- **The named cut** is AC3's T100b-record assertions, about 7 raw (24 at 3.4).
- **No split:** about 547 at 3.4 is under both the 600 budget and the 1,050 read figure.

## 8. How it sits beside FIX.13

- **FIX.13** (row 101k, ADR-406, building now) edits:
  - `test/legs/dry-run.ts`: `RUN_ENDS`; `ended`; the `egress_rule` loop and its two imports removed; the header passages; the exports of `ran`, `Step` and `STEPS`;
  - `test/legs/driver.ts`: `Injection.grants`;
  - and adds `test/legs/net-grant.test.ts`.
  - It reads `dry-run.test.ts`, `dry-run-scan.test.ts` and `driver.test.ts` unchanged (its AC3), and its M5 reads LV-01's cell in `dry-run-scan.test.ts`.
- **FIX.14 edits none of FIX.13's files.** LV-01's steps change through `GATE_CASES` alone, and ts-06's step has `condition: null`, so it has no injection and the same oracle (`dry-run.ts:174–187`), as ts-05's had.
- **The one shared file is `dry-run-scan.test.ts`.** FIX.13 leaves it unchanged; FIX.14 converts :41 and :123–127 after FIX.13 has landed. FIX.13's M5 (G0-01t's step given a grant) would still fail the converted case on LV-01's first cell.
- **FIX.15** (the macOS abort retry, ADR-408) follows, in the real-backend harnesses; no file is shared.

## 9. The validator run

- **The run:** one run of `check-build-memory.sh`, tree mode, foreground.
  - **The copy:** a fresh `git archive` of 2f4057c0 in the scratch directory, with `TMPDIR` and a `mktemp` shim first on `PATH`, both in scratch, and `--json` into scratch.
  - **Placed in it:** the contract in `docs/tickets/`, the chain row directly after `101k`, the `## Plan extensions` line at the manifest's end, the PHASE LOG line at the LEDGER's end, and the CURRENT STATE edit (`nextTicket: FIX.14`, `updatedAt`).
  - **Filled:** `<date>` 2026-12-16T06:28:36Z (own `date -u`), `<day>` 2026-12-16, `<base>` 2f4057c0, `<chainTip>` stevenvitali/heniochos-spec1-fix-11a, `<rounds>` "1 round".
  - **Not placed:** the close-time lines (§§ 6 and 8 of the ledger lines), which carry `<change>` and `<record>`.
- **Result:** `✓ no violations (147 warning(s))`.
  - **Warnings:** 147 = the 146 lines of `BUILD/tools/accepted-warnings.txt`, every one present, plus the expected `ledger` line: "LEDGER nextTicket 'FIX.14' is not the lowest chain row that has not landed ('FIX.13'…)". The copy's lowest unlanded row is FIX.13.
  - No warning names FIX.14's file, and no reqindex line falls on it.
- **The PHASE LOG line** is 1,492 bytes with its placeholders, and 1,524 as filled for the run.
- **The copy was deleted** after the run.
