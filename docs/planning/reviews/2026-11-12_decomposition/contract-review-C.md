CONTRACT-REVIEW C
Tally: implementation contracts (35 × 10 checks = 350 cells): 331 PASS / 18 PARTIAL / 1 FAIL. Non-implementation rows (41): 37 PASS / 4 PARTIAL / 0 FAIL. Manifest (8 sub-checks): 5 PASS / 3 PARTIAL / 0 FAIL.

Binding prompt verified at SHA256 8fcbb997…a381. Spec verified at 0ed63488…cc98. Started 2026-11-12T00:54:24Z, ended 2026-11-12T01:17:51Z.

## Table (checks 1 to 10: header, REQ, fidelity, layers/legs, cite, shared decisions, out of scope, executability, size, invariants)

| Contract | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| T73, T74, T76, T78, T79, T81, T82, T84, T85, T87, T89, T90, T91, T92, T93, T96, T97, T98, T99 | P | P | P | P | P | P | P | P | P | P |
| T75 | P | P | **PARTIAL** (D4) | P | P | P | P | P | P | P |
| T77 | P | P | P | P | P | P | P | P | **PARTIAL** (1,240 lines; named split) | P |
| T80 | P | P | P | **PARTIAL** (D3) | P | P | P | P | P | P |
| T83 | P | P | P | P | P | **PARTIAL** (D5) | P | P | P | P |
| T86 | P | P | P | P | P | **PARTIAL** (D9) | P | P | P | P |
| T88 | P | P | P | P | P | P | P | **PARTIAL** (D14) | P | P |
| T94, T95 | P | P | P | P | P | **PARTIAL** (D8) | P | P | P | P |
| T100 | P | P | P | P | P | P | P | **PARTIAL** (D6) | **PARTIAL** (D7) | P |
| T101 | P | P | P | P | P | P | P | **PARTIAL** (D6) | **PARTIAL** (D7) | P |
| T102, T103, T104, T105 | P | P | P | P | P | P | P | **PARTIAL** (D6) | P | P |
| T106 | P | P | **FAIL** (D2) | P | P | P | P | **PARTIAL** (D2, D6) | P | P |
| T107 | P | P | P | P | P | P | P | **PARTIAL** (D6, D15) | P | P |

| Non-implementation rows | Result |
|---|---|
| HUMAN-H1–H3, H5–H16 (15) | PASS |
| HUMAN-H4 | **PARTIAL** (D1) |
| GATE-G1 | PASS (all quotes byte-equal; 118 supported) |
| GATE-G2 | **PARTIAL** (D1, repeats the 144 figure) |
| Skeletons T108–T114, T116–T120 (12) | PASS |
| Skeletons T115, T121 | **PARTIAL** (D1) |
| Tail: CAP.1–3, GATE-ACCEPT, REC.1–3, DOC.1–2 | PASS |

| Manifest sub-check | Result |
|---|---|
| Sections and order vs `templates/MANIFEST.md` | PASS |
| Chain table vs `tickets.csv` | PASS |
| Index vs `req-index.csv` | PASS |
| Gate quotes vs amended spec, byte for byte | PASS |
| Decomposition decisions vs `a1-operator-answers.md` | PASS |
| Operating rules vs hand-off §4/§7 and DECISIONS | **PARTIAL** (D12) |
| `## How to build` | **PARTIAL** (D10) |
| `## Human prerequisites` | **PARTIAL** (D11) |

## Defects

**Required fixes (D1–D5)**

1. **The GATE-LIVE-1 run count is double-counted.** Affected: `129_T121` Live stage, `120_HUMAN-H4` checklist line 2 and `130_GATE-G2` line 15, all copied from `tickets.csv`.
   - "G1 halves 144 runs (LV-02 38, LV-10 45; USD 6.68 / 43.20)" counts all 9 runs of CELL-02c and of CELL-10b.
   - That includes their 3 GATE-LIVE-0 runs each, which spec §3.8 line 1010 puts in the 90-run share. The six runs that X4r1's added-cell line also lists for GATE-LIVE-0 stay in the reservation, released only by the operator.
   - It also includes the cells' one re-run each, although T121 itself says there is no re-run at GATE-LIVE-1.
   - The correct figure is **132 runs**: LV-01 36, LV-02 32, LV-03 5, LV-05 20, LV-10 39, about USD 6.12 / 39.60.
   - **(b)** T115, H4 and GATE-G2 give "LV-04 160 run-equivalents reserved". `leg-amendments-r1.csv` line 123 gives 166 reserved (160 + CELL-04b and CELL-04e), 118 used.
   - **Fix:** correct the plan row, then T121, T115, HUMAN-H4 and GATE-G2.
2. **T106 AC2 adds a live stage to a model-free leg.** "each kit's S6 stage where it has one" is not in CI-11a (`leg-corrections.csv` line 30). S6 is itself a live leg (REQ-KRN-221; for example the `evals` S6 is bound to LV-01, which is paid). LV-11 makes 0 model calls and T106 is `offline-only`. **Fix:** delete the clause, or say that S6 stages are evidenced by their own legs (T101, T107).
3. **T80 AC8 claims a row the spec keeps unscorable.** AC8 lists "REQ-ARCH-810 (CELL-07e)" as a leg closure. §3.4.2 line 946 keeps REQ-ARCH-810 unscorable on its leg, never passed, decided at exit, and the ticket's own AC9 says so. **Fix:** remove it from AC8 and record CELL-07e as partial evidence only.
4. **T75 is missing an SR-11 record.** REQ-POS-407 (tier C0 · 1, no later slice) says "Provider-native compaction is a selectable strategy". That conflicts with REQ-KRN-522, which puts provider-native at C1. The Out of scope section silently folds the clause into REQ-KRN-522's C1 slice. Hand-off §5.6 requires a superseded-clause record with both ids, and the manifest's SR-11 list lacks it. **Fix:** add the record to AC4 or AC7 and to the manifest's SR-11 records.
5. **The erase sequence is specified twice across the T71/T83 boundary.**
   - The freeze → quiesce → destroy-after-stop sequence appears in T71 AC3 (REQ-ARCH-929) and again in T83 AC1–AC2 (REQ-PLAT-527, -529).
   - SD-124 "scope generation (freeze)" is owned by T83, which lands after T71 already needs it.
   - T71's own Out of scope gives "freeze, quiesce" to T83.
   - **Fix:** name one owner. Either the freeze/quiesce primitive goes into SD-071 (T71) and T83 consumes it, or REQ-ARCH-929 moves to T83.

