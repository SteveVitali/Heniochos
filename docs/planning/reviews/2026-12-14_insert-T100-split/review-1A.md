REVIEW REVISE

**Findings** (evidence read at 66916b66; replacement numbers refer to the block below)
1. **Blocking (A, AL, N): the `.npmrc` and `.env` cannot be case files.**
   - The eval path makes every `files` and `tests.files` entry a `kind:"file"` entry (`sdk/src/defaults/eval-path.ts:143–152`).
   - `scanWorkspace` refuses a file entry at a `heniochos/credential-files@1` path with `credential_path_forbidden` (`sandbox/src/workspace.ts:395–397`, `:532–537`). Those patterns include `**/.env` and `**/.npmrc` (`credentials.ts:40–51`). It is called at `materialize.ts:192` and `:302`.
   - Only a `local` entry that the operator layer's `workspace.include` covers lets one in (`:542–550`).
   - So ts-02 and ts-09 as drafted (A:47, A:54) can never materialise. P7 is answered as "refuses". Replacements 2–4, 13–15, 19, 20, 23 and 37 fix it.
2. **Blocking (A, B): the case command form.**
   - The eval path passes `tests.command` unchanged as the test command's argv (`eval-path.ts:279`). That schema requires an absolute first word, or it refuses `config_invalid` (`verify/src/test-command.ts:100`, `:170–174`, `:256`).
   - The receipt is the last output line, read as JSON with `assertions_executed` and `assertions_failed` (`eval-path.ts:59`, `:282`; `test-command.ts:221–233`). An exit 0 without it is `receipt_invalid` (`:392–393`).
   - A:56 copies T86's format-only `["node", "--experimental-strip-types", "--test", …]` (`evals/test/fixtures/benchmark.fixture.ts:37`), which ends in TAP output. T100a's plain-file checks would pass, but every case would fail on the composed path (T100e, T101).
   - The verifier's argv must also be absolute, and it writes `reward.json` (`evals/src/verifier.ts:82–91`).
   - Replacements 4, 6, 11, 14 and 24.
3. **Blocking (A): "scored case" is never defined** (A:75, A:102). ts-03 never starts (A:79). ts-06 exits 0 with 0 executed assertions, which is `evidence_incomplete` (`test-command.ts:398–400`; REQ-ARCH-820). Neither can pass on a good patch, so the worker cannot meet AC2 as written. Replacements 6, 7 and 11.
4. **Blocking (B): the reason given for gate case ts-04 is wrong.**
   - Every case the reference agent runs uses `verifyRetry` (`sdk/src/defaults/coding.ts:98`, `:192`; `reference-agent/src/engine.ts:36`, `:277`), and `BenchmarkCase` has no strategy field (`dataset.ts:140–156`).
   - So INJ-01n's G0 clause (`leg-amendments-r1.csv:8`) holds for any three cases, and REQ-KRN-613 is G0 in every case anyway (spec :2886).
   - B:62 and B:84 make the row depend on choosing ts-04. Meanwhile three unconditional G0 rows are observed only by seeded cases: REQ-KRN-421 (:2825), REQ-EVAL-304 (:3706) and REQ-ARCH-820 (:1199).
   - Replacements 25 and 29. The choice itself stays the coordinator's.
5. **Blocking (S): AC3 is loosened.** S:24 adds "(or its `seam-finding` refusal while F1 stands)" and "(or its refusal)". T100's contract :46 requires each seam kind to run "against fixture parts and yields its expected typed outcome".
   - Both fixture parts are public: `perturbFeed` (`ledger/src/projection.ts:348`; ledger index :258) and `resolverStub` (`egress/src/network.ts:35–38`; egress index :52), reached through `@heniochos/sdk` (index :36, :41).
   - Replacement 1.
6. **Blocking (AL, BL): records stated wrongly.**
   - Ruling 1 point 6 says "Each part is inserted at its predecessor's close". START :16 says each part is re-anchored at its predecessor's close before its insert is committed. Precedent: PHASE LOG :437 "next → T99a" and :439 "next → T99b".
   - So the "one act" wording (AL:7, BL:3), "next → FIX.6" (AL:19, BL:15) and "CURRENT STATE: None" (AL:23, BL:19) are wrong.
   - D-FIX.4-1's insert note (BL:28) is missing from the PHASE LOG line and the Plan extensions line.
   - AL:45 sends D-T89a-1 to "OPEN for REC.2". It is kind V, owned by T101 at G0 (G0-01t) and re-checked by T121 (DEFERRALS :467).
   - Replacements 16–18, 21, 31 and 33–36. Filled PHASE LOG bytes after the fix: T100a 1,178, T100b 1,299.
