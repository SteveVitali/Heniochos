DRAFT-READY T101-split
Drafted read-only at aecbf544. Files under `docs/planning/work/BUILD/inserts/T101-split/draft-1/`, SHA256:
- `notes.md` c1167f02…; `T101/scope.md` 44bee7d5…
- T101a: `105a_T101a__in-run-conditions.md` ee73a92f…, `ledger-lines.md` 873bfbff…
- T101b: `105b_T101b__checks-and-evidence.md` 0539dc64…, `ledger-lines.md` 0922c942…
- T101c: `105c_T101c__per-job-host-cells.md` 79bf78e6…, `ledger-lines.md` 6c97e8b7…
- T101d: `105d_T101d__post-run-host-cells.md` 6d0b2aac…, `ledger-lines.md` cec317de…
- T101e: `105e_T101e__g0-paid-runs.md` 673c4788…, `ledger-lines.md` fcdcb104…

**Per part** (raw → ×3.4 / ×2.9; checkpoint stop; named cut). No part stamps a REQ id. Each part's checks are held by a named case and mutant (in each contract's checks table):
- **T101 (105), drafted with P1 applied:** price table, capability snapshot, tariff; run path via `createReferenceEngine` and the leg's `run`; three jobs paced one step per replicate; G0-01t and the malformed call; AC9 for its scope; one named real case (P9). 515 → 1,751 / 1,494, right at the budget; stop past 1,100; cut: the real case to T101e.
- **T101a (105a):** INJ-01k, -01l, -01m, -01o, -01r; their placement; G0 scope records for INJ-01a/d/e/f/g/n/u. 420 → 1,428 / 1,218; stop past 900; cut: INJ-01r.
- **T101b (105b):** HOST-01b after every run with FIX.4's checks; per job the checker, 4-pass byte scan, client-path scan, census and broker destinations; the 7 bindings; the row-list generator (220 rows, 32 spine); evidence and claims. 470 → 1,598 / 1,363; stop past 1,000; cut: the bindings.
- **T101c (105c):** HOST-01h, -01i, -01j, -01t, plus REQ-ARCH-910's reading (P2). 415 → 1,411 / 1,204; stop past 850; cut: the REQ-ARCH-910 reading.
- **T101d (105d):** HOST-01c, -01p, -01q, -01s, -01v over the gate stores. 395 → 1,343 / 1,146; stop past 850; cut: HOST-01v.
- **T101e (105e):** the job's process (P1), AC9's complete report, then the 3 paid jobs under PAID EXECUTION carried whole, so its START can carry PAID-READY/PAID-GO/RERUN-REQUEST/HUMAN-H7 T101e unchanged. 185 → 629 / 537; checkpoint PAID-READY, stop past 900; cut: the after-gate report writing.
- **Real backend:** only T101's named real case (P9) and T101e's paid jobs.

**Price table:** in `reference-agent/test/legs/haiku.ts`, with both tiers. The tariff's input rate is the 5-minute cache write, so the worst case is USD 0.625 / 2.50 per MTok. No package move.

**`bin` path (notes § 7):**
- noted: REQ-DX-317, -318, -315, -301, -311, PLAT-300;
- held: REQ-ARCH-910's cold-start clause.

**Appendix A:** the 220 rows match exactly; 8 disagreements are listed in notes § 8. No new code; registered codes only; no operator point needed.

**Points for you:**
- **P1 (move):** the job command goes to T101e. As ruled, T101 prices ≈2,227 at ×3.4.
- **P2:** REQ-ARCH-910's per-job reading placed in T101c; its cold-start clause is your ruling.
- **P3:** `PriceRecord.source` has no line field, so line numbers go in comments and the ADR.
- **P4:** the snapshot's `tools.supported`, `reasoning.modes` and `reasoning.continuity` can't be `unknown`. HOST-01i's fourth attempt needs a capability marked `false`. Please name the overview lines, or a `declared` source.
- **P5:** the G1-only conditions go to T121.
- **P6:** the readings for the claim input (notes § 8).
- **P7:** one round-wide job journal. A per-leg journal would mis-check the cap and the gate share.
- **P8:** `--env-file` leaves every `.env` name in vitest's main process.
- **P9:** the real case under rule 5.
- **P10:** where each in-run condition runs (case and replicate).
- **Also:** `runLegJob` makes one step per replicate, so a one-step job is excluded. INJ-01n doesn't run at G0, so REQ-KRN-613 needs its own G0 cell.

**Validator:** exit 0, no violations. 147 warnings: the 146 accepted plus the expected nextTicket ('T101e' not lowest) warning. Copy and scratch deleted, checked with `test ! -e`.

**PHASE LOG lines, bytes (filled):** a 1,289 (1,313); b 1,367 (1,391); c 1,339 (1,363); d 1,354 (1,378); e 1,460 (1,484).

harness: claude-code/claude-opus-5-5/xhigh