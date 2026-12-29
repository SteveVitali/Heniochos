DRAFT-READY T105-split

All 24 files are under `<repository>/docs/planning/work/BUILD/inserts/T105-split/draft-1/` (SHA256):
- `notes.md` 17b5c386471fc45aa6d96809817b534cd258b3249bd0fc759d3877970d966af7 · `T105/scope.md` aa7a0e16e5f86cae933cde87b592d2d834be3d6161f3db4dec1f2fb6327a90dc
- `T105a/109a_T105a__cancels-and-effects.md` 59ee152aa54d3d265e376309f4b346fd42d993b97af7d5464538d48cfa19b47c · `T105a/ledger-lines.md` 6daaa19b30b428b574f2328aa6ab8548d7d58a1168402625f4be65131e1c7fac
- `T105b/109b_T105b__guard-job.md` 4bc7f2463e8c35f98aeeede9242cfbab2affa823e040c8b8e4163a5be0f3758d · `T105b/ledger-lines.md` 56812c5ccd7a1f71487380bfe77b0df62bf7420981effe9dae1a5293c9471fcf
- `FIX-L10a/109c_FIX-L10a__lease-ceiling-exit.md` b0e274c9339427e00e089b7a9c38e662a1c08b68ed0ecc75b0f33ac9b53eac7b · `FIX-L10a/ledger-lines.md` b695387159afaa85b0818381a9428af57c4e71c472b0a94e73d68050ac18ffcc
- `T105c/109c_T105c__cost-and-token-riders.md` e6791aaf753f0341f86e49674bc06570160a66092b7ef3ad1f31d85a8bac6072 · `T105c/ledger-lines.md` 66eb5236a8e0a02beda325c18baf0ce2266b72dbde50b1300587869cdf7bad1d
- `T105d/109d_T105d__cell-10b-restart.md` 8f918d7af05a71f2688b3937fb6dd3a5f9d4a56b22f09f71515a34f3370f5b7e · `T105d/ledger-lines.md` af5ae59e553dce5a9fd9b892b6298fcb7a44b1fc4f818ca43d0fb1b2ff962b58
- `FIX-L10b/109e_FIX-L10b__production-run-controls.md` 1bee7c8a739da3cda651cb85ec13428f7e9e4eaaf23ed3c80673dc90bcb6baaa · `FIX-L10b/ledger-lines.md` 555e574224698f78142af495ec477bbff2b80727201a60ceffc7ac0793d45fdc
- `T105e/109e_T105e__packed-bin-and-inj-10i.md` cfd92dc40beda244254a3f22f95fb437f364202938179653d77dd5c4783abc93 · `T105e/ledger-lines.md` 150351ea61a819de08176bb8a1e5d6ca85c6b33c2d58f39d36fb6a8a04ea5a95
- `T105f/109f_T105f__host-cells-seeds-and-records.md` 632f0da5ad6f70c4f61128df613a96cd16b2eb86be7e4dcdd0040fdc204d2de3 · `T105f/ledger-lines.md` 16b20277b0d48bb2324218b61e3919fc030760be668bbad90be5616b2cbb8a72
- `T105g/109g_T105g__rows-and-predicates.md` 7cd21f4cab9d78662c9dcbe5fe8aa0a338cb70df070b83c32fe9aadf1618aa12 · `T105g/ledger-lines.md` be0f43572684d28de9df9b5d6ae198da69954a684b3ba3146d56fd1f57e9cbfd
- `T105h/109h_T105h__evidence-and-pre-flight.md` a1312fe1cf7012ac798e87587198858a0d9e2b83b2cd19e2cceb8c9643abaa95 · `T105h/ledger-lines.md` 242341427ea7f7ead35ff3fa2bbd10dbb39168dd8da67b5efe23b696ae5b2a17
- `T105i/109i_T105i__g0-paid-runs.md` 19af1c60c055d42f6a7551549ab53b2fbccaef14160e3a268a29b9b6556e8e37 · `T105i/ledger-lines.md` 545cacfbfb02f565ff2307801de1dd04c344b7c81e2ee1154083805210de44e6