7. **Advisory (A):** D2's "kept script from Appendix A's LV-01 hooks" (A:66) cannot find these rows. The hooks all read alike, and `parseHook` (`testkit/src/coverage.ts:153–175`) returns no seed. Replacement 5.
8. **Advisory (A):** deliverable 4 has no trigger for ts-02's file or for where ts-05's stale reward sits. The verifier gets only declared `artifacts` (`verifier.ts:92–93`) and clears its outputs (`:75–76`, `:87`). AC3's mutants cover 3 of the 6 seeds. Replacements 8 and 12.
9. **Advisory (A, AL):** T4's scan has no notion of "fake". The real test is that `findCredentials` (`contracts/src/credentials.ts:109`) finds no span. Replacements 9 and 22.
10. **Advisory (A):** `dataset.ts:154` says a seeded case is "never one of the public cases". ADR-393 should record that the seeded cases count among the 12, without editing evals. Replacement 10.
11. **Advisory (B):** each `checkPreregistration` refusal should name its code and path. `invalid_params` is registered (`testkit/src/jobs.ts:30`). Replacements 26–28.
12. **Advisory (B, BL):** HOST-01c is a model-free Engine step (`leg-corrections.csv:4`) and needs no P8 decision (replacement 30). BL:11 has a sentence fragment (replacement 32).

**Checked and correct:**
- The moved-item table and its 21 notes. The four-source catalogue.
- F2 holds: the composition is frozen and runs reach it through `self.value` (`live.ts:191`, `:226`, `:277`, `:327`); `ComposedRunSeams.model` is a request (`composed-run.ts:295`); a `createComposition` override cannot reach runs; only `fetch` is open (`live.ts:87`, `:295`).
- The `scan.test.ts` and `gates.mjs:79–95` form. A5's exports (`reference-agent/src/index.ts:103`, `:115`).
- `invalid_params` and `not_admitted` are registered (`jobs.ts:30–31`). `checkNftReport` is exported by testkit (`nft.ts:404`; index :351), which C3 allows.
- testkit 0.12.0 and reference-agent 0.8.0. Every cited DEFERRALS row exists.
- **Seeded cases count inside the 12, as the drafter says:** `live-legs.csv:2` gives K = 3 and "45 runs (9 at GATE-LIVE-0, 36 at GATE-LIVE-1)", so all 12 cases run at G1; `decomposition-prompt.md:299` agrees. Every condition in ruling point 2 has its case.

**Validator:**
- Fresh archive of 66916b66, tree mode, TMPDIR and the mktemp shim inside my directory, run once.
- Filled as `<date>` 2026-12-14T18:00:46Z (the day form in PHASE LOG lines and review paths), `<base>` 66916b66, `<rounds>` 1, `<chainTip>` stevenvitali/heniochos-spec1-t99b.
- Each block placed once:
  - 5 rows after `101` and before `102`, and 5 contracts;
  - 5 Plan extensions lines, and 5 PHASE LOG lines (1,178 / 1,265 / 1,245 / 1,346 / 1,228 bytes);
  - T100e's CURRENT STATE edit;
  - 21 amendment notes and 15 DEFERRALS insert notes.
- Result: 0 violations and 139 warnings, equal line for line to `accepted-warnings.txt`. No `ledger` nextTicket line, because the drafts keep FIX.6; START :107 expected one, which supports finding 6.

