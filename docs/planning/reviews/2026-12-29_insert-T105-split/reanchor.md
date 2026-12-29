REANCHOR-DONE T105

Re-anchor stamped 2026-12-29T22:53:12Z. The tip is `9c1ec461620ebd63e5ffd4d41749a080477c03f4`, confirmed before the first read and again at the end. `out/t101/STOP-PAID` is present. I changed no tracked file, made no paid, provider or network call, and deleted my scratch directory (`test ! -e` passed). In this report, R means I read it and I means I inferred it. Lines are at the tip unless marked "base" (`11f59a87`). Paths are under `packages/reference-agent/test/` unless the path gives its package.

**The differs and absent items you need to rule on**
1. **P8 differs** (`scope.md:26`). The draft expects the mid-stream cancel to end the run `cancelled`, over the aborted call's `budget_unpriced` (`kernel.ts:1528–1540`). That code is unchanged, but the landed records say otherwise. A `runs/cancel` with a model call in flight ends the run `ledger.run.failed` `budget_unpriced`/`policy` (ADR-437 decision 7(a); LEDGER:130, owner T105, OPEN). A drain held after the call's first event fails the run the same way (LEDGER:136, owner T105, OPEN). P8's return clause covers only the charge record, not the run's end. (R)
2. **P5 is already answered by a landed record** (`scope.md:23`). A model error before any usage, including a 4xx, 5xx, 429 or 529, ends the run `failed/budget_unpriced` (policy), not `model_error` (LEDGER:153, owner T105; contract note `109_T105…md:108`). Such a call is forwarded with no usage, so none of the spend rule's first four reads takes it and the job holds. LV-02/3 is the precedent: it ended `held` with `reservation_held` at trial 5, call 1 (journal event 21). Ruling 3, point 2's return is the likely path. (R for the 400; I for the 404, the 401 and the 429)
3. **ADR numbers.** ADR-451 is T104g.1's and ADR-452 is T104h's. The next free ADR is **ADR-453**, so every drafted ADR from 451 up shifts by +2. T105i's "ADR-450" (meant as T104h's) becomes ADR-452. (R)
4. **A22's form differs.** The 17 admissions all ended, as drafted. But LV-01/1 to /3 ended `held` and were then reconciled (the book reads `isHeld` false), and LV-02/3 ended `held` and stays held, with its USD 1.50 claimed. The landed form is T104's `lv05Journal` (`legs/lv05-fixture.ts:28`, which builds thirteen admissions). T105's fixture journal needs that form plus LV-05/1 to /4 `completed`. A23 differs: see item 3. (R)
5. **Note counts are off by one.** The contract carries **14** notes now (13 plus `:108` of 2026-12-25), so 15 after the division's note; `scope.md:9` says 13 and 14. The `:108` note says "drafted ADRs shift by one"; the shift is now two. (R)
6. **FIX.19 and FIX.20 are taken.** The drafts' validator fill used them (`notes.md:296`, `:464`, `:471`, `:477`). They are now the LV-02 real-setup fix and the held-verify fix. The next free number is **FIX.21**. (R)
7. **Kernel version.** `FIX-L10a/109c…:31` gives kernel 0.13.0; it is now **0.13.1** (FIX.20). budget 0.4.1, sdk 0.21.0 and reference-agent 0.12.0 hold. (R)
8. **Four T104h lessons are absent from T105i's draft** (searched; no match in T105i, T105h or T105e). Missing: the AC-power gate with `caffeinate -d -i -s -w <launcher pid>`; the ruled harness fix with its per-path build check; the gated `reread` mode; and the designed real end differing by world (this one bears on T105h's pre-flight too). The shared TMPDIR root holds (T105i `:47`, `:87`, `:221`). (R)
9. **Family wording.** "T103b to T103h and T104 to T104h" leaves out FIX.19, FIX.20 and T104g.1 (`scope.md:3`, `:108`; `notes.md:7`, `:32`, `:134`). (R)
10. **C11's threshold is passed by the comparable paid parts' rates.** T103h measured 3.87 and T104h 4.38. If T105i is re-priced at either, it reads about 1,471 or 1,664, past C11's ~3.3, so T105e's cut stays untaken. (I)