**Recommended fixes (D6–D15)**

6. **Leg tickets load all of Appendix A.** T100–T107 list Appendix A (about 437 KB, roughly 110K tokens) in Load with no "query by script, never page into context" note (hand-off §2). That is an overflow risk on the subagent ceiling.
7. **Size risk.**
   - T100 owns five shared decisions, has seven deliverables and a catalogue drawn from the 100 KB `leg-amendments-r1.csv`.
   - T101 maps 220 rows, 25 conditions and 7 bindings.
   - **Fix:** generate the catalogue by a kept script; record a split seam.
8. **Two policy-file readers.** T94 and T95 each build one, with two ADRs and no shared decision. **Fix:** T95 consumes `sdk`'s reader.
9. **T86 claims `run.cause@1`.** SD-159's owned text includes it, but T13 (SD-042) owns the cause enumeration. **Fix:** mark it consumed.
10. **Manifest `## How to build` line 28** says "No round-1 ticket names a per-ticket flag". The tail rows carry template flags (CAP.1 `gap_analysis=true live_verification=false`; REC and DOC rows `live_verification=false`).
11. **Manifest HUMAN-H7 row is stale.** "first instances: the OQ-02 leg-table amendment" no longer holds: Amendment 1 added 0 runs and 0 cells, as the H7 marker itself says.
12. **Manifest Operating rules omit two hand-off §7.7 items:** "API keys from `.env`, never a personal subscription login", and no plan or purchase.
13. **(Merged into D1(b).)**
14. **T88 AC1** puts the composed-build API report "via T106" inside a fixture AC that T88 cannot reach, since `sdk` lands later at T94. **Fix:** move it to the leg-closure AC.
15. **T107 AC6** consumes T106's evidence, but T106 is not in its Depends on; only chain order guarantees it.

## Counts re-derived
- **Row counts:**
  - REQ ids stamped: T73–T99 207, skeletons 59. Every one equals `req-index.csv`.
  - Spine split 118 / 44 / 5 / 11 from `req-placement.csv` and the Appendix A hooks.
  - GATE-LIVE-0 spine rows by leg: LV-01 32, LV-03 22, LV-11 20, LV-10 14, LV-05 11, LV-02 11, LV-08 8 = 118. Each leg ticket's list equals Appendix A exactly.
  - GATE-LIVE-0 rows per leg: 220 / 43 / 93 / 44 / 57 / 131 / 9, all matching. T106 additionally lists REQ-ARCH-1500 as partial evidence.
- **GATE-LIVE-0 conditions:** every condition and binding is named in its leg ticket with the right gate. LV-01 has 15, LV-02 13 (INJ-02h excluded as GATE-LIVE-1 only), LV-03 9, LV-05 10, LV-10 17, plus 7 GATE-LIVE-0 bindings and 4 GATE-LIVE-1-only bindings.
- **Budget:**
  - The 90-run share is 9 + 5 + 23 + 20 + 33, USD 4.18 / 27.00, matching §3.8 and CSV lines 120–122.
  - The correct GATE-LIVE-1 halves are 132, not 144 (D1).
- **Path kinds:** 631 / 90 / 169 / 63.
- **Index:** 2,333 rows equal Appendix A: 953 C0 rows to tickets; 40 to `deferred(spec)`; 1,043 / 270 / 27 to rounds 2–4.
- **Chain:** 148 rows equal `tickets.csv`.
- **Verbatim checks:**
  - 25 operator answers are verbatim in the manifest.
  - Gate quotes: 16 in the manifest, 9 in GATE-G1 and 4 in GATE-G2, byte-equal at their cited lines. Pass/hold pairs (14 + 7 + 14) are byte-equal to `live-legs.csv`.
  - The `tail=full` line is byte-identical to the hand-off.
  - All 15 hashes the manifest cites match.
- **File state and text checks:**
  - All 76 segment files are unchanged since their writers froze them.
  - The 12-word shingle check found hits only in the allowed gate quotes.
  - No secret-shaped token.

## Conduct
- Strictly read-only. I created no files; scripts were piped to `node` on stdin. One redirect went to `/dev/null`.
- I did **not** run `check-build-memory.sh`: it writes mktemp files under `$TMPDIR`, which my binding prompt forbids. I relied on the coordinator's exit-0 result plus my own in-memory checks.
- I ran no writer script and did not read reviewer A's report or any transcript.
- I never opened `.env`, `local-only-docs/` or a term list, and ran no sweep. Confidentiality was therefore checked by generic wording only; the term-list sweep is still owed.
- No network, no agents, no web tools.

## Overall answer
**Segment acceptable: NO, as frozen.** D1–D5 need a bounded text correction, with no re-cut. D1 and D5 also need the plan corrected (`tickets.csv`, and SD-124/SD-071 in `shared-decisions.csv`). After that the segment is acceptable.