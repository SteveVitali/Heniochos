REVISION-READY T101-split
rev-3 adds a sixth part, T101f (row 105f, between T101d and T101e). The paid-runs part T101e therefore moves to ADR-415, and T101f takes ADR-414. Every part now prices under about 1,750 at ×3.4, and the validator is clean.

**Files** in `docs/planning/work/BUILD/inserts/T101-split/rev-3/` (SHA256):
- `notes.md` 78c7f533…; `T101/scope.md` 669ec420…
- T101a: contract 05ee15f4…, ledger-lines 90dcd0e7…
- T101b: contract c6a75edf…, ledger-lines 5922583a…
- T101c: contract 6a48a87f…, ledger-lines a8961852…
- T101d: contract c371865f…, ledger-lines e5ecb83a…
- T101f (new): `105f_T101f__row-predicates.md` 865a6ec7…, ledger-lines 800991d8…
- T101e: contract 9f497e9a…, ledger-lines cdf25dc4…

**Point 1, the merges:** B 36 with A 54 (the § 2 INJ-01n row), B 37 with A 55 (§ 8 item 2), B 41 with A 56 (P5). Each merged text carries both reviews' wording.

**Cross-part findings:**
- **Applied:** HOST-01t's fixture clock (T101c); `nextTicket` from-value T102 (T101b–T101d ledger lines); X3 (T101e: `perJobCells` after STOP-PAID's restore, one leg report per job); X4 (T101e AC5); X5 (the header-principal assertion built once in T101).
- **Already carried by replacements:** X1, X2, HOST-01j's no-provider transport, the no-route/no-key after-gate.

**Ruling 2, by point:**
- **2:** INJ-01n was already in T101a; § 8 item 2 is withdrawn.
- **3, P1–P5:**
  - P1: the job's process is T101e's.
  - P2: REQ-ARCH-910's reading moves to T101f, and the row reads not-run at G0.
  - P3 and P4: all snapshot fields and citations are in T101c's new deliverable 0. HOST-01i's fourth attempt: the only runtime caller of `checkNeeds` (`run-model.ts:141`) refuses nothing, so review B's reading stands. T101e opens a kind-D row for REQ-KRN-328 (REC.2).
  - P5: D-T101-1 carries the T121 trace.
- **3, P6–P10:**
  - P6: § 8 as review B reads it.
  - P7: `docs/build/reports/leg-jobs-journal.json` is named in ADR-415; the dry admissions stay off it.
  - P8: the launcher `test/lv01-launch.mjs` is in T101e, with a case and a mutant.
  - P9: the real case is T101e's pre-flight, gated, K = 1.
  - P10: ADR-410 records the reading.
- **4:** T101c cites the six retrievals by hash, including `fetched-at.txt` a165d6ff….
- **5:** T101f holds the per-row predicate table. T101b lists a row with no condition, seed or binding on no cell; only T101f's table can list it.
- **6:** T101's cut is taken and `haiku.ts` moves to T101c; the bindings move to T101d; REQ-ARCH-910's reading moves from T101c to T101f.
- **7:** ADRs in chain order (T101f ADR-414, T101e ADR-415); "six inserts" throughout; GATE-G1's and T121's notes are extended.

**Spine rows (32):** 5 by condition, 1 by binding (REQ-KRN-129), and 25 by table entries drawn from 17 OPEN kind-V rows' how-to-verify text. **1 reads `not-run`** at G0: REQ-ARCH-910.

**Non-spine rows (188):**
- 40 have their own condition, seed or binding.
- 27 share a spine predicate; they go in T101f.
- 121 read `not-run` at G0 and go to T121. Building their predicates is ≈520 raw (≈1,768 at ×3.4): one more part, just over budget.

**Re-priced** (raw → ×3.4 / ×2.9; stop past; named cut):
- T101: 450 → 1,530 / 1,305; stop 1,000; cut: the malformed call to T101a
- T101a: 470 → 1,598 / 1,363; stop 900; cut: INJ-01r to T101f
- T101b: 450 → 1,530 / 1,305; stop 1,000; cut: `lv01Claims` to T101f
- T101c: 495 → 1,683 / 1,436; stop 1,000; cut: HOST-01t to T101f
- T101d: 505 → 1,717 / 1,465; stop 950; cut: HOST-01v to a later insert
- T101f: 438 → 1,489 / 1,270; stop 900; cut: the REQ-ARCH-910 reading. It has room for one earlier cut, never two.
- T101e: 315 → 1,071 / 914; stop 1,300 at PAID-READY; cut: the after-gate report writing

**Validator:** exit 0, no violations. 147 warnings: the 146 accepted plus the expected `nextTicket` 'T101e' line. Placing 105f before 105e drew no warning. The copy and scratch were removed, checked with `test ! -e`.

**PHASE LOG bytes** (filled): a 1,311 (1,335); b 1,269 (1,293); c 1,365 (1,389); d 1,383 (1,407); f 1,288 (1,312); e 1,573 (1,597).

**Not carried, or carried only as a reading:**
- P9's run "at T101's development" falls away, because point 6 moved the case's code to T101e.
- REQ-PLAT-300 and -323: if the reference engine's start records no deployment profile (D-T85-1), each reads not-run; T101f's worker checks this at its base.
- The non-spine predicates go to T121 unless you rule a further insert.

harness: claude-code/claude-opus-5-5/xhigh