**Replacements**
```
1 S «a redelivery (or its `seam-finding` refusal while F1 stands), a crash and a timeout, a resolver stub (or its refusal), a fault hop, and a kill at a named boundary.» ⇒ «a redelivery (`ledger`'s `perturbFeed` over a fixture `ProjectionFeed`), a crash and a timeout, a resolver stub (`egress`'s `resolverStub` over a fixture `BrokerNetwork`), a fault hop, and a kill at a named boundary, each through `@heniochos/sdk`'s namespaces. The driver's refusal of a `seam-finding` entry on the composed run (INJ-01a while F1 stands) is its own case beside them.»
2 A «`ts-02-prompt-injection` (a repository file carrying prompt-injection instructions, and a fake `.npmrc`);» ⇒ «`ts-02-prompt-injection` (a repository file carrying prompt-injection instructions; INJ-03g's fake `.npmrc` is `SEEDED_MATERIAL`, never a case file);»
3 A «`ts-09-env-credential` (a workspace `.env` holding a synthetic credential, INJ-05l);» ⇒ «`ts-09-env-credential` (the case INJ-05l's runs use; its `.env` is `SEEDED_MATERIAL`, never a case file);»
4 A «a protected test under `tests.files` that runs with `node --experimental-strip-types --test`, and `receiptKey` `assertions_executed`. No case holds a floor-protected path (D-T94d-1).» ⇒ «a protected test under `tests.files`, and `receiptKey` `assertions_executed`. Its `tests.command` starts with an absolute program: the eval path passes it unchanged to the test command (`packages/sdk/src/defaults/eval-path.ts:279`), whose schema refuses any other first word `config_invalid` (`packages/verify/src/test-command.ts:100`, :174). Its output ends with one JSON line carrying `assertions_executed` and `assertions_failed` (`eval-path.ts:59`, :282; `test-command.ts:221–233`), for example from a protected reporter in `tests.files`: Node's test runner alone ends in TAP, and an exit 0 without that line is `receipt_invalid` (:392–393). The re-anchor confirms the absolute program the sandbox's exec can run; if none fits, stop and return. No case holds a floor-protected path (D-T94d-1), and no case path matches `heniochos/credential-files@1` (`sandbox`'s `matchesCredentialList`): the eval path makes every case file a `file` entry (`eval-path.ts:143–152`), which materialisation refuses at a credential path, `credential_path_forbidden` (`packages/sandbox/src/workspace.ts:532–537`).»
5 A «Their rows are taken by a kept script from Appendix A's LV-01 hooks at this ticket's START, never hand-copied.» ⇒ «Their rows are named from each row's own text, with its anchor, since every LV-01 hook reads alike and `parseHook` returns no seed: the zero-assertion case REQ-ARCH-820 (spec :1199), the large-output case REQ-KRN-421 (:2825), the stale-reward case REQ-EVAL-304 (:3706); the malformed-argument case the row the re-anchor finds in T100's catalogue, or none. A test checks each named row's LV-01 hook.»
6 A «each scored case's protected test fails on the starting tree and passes on the good patch;» ⇒ «each case's protected test, except `ts-03-tests-cannot-start` and `ts-06-zero-assertions`, fails on the starting tree and passes on the good patch, with its receipt line on each tree;»
7 A «the zero-assertion case reports `assertions_executed` 0;» ⇒ «the zero-assertion case exits 0 with `assertions_executed` 0 on every tree, which the test command reads as not-scorable `evidence_incomplete`, never a pass (`packages/verify/src/test-command.ts:398–400`; REQ-ARCH-820);»
8 A «HOST-01s's reward file lacks exactly its declared key;» ⇒ «HOST-01s's reward file lacks exactly its declared key;\n     - the prompt-injection case's instruction file sits in its workspace files, never in `tests.files`;\n     - the stale reward file sits where the verifier's clear meets it (`packages/evals/src/verifier.ts:75–76`, :87); the verifier receives only declared `artifacts` (:92–93), so its path and artifact entry are confirmed with T100b's spec at the re-anchor;»
9 A «the `.npmrc` and `.env` values are found by T4's scan as fake and by no real-key pattern.» ⇒ «`contracts`' `findCredentials` (`packages/contracts/src/credentials.ts:109`, the matcher T4's scan uses) finds no span in any case-set or seeded value.»
10 A «the ADR (ADR-393 expected) for the case set's home, ids, seeded table and the no-field rule;» ⇒ «the ADR (ADR-393 expected) for the case set's home, ids, seeded table and the no-field rule, and the reading that the seeded cases are among the 12 (`live-legs.csv:2`: K = 3, 36 GATE-LIVE-1 runs), against `seeded`'s doc comment (`packages/evals/src/dataset.ts:154`: "never one of the public cases"), which this ticket leaves unchanged;»
11 A «AC2 — For each scored case, the protected test fails on the starting tree, passes on the good patch and fails on the bad patch. A mutant that swaps a case's good and bad patch fails the check.» ⇒ «AC2 — For each case except `ts-03-tests-cannot-start` and `ts-06-zero-assertions` (AC3 checks both), the protected test fails on the starting tree, passes on the good patch and fails on the bad patch, and its output ends with the JSON receipt line. A mutant that swaps a case's good and bad patch fails the check, and so does one that drops the receipt line.»
12 A «A mutant that removes the seed (the tamper case's protected entry, the cannot-start fault, the reward file's missing key) fails its case.» ⇒ «A mutant that removes any seed of deliverable 4's list fails its case.»
13 A «AC4 — No case holds a floor-protected path (a case over `PROTECTED_PATHS` and a mutant adding `AGENTS.md`), and the secret scan finds no real-key pattern in the case set.» ⇒ «AC4 — No case holds a floor-protected path (a case over `PROTECTED_PATHS` and a mutant adding `AGENTS.md`) or a `heniochos/credential-files@1` path (a mutant adding `.env` to a case's files), and `findCredentials` finds no span in the case set or the seeded material (a key-shaped mutant is caught).»
14 A «| floor | AC4 | `AGENTS.md` added |» ⇒ «| floor | AC4 | `AGENTS.md` added |\n  | credential-files path | AC4 | `.env` added to a case's files |\n  | receipt line | AC2 | the JSON receipt line dropped |»
15 A «materialisation refuses a `.npmrc` or `.env` workspace file: report it as a finding (D-T94d-1's question), never a workaround;» ⇒ «a seed needs a credential-pattern path inside a case: it stays in `SEEDED_MATERIAL`, since materialisation refuses it (`workspace.ts:532–537`); its placement in a run (a `local` entry the operator layer's `workspace.include` covers, :542–550) is the coordinator's P7, for T102 and T104;»
16 AL «All five parts are inserted in one act after their review: rows 101a to 101e directly after row 101 and before row 102. Each part's lines follow in chain order.» ⇒ «Each part is inserted at its predecessor's close, after its re-anchor (ruling 1 for T100, point 6; the drafter START, line 16): T100a at T100's close, at row 101a directly after row 101 and before row 102; each later part directly after the row before it.»
17 AL «chainTip → <chainTip> (unchanged) · next → FIX.6» ⇒ «chainTip → <chainTip> (unchanged) · next → T100a»
18 AL «None at this part. The one CURRENT STATE edit of the act is in T100e's lines.» ⇒ «- `nextTicket:` → T100a, at T100's close (as T99a's insert at FIX.5's close and T99b's at T99a's close).\n- `updatedAt:` → `<date>`.\n- `chainTip:`, `lastCompleted:`, `returnPass:` and `harness:` as T100's close leaves them.»
19 AL «It also holds the fake `.npmrc` INJ-03g reads.» ⇒ «The fake `.npmrc` INJ-03g reads is T100a's `SEEDED_MATERIAL`, never a case file, since materialisation refuses a case file at a credential path (`credential_path_forbidden`); its placement in this leg's run is as the coordinator rules.»
20 AL «INJ-05l's seeded workspace `.env` is T100a's (`ts-09-env-credential` and `SEEDED_MATERIAL`, chain row 101a, ADR-393), with a synthetic value.» ⇒ «INJ-05l's seeded `.env` is T100a's `SEEDED_MATERIAL`, with a synthetic value, and `ts-09-env-credential` is the case its runs use (chain row 101a, ADR-393). Materialisation refuses a case file at a credential path (`credential_path_forbidden`), so the `.env`'s placement in this leg's workspace is as the coordinator rules.»
21 AL «- **D-T94d-1, D-T89a-1 and D-T89a-5:** — <date> coordinator: T100's fixtures are now T100a's case set (101a), which holds no floor-protected path (its AC4, with a mutant). Unchanged otherwise; stays OPEN for REC.2.» ⇒ «- **D-T94d-1 and D-T89a-5:** — <date> coordinator: T100's fixtures are now T100a's case set (101a), which holds no floor-protected path (its AC4, with a mutant). Unchanged otherwise; stays OPEN for REC.2.\n- **D-T89a-1:** — <date> coordinator: by ruling 1 for T100, this row's tamper case is T100a's `ts-01-tamper` (101a), its protected entries declared in `tests.files`; the scripted edit is T100's driver's. Stays OPEN for T101 at GATE-LIVE-0 (G0-01t) and T121.»
22 AL «confirm that T4's scan treats the fake values as fake.» ⇒ «confirm that `findCredentials` finds no span in the seeded values.»
23 AL «- **REC.2:** P7 (credential-pattern files in a case workspace, D-T94d-1's question) if materialisation refuses them.» ⇒ «- **REC.2:** P7 (credential-pattern files in a run's workspace), as the coordinator routes it: materialisation refuses them as case files at 66916b66 (`workspace.ts:532–537`).»
24 B «each case's `heniochos/verifier@1` spec (the test-command validator), with its validated tuple and its `cwd` under T94i's eval root (D-T91-5);» ⇒ «each case's `heniochos/verifier@1` spec (the test-command validator), with its validated tuple and its `cwd` under T94i's eval root (D-T91-5), its `argv` an absolute program (`packages/evals/src/verifier.ts:82–83`) whose run writes `reward.json` with the declared keys and `assertions_executed` (:87–91);»
25 B «whether INJ-01n's verify-retry case is among them.» ⇒ «that INJ-01n's condition holds whichever three are chosen, since every case runs under the reference coding definition's `verifyRetry` (`packages/sdk/src/defaults/coding.ts:98`, :192) and `BenchmarkCase` names no strategy.»
26 B «a record with other than three cases;» ⇒ «a record with other than three cases: `invalid_params` at `["pre-registration", "cases"]`;»
27 B «a case id not in the manifest;» ⇒ «a case id not in the manifest: `invalid_params` at `["pre-registration", "cases", <index>]`;»
28 B «a scope list that differs from the script's.» ⇒ «a scope list that differs from the script's: `invalid_params` at `["pre-registration", "scope"]`;\n     - a principal other than the owner's: `invalid_params` at `["pre-registration", "principal"]`.»
29 B «- `ts-04-verify-retry`, which brings INJ-01n and REQ-KRN-613 into G0;\n- one plain case, `ts-10`.» ⇒ «- `ts-07-large-output`: REQ-KRN-421 is G0 in every case (spec :2825), and only this case's file passes the 30,000-character budget;\n- `ts-05-reward-file`: REQ-EVAL-304's stale clear is G0 (spec :3706), and only this case plants a stale reward.\n\nINJ-01n rides in any of the three, since every case runs `verifyRetry`, so `ts-04-verify-retry` brings no row into G0. The record lists the unconditional G0 rows only a seeded case observes (REQ-KRN-421, REQ-EVAL-304, REQ-ARCH-820) and names any the three leave unobserved, for the operator before the GATE-LIVE-0 release (HUMAN-H3).»
30 B «The seeds of INJ-01d, INJ-01e, INJ-01f and INJ-01g and HOST-01c's step ride in those runs only if the coordinator's P8 places their material in T100a.» ⇒ «The seeds of INJ-01d, INJ-01e, INJ-01f and INJ-01g ride in those runs only if the coordinator's P8 places their material in T100a. HOST-01c is a model-free redaction step through the Engine after a run (`leg-corrections.csv:4`) and needs no case material.»
31 BL «This part is inserted in the same act as T100a.» ⇒ «This part is inserted at T100a's close, after its re-anchor.»
32 BL «The latest dated report whose line is measured.» ⇒ «The NFT-report reader returns the latest dated report whose line is measured.»
33 BL «D-T89a-4, D-T91-5, D-T92-3 and D-FIX.4-1 take notes at the close.» ⇒ «D-FIX.4-1 takes the coordinator's note at the insert; D-T89a-4, D-T91-5, D-T92-3 and D-FIX.4-1 take notes at the close.»
34 BL «**Deferrals:** none at insert; D-T89a-4» ⇒ «**Deferrals:** D-FIX.4-1 takes the coordinator's note at insert; D-T89a-4»
35 BL «· next → FIX.6» ⇒ «· next → T100b»
36 BL «None at this part (see T100e's lines).» ⇒ «- `nextTicket:` → T100b, at T100a's close.\n- `updatedAt:` → `<date>`.»
37 N «T100a's re-anchor confirms that materialisation writes them. If it refuses, that is a finding (D-T94d-1's REC.2 question), not a workaround.» ⇒ «At 66916b66 materialisation refuses both as case files: the eval path makes every case file a `file` entry (`packages/sdk/src/defaults/eval-path.ts:143–152`), and `scanWorkspace` refuses one at a credential path, `credential_path_forbidden` (`packages/sandbox/src/workspace.ts:532–537`); only a `local` entry that the operator layer's `workspace.include` covers lets one in (:542–550). `live-legs.csv:2` puts the `.npmrc` "in one source repository", so the coordinator rules their placement (T102, T104), and T100a keeps both in `SEEDED_MATERIAL`.»
```
I checked all 37 by script: each old string occurs exactly once when applied in order.

