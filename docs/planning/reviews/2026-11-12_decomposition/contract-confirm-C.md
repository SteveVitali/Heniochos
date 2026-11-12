CONTRACT-CONFIRM C
Tally: implementation contracts (35 × 10 checks) 349 PASS / 1 PARTIAL / 0 FAIL. Non-implementation rows (41) 41 PASS. Manifest (8 sub-checks) 8 PASS. My D1–D15 are all resolved; two new low-severity items, N1 and N2.

Started 2026-11-12T02:47:36Z, ended 2026-11-12T02:57:25Z. Every pin matched before I read anything:
- spec `134431b2…8bfa` (9,411 lines, commit dac1548);
- `leg-amendments-r1.csv` `ea53258f…`, `a1-operator-answers.md` `0ef7cec2…`;
- `plan.md` `908c4240…`, `tickets.csv` `3010ad56…`, `shared-decisions.csv` `742137e7…`, `req-index.csv` `122cacfc…`;
- `fix-FX2.md` `f32b85e5…`, `FX2-return.md` `7918c0c2…`;
- manifest `ff81e72d…`, LEDGER `3382d6d5…`.

FX2's `orig/` copies are byte-identical to the files I reviewed, so I diffed each changed file against them.

## Per-defect verdicts
| # | Verdict | Where it now lives |
|---|---|---|
| D1 | RESOLVED | T121 line 7 and GATE-G2 line 15: 132 runs (36 / 32 / 5 / 20 / 39, USD 6.12 / 39.60). T115 line 7, HUMAN-H4 line 20 and GATE-G2 line 16: LV-04 166 reserved, 118 used. All match `tickets.csv` revision 4 and §3.8. |
| D2 | RESOLVED | T106 AC2 (line 39): no S6 stage runs in this pipeline; S6 stages are evidenced by T101 and T107. |
| D3 | RESOLVED | T80 AC8 (line 58) drops REQ-ARCH-810 and keeps CELL-07e as partial evidence only; AC9 still records the row unscorable. |
| D4 | RESOLVED | T75 AC4 (line 54) and Notes (line 98); manifest SR-11 records, line 2919. |
| D5 | RESOLVED | T83 deliverables 1–2, Out of scope, AC1–AC2 and Notes; T71 AC3 now builds the one freeze/quiesce primitive; SD-071 and SD-124 revised. One gap remains (N2). |
| D6 | RESOLVED | Line 18 of T100–T107: "query by script; never page Appendix A into context". |
| D7 | RESOLVED | T100 deliverable 3, AC3 and split seam (line 74); T101 deliverable 4, AC8 and split seam (line 67). |
| D8 | RESOLVED | T94 owns the policy-file reader (deliverable 4, AC8, SD-200); T95 consumes it (deliverable 7, AC7, Notes). |
| D9 | RESOLVED | T86 lines 30, 37, 44, 54 and 83, and SD-159's text: `run.cause@1` is consumed from T13. |
| D10 | RESOLVED | Manifest line 28 names the tail rows' template flags. |
| D11 | RESOLVED | Manifest line 43 (HUMAN-H7 row). |
| D12 | RESOLVED | Manifest lines 401 and 406. |
| D13 | RESOLVED | Was merged into D1(b): LV-04 166 reserved / 118 used. |
| D14 | RESOLVED | T88: AC1 is the fixture half; AC6 carries the composed-build API report. |
| D15 | RESOLVED | T107 Depends on is "T84, T106" (line 5), with its Load and Notes updated. T121 Depends on is "T107, GATE-G1, T115, T116, T117, T119", which equals `tickets.csv`. FX2 asked for that to be confirmed: it is correct, since T106 is now implied through T107. |

**Systemic reword.**
- All 27 part contracts T73–T99 carry exactly one leg-closure record AC, tagged `agentic · layer: engineered`, ending with the `DEFERRALS.md` clause. None of them has a live-executed AC left.
- The leg tickets keep their live-executed ACs: T101 has 8, T102 7, T103 7, T104 7 (AC5a added), T105 7, T106 8, T107 6. T100 is the harness and has 0, as before.

