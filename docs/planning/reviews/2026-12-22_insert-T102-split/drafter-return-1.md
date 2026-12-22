DRAFT-READY T102-split

Base: 0f759f25. The START hash and all five work-file hashes matched. Files are in `<repository>/docs/planning/work/BUILD/inserts/T102-split/draft-1/` (SHA256 prefixes):
- notes 845f36c0; T102/scope.md cacb9d34
- FIX.16: contract 7250ebd5, lines f6b884f5
- T102a: b831ca86 / aab603b4. T102b: b98148a5 / 54f521f9. T102c: 5bfc0d94 / fd24acd9. T102d: 2d13a456 / ac938c16
- T102e: 3662357f / 1f99338d. T102f: 7e07d40e / f078c123. T102g: a53da0f0 / a93d570c

Each part: deliverables, the rows it serves (raw, ×3.4 / ×2.9), checkpoint and named cut.
- **FIX.16 (105g):** `subjectInputs` keeps the case's files and adds only host `local` entries that the configured operator include covers. A path collision is refused. Placements still admit by the run's record. AC1–5. 80 raw, 272 / 232. Stop past 200; cut: its own unattended-floor case. It stamps REQ-SEC-518 as a part.
- **T102 (106):** four hooks (Q6's three plus P1), the two jobs at K = 1 and K = 4, `lv03Input`, the attended request with no channel, the seeded `.npmrc`, the probe world, and a backend stating a broker hop. AC1–6. 335 raw, 1,139 / 972. Stop past 650; cut: the second listener and the probe key, to T102a.
- **T102a:** S1's five with ADR-258's loop, protected-path writes, §3.4.1's leg-owned cell, REQ-SEC-438's reads, the further clauses, and the placement table. 375 raw, 1,275 / 1,088. Stop past 700; cut: REQ-SEC-438's reads, to T102b.
- **T102b:** three pre-checks first (INJ-03c's five decisions, the request outside the sandbox, the repository layer); then INJ-03b, -03c, -03f with REQ-SEC-112, -03g on job 1, -03h, and REQ-SEC-238's cell. 310 raw, 1,054 / 899. Stop past 600; cut: the REQ-SEC-238 cell, to T102f.
- **T102c:** model-free cells at N ≥ 5, start-up at N = 20 against S1's reference, NFT-5's line, S6 on LV-03 (flips D-T46-8), and the measured first-connect rate. 375 raw, 1,275 / 1,088. Stop past 750; cut: S6, to T102f.
- **T102d:** a pre-check on HOST-03e's public path; HOST-03a, -03d, -03e, -03i per job; the HOST rows' steps. 440 raw, 1,496 / 1,276, over budget. Stop past 900; ruling 1's cut moves REQ-SEC-216's two later codes to T102e.
- **T102e:** the 43 rows, derived rather than copied, and predicates over the 15 kind-V rows. A clause the G0 runs don't elicit reads `not-run`; a HOST branch never passes a composed row alone. 375 raw, 1,275 / 1,088. Stop past 700; cut: seven HOST rows' entries, to T102f.
- **T102f:** leg reports, claims regenerated into `lv03-g0/`, AC9, and the in-memory complete fixture case. 285 raw, 969 / 827. Stop past 550.
- **T102g:** helpers moved, launcher, job file, real pre-flight, AC8's committed report, dry admissions over a scratch copy of the journal, the two paid jobs with `PAID-JOB-1` and `PAID-GO-2`, and the after-gate case. Its § Paid execution carries T101e's protocol unchanged. 420 raw, 1,428 / 1,218. Checkpoint at `PAID-READY`, stop past 1,200; cut: the pre-flight file, to T102f.
- Total: 2,995 raw, 10,183 / 8,686.
- **Checks:** every check in point 4 has a case and a mutant in each part's Notes table.
- **Real-backend cases:** T102c and T102d, each gated; the T102g pre-flight; the paid jobs.

Appendix A disagreements (notes § 5):
- REQ-ARCH-1203 is G1 on LV-12 only, so it is outside the 43.
- REQ-SEC-112 and REQ-SEC-607 are observed but hooked to LV-04 at G1, so not claimed at G0.
- REQ-KRN-126, -208 and -604 are composed rows served by a HOST branch at G0.
- The contract's spec pin is stale; deliverable 2's "in the catalogue" doesn't hold for §3.4.1's probe.

Refusals reuse registered codes only. No operator point.

Points for you:
- **P1:** a fourth hook, `Lv01Deps.operator`. Without it the include never reaches `lv01Engine` (`lv01.ts:413`).
- **P2:** take T102g's cut early. T101e measured about 5× its raw.
- **P3:** which loopback guard the probe-world matrix cases use.
- **P4:** T101e's promised notes on T102–T107, GATE-G1 and T121 are missing.
- **P5:** after the division's note, T102 carries 14 notes, not 13.
- **P7:** REQ-SEC-438 (a spine row) may read `not-run`.
- **P10:** the 2026-11-25 loopback-denial finding goes to T102c.
- **P11:** nothing in `jobs.ts` enforces LV-03's 5-run line.
- **P12:** T101's committed lines filled the review-directory name with a full stamp and say "2 rounds rounds".
- **P13:** T102f can absorb only two of the four cuts aimed at it.
- **P19:** about 60 raw added beyond ruling 1's table for clauses its table didn't cover.

Validator, run once over an archive copy: no violations, 148 warnings. 146 are accepted; the other two are the expected `ledger` nextTicket line and FIX.16's reqindex line. PHASE LOG lines in bytes (placeholders / filled): FIX.16 1,445/1,468; T102a 1,236/1,259; T102b 1,282/1,305; T102c 1,275/1,298; T102d 1,359/1,382; T102e 1,213/1,236; T102f 1,244/1,267; T102g 1,486/1,509; the division line 835. The scratch directory was removed (`test ! -e` passed).

harness: claude-code/claude-opus-5-5/xhigh