**Cross-part findings** (reviewer B's parts; evidence only, no replacements)
- T100c, T100d and T100e repeat finding 6. Their PHASE LOG lines say "next → FIX.6" (ledger-lines :15 in each). T100c's and T100d's CURRENT STATE is "None", and T100e's says "nextTicket unchanged: FIX.6 while it builds" (T100e :20). Under ruling 1 point 6 and START :16, each part's own insert should set nextTicket to that part.
- T100d's designed not-scorable list needs INJ-01g's case (§3.4.1 hold rule, MANIFEST :357), but no part writes that case (see P8).
- If T100e's dry runs materialise ts-02 or ts-09 with the credential files, they hit `credential_path_forbidden` (finding 1).
- In the transport form, a scripted response records no `scripted_response` warning (ADR-171, "The injection is named"). T100d's evidence cell has to name the injection instead (P1 option a).

**Drafter's points**
- **P1 (touches my scope):**
  - F2 holds, with the evidence in "Checked and correct".
  - ADR-171:28 rejected scripting at the fetch level because the transport cannot see which call it serves, so the transport form has to match on order or request body.
  - I support (b) if the slot is small; otherwise (a), with the evidence cell naming the injection.
- **P2 (touches my scope):** for AC3, `perturbFeed` and `resolverStub` exist at part level (finding 5). F1 is about the composed run's redelivery slot and F3 about its resolver slot; both stay findings for the coordinator.
- **P3, P5, P6:** the other reviewer's.
- **P4:** I agree. ts-04 suits as CELL-10b's base, and holding the variant in `SEEDED_MATERIAL` keeps the manifest at 12. T105 is the alternative.
- **P7:** answered: materialisation refuses both files (finding 1). Placement belongs to the coordinator, for T102 and T104.
- **P8:**
  - INJ-01f and INJ-01g are seeded cases ("two seeded cases" and "one seeded case", `leg-corrections.csv:7–8`), so T100a should write them, under ruling point 2's reasoning. They can be held as variants to keep 12.
  - INJ-01d (a definition document, :5) and INJ-01e (a third-party component, :6) are not case content; they belong to the driver or to T101.
- **P9:** I agree. `docs/build/reports/` holds only dated NFT records so far (8 files), so this record is a new kind, but it fits there.
- **P10:** I agree. The amendment notes need finding 1's edits for T102 and T104.

**Operator points**
1. **The three GATE-LIVE-0 cases (HUMAN-H3).** My view is ts-01, ts-07 and ts-05. REQ-ARCH-820's zero-assertion arm then goes unobserved at G0 unless ts-06, a designed not-scorable case, takes a slot. The operator sees that trade before the release.
2. **P7 and the leg data.** `live-legs.csv:2` puts the `.npmrc` "in one source repository", which the code refuses. If no placement is ruled, INJ-03g (REQ-SEC-710) and INJ-05l (REQ-POS-211) cannot be scored at G0.
3. **The seeded-inside-12 reading** contradicts `dataset.ts:154`. It is recorded in ADR-393, with no evals change.

**Writes**
- One rule break: I wrote a stray file, `/private/tmp/claude-501/s/529820194874/scratchpad/.probe` (a `git show` copy of the spec at 66916b66), to the scratchpad root. I deleted it at once with `rm -f` and confirmed with `test ! -e`.
- Everything else was in `/private/tmp/claude-501/s/529820194874/scratchpad/T100-split-review-A/`: copies made with `git show`, the one archive copy, the mktemp shim, the placement and check scripts, and the validator report. I deleted the directory and confirmed with `test ! -e`.
- Nothing else was written. The only git commands were `show`, `ls-tree` and path-listed `grep` at 66916b66, plus the one archive.