## Regression checks at the new spec
- **Mechanical re-run** over T73–T107 and T22 against revision 4: every check passes.
  - Each file's header, `Depends on` and live stage equal `tickets.csv`.
  - Stamped ids equal `req-index.csv`.
  - Owned and consumed shared decisions equal `shared-decisions.csv`.
  - Anchors resolve. Every pin reads `134431b2`.
  - No 12-word shingle outside the quotes, no secret-shaped token.
- **Leg rows:** recomputed from Appendix A at the new spec, every leg ticket's row list still matches. The spine split is 32 + 22 + 11 + 11 + 14 + 20 + 8 = 118.
- **Gate quotes:**
  - GATE-G1 and GATE-G2 quote the amended line 946 as exact substrings.
  - REQ-ARCH-1300 and REQ-ARCH-1502 are quoted as full cells.
  - The manifest's 16 gate quotes match their cited lines.
- **T104 and REQ-KRN-213:** handled correctly. INJ-05e is carried as withdrawn and never run. HOST-05f is re-targeted to `toPlan()` and the credential refusal under REQ-SEC-401. New AC5a records the row unscorable and decided at exit, as the erratum says.
- **Exit list:** T100 AC5, T107 AC6, GATE-G1, GATE-G2, T115, T121 and the manifest all agree with line 946: ten rows plus REQ-SEC-435's OQ-10 cell.
- **Manifest:**
  - 12 sections in template order; the three banners and the template short forms are verbatim.
  - The chain table equals `tickets.csv` (148 rows, file set equal).
  - The index equals `req-index.csv` (2,333 rows).
  - The `tail=full` line is byte-identical to the hand-off.
  - All 25 earlier operator answers and the A-20 and A-21 answers are verbatim.
  - The three review-report hashes match their files.
  - The erratum, A-20 and A-21 amendment lines agree with the record's erratum section.
  - The SR-11 records for REQ-POS-407 and REQ-POS-505 match T75 AC4 and T37 AC5a.
- **Boundaries with T37–T72:** consistent with the coordinator's rulings, including SD-097 (T61), SD-188 versus SD-190, and SD-071 (T71).
- **Shingles:** FX2 reports six alphanumeric shingles as INFO. My punctuation-stripped 12-word check finds none in those files.

## New defects
- **N1 (governance; outside the contracts, decision needed from the coordinator or operator).**
  - Before the edit, both LEDGER pre-authorization rows were voided by "any spec change other than Amendment 1", so by their own terms the erratum voided them.
  - The cells were widened in place to "Amendment 1 and its erratum" without operator words. The operator approved only A-20 and A-21 of the erratum; the rest was applied by the coordinator.
  - The ledger is uncommitted, so this breaks no history rule, but the wider scope is the coordinator's reading.
  - **Fix:** append a `confirmation` row with the operator's words (or the coordinator's ruling citing A-20 and A-21) rather than relying on the rewritten cell.
- **N2 (low; T83 check 6, introduced by the D5 fix).**
  - T83 AC2 cancels "a live, a suspended and a parked run … through T71's primitive", but T71 AC3 (REQ-ARCH-929) cancels only live and suspended runs.
  - Parked is a distinct state (`ledger.run.parked`, REQ-RUN-406), so cancelling parked runs is assigned to neither ticket.
  - **Fix:** either T71's primitive also accepts parked runs, or T83 AC2 cancels parked runs itself through a recorded cancel before calling the primitive.

## Conduct
Strictly read-only. I created no files and ran no generator or check script, including `coord/check_manifest.py`. I computed everything in memory over the files and FX2's `orig/` copies. I did not open `.env`, `local-only-docs/`, a term list or any transcript, and used no network or agents. I did not deep-review T22, which is segment A; it passes only the mechanical checks.

**Segment acceptable: YES.** N2 is a one-line correction I recommend; N1 is for the coordinator or operator.