**Per part.** Size at 3.4 → checkpoint stop / named cut. Every check is held by its case and mutant.
- **T105 (109):** pre-checks P1–P10 (P1 and P2 return at the checkpoint); seven jobs, 33 runs, USD 9.90; per-job envelopes through an additive `Lv01Deps.envelope.budget`/`timeouts`; the four ceilings at fixture; `lv10Spend` (Q6). 6 ACs, 6 checks. No real case. 1,564 → stop past 1,200 / cut: the spend reading to T105a. ADR-451.
- **T105a:** mid-stream cancel (its own wrapper, after the first streamed event), mid-tool cancel, INJ-10p, -10o, -10q, reservation conservation. 7 ACs, 6 checks. 1,462 → 900 / cut: INJ-10q to T105c.
- **T105b:** guard job (five runs: malformed, invalid arguments, INJ-10k ×2, no progress), INJ-10l, -10n, -10m. 6 ACs, 5 checks. 1,394 → 950 / cut: INJ-10m to T105c.
- **FIX-L10a (109c, contingent):** a call the broker refuses for an unsized lease ends `budget_exhausted{dim}`; INJ-10w's 403s still reach the run. Forced matrix. 510 → 350, no cut.
- **T105c:** INJ-10d, -10j, -10w, the warning (REQ-KRN-134, -511), both Q1 branches. Branch (A)'s D-T105c-1 text is in its ledger lines § 6. 1,394 → 1,050 / cut: INJ-10d to T105f.
- **T105d:** CELL-10b in the engine child (an additive `retry` aim, a variant member, `runLv02Job` with leg and cell). 1,190 → 800, no cut.
- **FIX-L10b (109e, contingent):** `runs.reasoning`, the body bound, the header comment (ruled), plus `runs.prices` and `runs.envelope` (proposed). Forced matrix. 442 (646 with the proposed members), no cut.
- **T105e:** packed `bin` signals, INJ-10i with its resumes, `exitCodeOf`, the cancel job's form. **Has gated real cases, so a forced matrix.** 1,496 → 1,000 / cut: the resume cases to T105i.
- **T105f:** HOST-10h, -10r, -10v; three admission seeds; INJ-10e at fixture; 5 seam-finding and 2 GATE-LIVE-1 records; `collectLv10`. 1,462 → 850 / cut: INJ-10e's fixture to T105h.
- **T105g:** 59 rows (14 spine), the predicate table, the four LV-01 bindings. 1,700 → 800 / cut: the general-pass entries to T105h.
- **T105h:** reports, claims, AC8 in memory, AC9, the real pre-flight `LV10_REAL=1`. Forced matrix. 1,768 → 1,100 / cut: the pre-flight to T105i, taken at its insert if T105's rate is past about 2.9.
- **T105i:** T104h's protocol with seven jobs (`c10b` sixth, `cancel` last), INJ-10e's two calls inside the `token` job's lift, `PAID-JOB-1`…`-7`, `AFTER-GO`. Forced matrix. 1,292, checkpoint `PAID-READY`, never cut.

**Assumptions from the T103 and T104 parts:** 24 (A1–A24 in notes § 4).

**Appendix A:** 61 LV-10 lines (59 at G0 and 2 GATE-LIVE-1-only); the 14 spine rows match `x4_spine`. There are 7 disagreements of reading, none of membership. The main one: **7 rows are held by the seam rule, not 3**, because `claim-report.ts:277–283` holds REQ-KRN-104, -120, REQ-POS-201 and -302 (INJ-10g only) besides KRN-117, OBS-308 and OBS-314. The others: REQ-POS-102; REQ-POS-401 under SR-11; REQ-POS-702 belongs to the guard job, not the wall-clock job; the HOST-served COMPOSED rows; REQ-KRN-616's designed fixture reading.

**Refusal codes:** no new code. Every refusal reuses a registered code. The one operator point is Q1. My evidence for (B): under (A), REQ-POS-200, -700, KRN-129's binding and REQ-SCOPE-311 (spine) hold, which leaves at most 11 of 14 spine rows; (B) gives 12.

**Points for the coordinator:**
- **C3, a proposed scope move:** add `runs.prices` and `runs.envelope` to FIX-L10b (+60 raw). As landed, a `bin` run has no price table, so it ends `failed/budget_unpriced` at its first completed call. It also runs under `default@1`'s USD 200, not the USD 0.30 envelope AC1 requires. Fallback if not ruled in: no paid `bin` run, the three controls in process through T100's A5 seam, D-T96b-3 stays OPEN.
- **C4:** the cancel job needs six runs for K = 5. Drafted: three `bin` runs (SIGINT, `--wait-ms`, closed pipe) and two in-process (mid-stream, mid-tool with INJ-10p); SIGTERM runs only in T105e's gated cases and T105h's pre-flight.
- **C15:** the production run places runs on its own (real) sandbox, so T105e runs a forced matrix. The alternative is moving its `bin` cases into T105h's pre-flight.
- **C6:** REQ-POS-401's reading is to be ruled at T105g's insert.
- **C11:** taking all four of T105e's, T105f's, T105g's and T105h's cuts leaves no placement under about 1,750. Please rule before the fourth.

**Validator:** tree mode on a fresh archive copy, both fixes placed. Exit 0, 0 violations, 148 warnings: the 147 accepted lines plus the expected `ledger` nextTicket line, and no `reqindex` line from these parts. The copy and the scratch directory are deleted.

**PHASE LOG bytes (filled):** divided 1,042 · T105a 1,295 · T105b 1,302 · FIX-L10a 1,196 · T105c 1,265 · T105d 1,232 · FIX-L10b 1,120 · T105e 1,382 · T105f 1,278 · T105g 1,242 · T105h 1,238 · T105i 1,389. T105e's figure was re-measured after a wording edit made after the validator run (it read 1,374 then).

harness: claude-code/claude-opus-5-5/xhigh