## 1. A1 to A24, journal, spend, ADR, counts
- A1 **holds:** `runChecks`, `legs/lv02-matrix.ts:205` (R)
- A2 **holds:** `released` `:173`; T103b's note on D-T77a-2 (DEFERRALS L391) (R)
- A3 **holds:** `lv02Bound` `:527` calls `boundClaims(claims, LV02_BINDINGS)` at `:528`; `LV02_BINDINGS` is at `:498` (R)
- A4 not used (none needed)
- A5 **holds.** The aim union at `legs/lv02-kill.ts:72` is `mid|b3|b4|appr|held`, and `EngineJob` is at `:93`. A `retry` aim and a variant member are still additive. T105d must not reuse the names `held` (`EngineJob.held` `:129`, aim `"held"`). (R)
- A6 **holds:** `DESIGNED` `legs/evidence.ts:22`, read at `:212` and `:244` (R)
- A7 **holds:** `c02c` (`legs/lv02.ts:80`) is K = 3 with cell CELL-02c; journal LV-02/5 matches (R)
- A8 **moved:** per-job entries are `ENTRY_HOURS`, `legs/lv02-cells.ts:323`, read by `collectLv02` (R)
- A9 **holds:** `lv02Rows` `legs/lv02-rows.ts:21` (via `lv01Rows` with a leg); `predicateCells` `legs/lv02-predicates.ts:612`, `readings` `:641` (R)
- A10 **holds:** `lv02Reports` `legs/lv02-evidence.ts:361`, `lv02Claims` `:585`, and `docs/build/reports/lv02-g0/` (10 reports) (R)
- A11 **holds:** `collectLv02` `legs/lv02-evidence.ts:238` (R)
- A12 **holds:** `lv02-real.test.ts` `COMMAND` `:47`, under `env -i` with `LV02_REAL=1` (R)
- A13 **holds:** `lv02-launch.mjs`; `lv02-job.test.ts` with `lineCheck` `:163`; the key's route is `EngineInput.haiku` `legs/lv02-kill.ts:84` (R)
- A14 **holds, with a caveat:** LV-02's five admissions ended, LV-02/3 held; `lv02-g0/` is committed; D-T103-1 DONE 2026-12-25T21:58:17Z (L627) (R)
- A15 **holds:** `lv02Spend` `legs/lv02.ts:158` (base `:153`): priced records, then the release, else unknown and the job holds. As run, LV-02/3 held on a model error before usage (item 2). (R)
- A16 **moved:** the protocol words are in the landed `108h_T104h…md` § Paid execution `:85–141`, all present (`RERUN-REQUEST` and `HUMAN-H7` included) (R)
- A17 **holds:** `lv05-launch.mjs` (`CASE` `:21`); `lv05-job.test.ts` (`jobsRoot` `:154`, `paidFacts` `:279`, `jobCase` `:540`, `afterGateCase` `:735`, `rereadCase` `:883`, `dryCase` `:973`) (R)
- A18 **holds:** `lv05Rows` `legs/lv05-rows.ts:13`; `LV05_TABLE` `legs/lv05-predicates.ts:430`, `lv05Readings` `:597`, `CREDENTIAL_NOT_RUN` `:133` (R)
- A19 **moved:** `lv05Claims` is at `legs/lv05-predicates.ts:640` (not in evidence.ts). `lv05Reports` is `legs/lv05-evidence.ts:497`, and `lv05ClaimReport` `:709` copies the earlier reports. `lv05-g0/reports` holds 14: LV-01 3, LV-02 5, LV-03 2, LV-05 4. (R)
- A20 **holds:** `collectLv05` `legs/lv05-evidence.ts:236` (R)
- A21 **holds:** `EngineJob.leg` `:146`, `.envelope` (guards only) `:148`, `.reasoning` `:150`, `.sent` `:152`; the child's sent line is at `lv02-engine.child.ts:699` and `:724` (R)
- A22 **differs:** see item 4. A23 **differs:** see item 3. A24: below.

**The journal** (`docs/build/reports/leg-jobs-journal.json`, SHA256 `1b461812…4546`, 34 events, read only). There are 17 admissions, all ended, and no LV-10 admission. (R)

| leg | admissions | ended as |
|---|---|---|
| LV-01 | /1 to /6 | /1 to /3 `held`, then reconciled; /4 to /6 completed |
| LV-03 | /1, /2 | completed |
| LV-02 | /1 to /5 | /3 held (`isHeld` true); /5 is cell CELL-02c; the rest completed |
| LV-05 | /1 to /4 | completed (ended at T104h) |

The drafted form for T105's fixture journal ("…each ended; no LV-10 admission") is right but incomplete. Add LV-01/1 to /3 held then reconciled at zero, and LV-02/3 held with its reservation claimed. Build it on `lv05Journal` with LV-05/1 to /4 completed; the drafted `fixtureAdmission` is at `legs/dry-run.ts:299`. (R)

**The spend** (R).
- GATE-LIVE-0's release is USD 27.00 (`release-g0`), under the cap of USD 162.
- Spent USD 0.3043721: LV-01 0.0444217, LV-03 0.017617, LV-02 0.1240633, LV-05 0.1182701.
- Claimed USD 1.7701609. That is the 16 settled entries' spend plus LV-02/3's held USD 1.50, by `claimOf` (`testkit/src/jobs.ts:225–226`).
- **USD 25.2298391 remains.** After LV-10's 9.90 that is 15.3298391 (I).

**Next free ADR: ADR-453.** (R)

**Counts.** BUILD_INDEX carries no counts (rows 234–252); these are from the run ledgers. Each rate is measured ÷ drafted raw. (R)

| part | measured lines | drafted raw | rate |
|---|---:|---:|---:|
| T103b | 1,105 | 450 | 2.46 |
| T103c | 928 | 405 | 2.29 |
| T103d | 1,176 | 440 | 2.67 |
| T103e | 1,277 | 490 | 2.61 |
| T103f | 1,261 | 485 | 2.60 |
| T103g | 1,422 (1,428 with removed lines) | 400 | 3.56 |
| FIX.19 | 213 added, 14 removed (227; checked by `git diff 46f997f5 194629c8`) | 105 | 2.16 (2.03 on 213) |
| T103h | 1,472 | 380 | 3.87 |
| FIX.20 | 167 | 111 | 1.50 |
| T104 | 1,133 | 480 | 2.36 |
| T104a | 1,424 | 520 | 2.74 |
| T104b | 1,373 | 460 | 2.98 (2.80 as T104g's contract `:19` records) |
| T104c | 625 | 360 | 1.74 |
| T104d | 1,046 | 470 | 2.23 |
| T104e | 1,305 | 510 | 2.56 |
| T104f | 1,326 written (1,372 with the generated file) | 480 | 2.76 |
| T104g | 1,249 | 440 | 2.84 (2.97 per `108h…:24`) |
| T104g.1 | 1,058 | — | against a price of about 435; no raw rate |
| T104h | 1,707 | 390 | 4.38 (1.13 × its insert estimate of 1,509) |

Applied to T105's comparable parts (I):
- T105 at T104's 2.36: about 1,189.
- T105g at T104f's 2.76: about 1,408.
- T105h at T103g's 3.56: about 1,851, past 1,750 (about 1,544 at 2.97).
- T105i at 3.87 or 4.38: about 1,471 or 1,664.

## 2. File:line (`scope.md` § 4's last bullet and § 1)
**Moved** (R):
- `legs/lv01.ts`: `lv01Run` `:336`→`:340`; G0-01t prepend `:349`→`:353`; `lv01Engine` envelope `:436–438`→`:441–443` (`set` `:437`→`:442`); one definition per engine `:435–448`→`:440–453`; `beside` `:446`→`:451`; `lv01Eval` `:459–480`→`:465–486` (checks `:464–480`→`:470–486`); `lv01Input` `:576`→`:582`; `runLv01Job` `:596`→`:602`.
- `legs/lv02.ts`: `lv02Spend` `:153`→`:158`; `runLv02Job` `:237`→`:270`; the aim read `:263`→`:296`.
- `legs/lv02-kill.ts`: `EngineInput.aim` `:70`→`:72`; `EngineJob` `:83`→`:93`.
- `lv02-engine.child.ts`: `:347`→`:404`; `:422`→`:702`; `:441`→`:774` (now `j.envelope ?? LV02_ENVELOPE`, reasoning `:773`).
- `kernel.ts`: `:2604–2605`→`:2625–2626`.

**Hold** (R):
- `legs/lv01.ts`: `Lv01Job` `:66` (`leg` `:72`, `cell` `:74`), `Lv01Deps` `:89`, `envelope` `:117` (still guards only).
- `legs/lv02.ts`: `LEG` `:65`, `Lv02Job.leg` `:71`, `lv02Input` `:83`, the aims' form `:102`.
- `legs/jobs.ts`: `:44–64` (LV-10 30, CELL-10b 3), `:134`, `:157`, `:285–322`, `:323`, `:361–362`.
- `legs/seams.ts`: `:29`, `:62`, `:81`, `:110`, `:120`. `job-support.ts`: `:65`, `:67`, `:299`.
- `legs/cases/case-set.ts:136`; `legs/cases/content/variants.ts:17`; `legs/manifest.ts:133–138`; `legs/lv01-fixture-support.ts:72–76`, `:97–105`; `fixtures/headless-denial.mjs:54–57`, `:59–73`.
- `src/production.ts:9`, `:35–68`, `:64`; `bin/heniochos-cli.mjs:4–7`, `:11`; `src/headless-exit.ts:25`, `:154`; `test/headless-bin.test.ts` exists.
- budget `profiles.ts:18`, `:24–48`, `:32`, `:101`; `renewal.ts:24–26`, `:83–103`.
- budget `guard.ts:534–549`, `:802–804`, `:836–866`, `:870–897`, `:950–978`, `:965–969`, `:1121–1122`, `:1136–1166`, `:1314`.
- sdk `run-budget.ts:65`, `:257–273`; kernel `:1015–1020`, `:1528–1540`, `:2027–2031`, `:2041`; model `client.ts:75`, `:353–354`, `pricing.ts:376–381`.
- sdk `sidecar.ts:87–89`; ADR-225`:32`; testkit `jobs.ts:561–571`; `lv01-rows.ts:38`/`:44`; `lv01-bindings.ts:55`/`:58`; `claim-report.ts:44`, `:277–283`.

budget, model, the other sdk files, egress, src/, jobs/seams/job-support and testkit are all unchanged since base (`git diff` is empty). (R) `egress/src/broker.ts:398–406` holds because the file is unchanged since base; I did not re-read it. (I)

**Readings that no longer hold:** P8's end (item 1). P5 now has an answer on record (item 2).

## 3. T105's contract
There are 14 `> Amended` notes: `:73`, `:75`, `:77`, `:79`, `:81`, `:92`, `:94`, `:96`, `:98`, `:100`, `:102`, `:104`, `:106`, `:108`. The file's SHA256 is `743fbb8c…` (it was `26c425b6…` at base). One note was added since base: **2026-12-25 (`:108`), at FIX.20's insert.** It says a model error before any usage ends the run `failed/budget_unpriced`, that this ticket's pre-checks and FIX rows read both cases, that its ADRs shift by one, and that a verify hold no input answers now ends the run `failed/verification_unavailable` (`verification_held`). (R)

## 4. LEDGER and DEFERRALS
- **Open findings owned by T105** (R):
  - `LEDGER.md:130` (2026-12-24): an in-flight cancel ends `budget_unpriced`. Owner T105, then REC.2. OPEN.
  - `:136` (2026-12-24): a NOTE that a drain does the same. Owner T105, then REC.2. OPEN.
  - `:153` (2026-12-25T23:35:09Z): **FIX.20's diagnosis line.** A model error before usage, 429 and 529 included, ends `budget_unpriced`. Owner T105. OPEN.
  - No open line is owned by a T105 part, LV-10 or GATE-LIVE-0.
- **DEFERRALS** (R):
  - 33 OPEN rows name T105 or LV-10, the same 33 as at base. They are exactly `notes.md` § 9's 29 kind-V rows plus D-T96b-3 (kind H), D-T64-3, D-T65-2 and D-T69-6, still in the form § 9 gives.
  - Since base, only appended notes changed: D-T77a-2 (L391; T103h: "Stays OPEN for T105 and T121"), D-T101e-4/-5/-6 (L621–623) and D-FIX.7-1 (L610), each with T103h or T104h notes. All are still OPEN.
  - D-T10-1, D-T67-3 and D-T96-1 are DONE. The new D-T104-1 is DONE (L632).
  - Six new rows (D-T103c-1, -d-1, -e-1, -e-2, D-T104d-1, D-T104g.1-1) do not name T105, LV-10 or any moved item.
  - No D-T105 id is taken.

## 5. What landed since base, for T105's parts
- **Kernel** (FIX.20, 0.13.1; `kernel.ts:2258–2385`, +24 −3). A held verify with no pending input now ends the run `failed/verification_unavailable` (`verification_held`) in the close's group (ADR-442). (R) What it touches (I):
  - T105d: a CELL-10b kill inside the verify step's test command now ends this way, not by looping to the step budget. That is a second route to `notes.md` § 6's fixture end item 7, and it bears on REQ-KRN-616 live.
  - T105g: two causes now share `verification_unavailable`.
  - T105i: held trials read this end (chain notes `:5468`).
  - P1 and Pc3 are unaffected while `run-budget.ts:257–273` stops a run with the ceiling's own end.
  - The cited kernel lines hold, except `:2604–2605`.
- **budget, model `client.ts`, sdk `run-budget.ts`:** no change, so the P1, P2(c), P3 and P8 code readings and deliverables 4 and 5's code lines hold. (R)
- **`legs/lv01.ts`** (+9 −3). Changes are T103c's `overlay`, T104b's slot passing `{config, deps}` to `Injection.wrap` (`legs/driver.ts:78–81`) and T104e's `Lv01Deps.watch` (`:119`). `envelope` is still guards only, so T105's additive `budget` and `timeouts` members are still needed. (R)
- **The second engine builder.** The child's `boundEngine` (`lv02-engine.child.ts:403–404`) spreads `deps.envelope` whole into `set`. A `budget` member reaching it would replace `cost_usd` there. (I)
- **`legs/lv02.ts` and `legs/lv02-kill.ts`.** T103b added writer steps; `lv02Spend`'s form is unchanged. `lv02Input` still forces LV-02 (`:83–84`).
  - T104c already gave `EngineJob` `leg`, `envelope`, `reasoning` and `sent`.
  - T104c's j4 runs through its own `pausedJob` over `spawnEngine` (`legs/lv05-pause.ts:197–226`), not through `runLv02Job`. That is a landed alternative to C13's leg change for T105d. (R)
- **T103's engine child as T103h left it** (+581 −32, T103b to T104c). It has the modes start, resume, dial, load, writer and ask, and `haiku` (`replay` or `provider`). It still builds files from `CASE_SET` (`:702`) and runs `lv01Eval` (`:847`, `:887`), so P9's reading holds. (R)
- **`job-support.ts` and `legs/jobs.ts`** are unchanged since base. T104h's helpers live in its own job file and launcher (A17). (R)
- **T104h's lessons that bind T105i** (chain notes `:5595–5608`; `T104h.md`):
  - (a) The AC-power gate with `caffeinate -d -i -s -w <launcher pid>` (`:78`, `:106`). **Absent from T105i.**
  - (b) A defect found between paid jobs is fixed only as a ruled harness change, with a per-path build check at the after-gate: `git diff --name-only <j1 base> <last job base> -- packages`, every path under `reference-agent/test/` (`:90–93`; chain notes `:5600`). **Absent.**
  - (c) The shared TMPDIR root `<scratch>/p`, each job's root `<scratch>/p/t104h-paid/<job>`, 71 bytes, no Unix socket (`:19`; `jobsRoot` `:154`). **Holds** (T105i `:47`, `:87`).
  - (d) T104g.1's `REAL_END` belongs to the pre-flight's world (`legs/lv05-pause.ts:329`); the paid `jobWorld` completes (`:98`). This bears on T105h's natural-end runs at pre-flight and on T105i. **Absent.**
  - (e) The gated `reread` mode: `LV05_JOB=reread` under `env -i`, no key, transport refusing (`:96`; `rereadCase` `:883`). **Absent.** (R)
- **One more T103d reading:** a cancel during the verify step's test command did not end the run within the bound (ADR-437 `:22`). This bears on T105a and T105d. (R)

## 6. Names to renumber or rename in `rev-4/`
- **ADRs: add 2 to every drafted number** (453 up to 462, or 464 with both fixes; the lease fix takes 456 and the production fix 459). (R)
  - `T105/scope.md:15,42,43,51,59,112`
  - `T105a/109a…:5,20,24,38,51,106,27,45,71,123`; `T105a/ledger-lines.md:8,14,20,40–44`
  - `T105b/109b…:5,19,26,37,42,62,80,125`; `T105b/ledger-lines.md:8,14,20,40–45`
  - `FIX-L10a/109c…:6,17,26,29,36,39,45,50,71,117`; `FIX-L10a/ledger-lines.md:8,16,22,42–44,54`
  - `T105c/109c…:5,22,27,29,40,58`; `T105c/ledger-lines.md:3,53`
  - `T105d/109d…:5,26,27,50`; `T105d/ledger-lines.md:3`
  - `FIX-L10b/109e…:6,29,36,39,54`; `FIX-L10b/ledger-lines.md:3,14`
  - `T105e/109e…:5,26,29,40,56`; `T105e/ledger-lines.md:3`
  - `T105f/109f…:5,26,30,41,57`; `T105f/ledger-lines.md:3`
  - `T105g/109g…:5,27,38,54`; `T105g/ledger-lines.md:3`
  - `T105h/109h…:5,28,39,49`; `T105h/ledger-lines.md:3`
  - `T105i/109i…:5,30,42,62,148,220`; `T105i/ledger-lines.md:3,50`
  - `notes.md:15–26,32,121,124,127,162,226,296,477`
  - Exception: **ADR-450** at `T105i/109i…:5,42,62` and `notes.md:32,162` means T104h's, so it becomes **ADR-452**, not 452 by the +2 rule.
- **FIX placeholders. The next free number is FIX.21.** (R)
  - `FIX.<N>`: `FIX-L10a/109c…:1,7,15`; `FIX-L10a/ledger-lines.md:1,3,8,11,16,22,28,42–44`; `T105c/109c…:5,19,22–24,27,29,37,40,46,51,54,58,66,106`; `T105c/ledger-lines.md:3,14,50,61`; `T105d/109d…:27`; `T105d/ledger-lines.md:3`; `T105e`, `T105f`, `T105g`, `T105h` `ledger-lines.md:3`; `FIX-L10b/ledger-lines.md:3`; `T105i/109i…:5,21,25,40`; `T105i/ledger-lines.md:3,38`; `notes.md:18,176,329–333,440,490`.
  - `FIX.<M>`: `FIX-L10b/109e…:1,7,15`; `FIX-L10b/ledger-lines.md:1,3,8,14,22,28,42,43`; `T105e/109e…:5,15,21,22,24,26,34,37,40,45,56,64,103,111`; `T105e/ledger-lines.md:3,14,51`; `T105f`, `T105g`, `T105h` `ledger-lines.md:3`; `T105i/109i…:5,21,25,35,40,74,96,119,181,195`; `T105i/ledger-lines.md:3,38,68`; `notes.md:21,179,329–333,443,493`.
  - `FIX-L10a`: `FIX-L10a/ledger-lines.md:1,11`; `notes.md:18,28,32,124,176,222,241,295,296,305,329,333`.
  - `FIX-L10b`: `FIX-L10b/ledger-lines.md:1,3`; `notes.md:21,28,32,127,179,227,230,231,241,242,295,296,308,317,329,332,333`.
- **Row labels 108a to 108h:** not used anywhere in `rev-4/`. Rows 109a to 109i are free; the manifest has `109` then `110`. (R)
- **Other names now held with other content** (R):
  - FIX.19 and FIX.20 (`notes.md:296,464,471,477`).
  - ADR-451 and ADR-452 (item 3); ADR-453 as T105b's (`FIX-L10a/109c…:26`); ADR-451, 452 and 453 in `T105i/ledger-lines.md:50`.
  - "ADR-442 to ADR-450" for T104 to T104h (`notes.md:32`): FIX.20 took 442, and T104 to T104h took 443 to 452.
  - kernel 0.13.0 (`FIX-L10a/109c…:31`).
  - The `<chainTip>` example `t103a` (`notes.md:296,477`) is now `stevenvitali/heniochos-spec1-t104h`.

## 7. Anything else in `scope.md` § 1
- **Base** (§ 1 `:9`): T104h's close is `36ec5488` plus the records-only `9c1ec461` (the tip). LEDGER has `nextTicket` T105 and `chainTip` `stevenvitali/heniochos-spec1-t104h`. (R)
- **D-T105-1's precedent list** (`scope.md:86`): D-T104-1 (DONE at T104h) now has the same form. (R)
- **ADR "builds on" list** (`:51`): could add ADR-441 (LV-02's spend as run), ADR-442 (FIX.20's end), ADR-443 (`lv05Journal`'s form) and ADR-452 (T104h). (I)
- **Spec pin:** `116c9cc4…` holds. (R)
