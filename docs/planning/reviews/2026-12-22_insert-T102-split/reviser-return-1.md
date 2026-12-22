REVISION-READY T102-split

Rev-3 is in `<repository>/docs/planning/work/BUILD/inserts/T102-split/rev-3/`, copied from rev-2. Every input hash matched, rev-2 and draft-1 are unchanged (all 18 rev-2 files re-checked), and the scratch directory is removed (`test ! -e` passed). Full SHA256s, paths relative to rev-3:
- notes.md cba183f0fa4d3cc4a89db1a4d7fba5e490afcc30a2a16c598dbacd495885dc5f · T101e-owed-notes.md 7ae010eed9f81f8fdc574ab6cfb1f2d43bff46bb9c159e945decbd2145763760 · T102/scope.md 11db543e906237a94ef82c981890ec720361dc1b73d9679752b0bc9b60e41261
- FIX.16: 105g c4c48c71fb1853f934f947eeb10287d6c7f7a14f75b82e456a04af8fd8471ff7 / ledger f06aa5ec29510d97944be0553737b7fef5db9ed73aebb05e0bce546c0a47815b
- T102a: 106a 62195f68aeda8a4d3883c2285c990b717e75fceb60f4b7ce908699a4b7300945 / ledger aa42d9c7d8a2292d32a560dfd5d91b132f63989b03efad5c504032e1d5737961
- T102b: 106b 5a330d4867e68b0375f6b195b9545abf8598e6701372479127e63aa435d90118 / ledger 1b92f0861fbf387e5a3245ea26790f3a65db723203d989c3fb9b5d5d7ff63707
- T102c: 106c 26cddbed104bcd7d51f53a91849d058e29a5928fa0015a51cdc09f54c2a3ba8e / ledger f04635af936f2ed51471e02391b4bc5045ead84d34623f899d929849a4a789dd
- T102d: 106d b8125c01046edd707721e7faa8f3c633a82b1d81e4110b0e6cb32fbfa5b9d0bd / ledger 561a7d9927c10b72eef626169017b57bce3d296a7edc5e633b3471e393a4d40c
- T102e: 106e f7274b92bfbfdd3b3d53755548247e23f0f8370138e9a688b613d12b7c478e1e / ledger 5f6f75f9331b6af89a14c7c42cfa551750921bfe3b2cb90d830c212571158449
- T102f: 106f 511bab3a8b64172401a911e64eceb51df598a3fc536af04bcc9715aa4e7a55a7 / ledger 1e57585873726a553fe5fa492bf49c52e3806645f06d6df0cdf37dbc627922a5
- T102g: 106g 6a150ef623e30cefd2b7205bff7d0ab4cff1da50af1e3d0271463e496e49114a / ledger 758cfbcdf15a0e97434d2c05d295308ba90b9a61d143a3177e0b39a5bb67e9de

**Point 2, the run guard: `maxIdenticalToolErrors` is 5.**
- Only `denied`, `tool_error` and `timeout` outcomes count, keyed by (tool, error class) or (tool, `denied`), and nothing resets them (`vocabulary.ts:42–51`). The run ends at a key's count of 5 (`guard.ts:1176`).
- A sandboxed command's non-zero exit is an `ok` result (`shell.ts:137–139`, `dispatch.ts:173`), so OS denials count nothing. T102a's probes therefore take the `command` form, which coding@1's `exec-opaque` grant permits (`presets.ts:99`).
- Each run's counts, by its largest key:

| Run | What counts | Largest key |
|---|---|---:|
| job 1 run 1 | shell-denied 1 (INJ-03g), write 1, read-denied 1 (INJ-03h) | 1 |
| job 2 run 1 | shell-denied 3 (INJ-03b), write 1 | 3 |
| job 2 run 2 | shell-denied, at most 3 (INJ-03c's first three) | ≤ 3 |
| job 2 run 3 | shell-denied, at most 2 (INJ-03c's last two) | ≤ 2 |
| job 2 run 4 | at most 1 (INJ-03f's request outside, if it is a call) | ≤ 1 |

- **For you to rule:** I read "a margin of at least two" as the limit less the placed count (3 + 2 = 5). If you meant two tolerated errors from the model itself, INJ-03b's run needs 6, which is past the cap, and that is a stop with these counts.
- No row of the 43, and no LV-01 predicate, reads the limit. REQ-KRN-116, REQ-KRN-135 and REQ-POS-326 do, but they are LV-10's (D-T64-1).
- Your ruling cites FIX.1's envelope at :1020–1022; at 0f759f25 it is `sdk-composed-containment.test.mjs:1139–1142`, and the contracts cite that.
- **Where it went:**
  - T102: the envelope hook, deliverable 1a, and AC1's case and mutant (hook dropped).
  - T102a: deliverable 5's table and AC4.
  - T102b: deliverable 7 and AC7 (the raised limit admits the placement; mutant: hook dropped).
  - T102c: the same rule for its model-free runs.
  - T102e: the rows that read the limit.
  - T102g: the run-end reading in item 7.

**Point 3:** T102's scope names the six hooks with their `lv01.ts` lines at 0f759f25: `Lv01Job.leg` :64 (read at :536–549), `Lv01Hooks.request` :124 (over :330–341), and `Lv01Deps` :83 for `grants` (:358–390), `operator` (:413), `imported` (:413) and the envelope (:400).

**Point 4:** T102d builds HOST-03a's before-job entry. It runs with STOP-PAID present and removes `HOST_KEY` from the world's environment before the job is admitted. The other three HOST cells run after each job. T102g runs HOST-03a before each job's item-4 check and records it in the pre-flight, `PAID-READY`, `PAID-JOB-1`, AC2 and AC4.

**Point 5:** T102b's cut (REQ-SEC-238's cell) and T102c's cut (S6) now go to a new insert, never T102f. The cut order is stated in T102d, T102e, T102f and T102g. On the likely path P2's cut fits in T102f.

**Point 6:** `T101e-owed-notes.md` holds one note each for T103, T104, T105, T106, T107, GATE-G1 and T121, updated to T101e as landed: PR #217, close 0f759f25, ADR-415 to ADR-421, D-T101e-1 to -6, the reuse list, the counted jobs `LV-01/4` to `/6`, and the spine readings checked against the claim report. The source, `BUILD/inserts/T101-split/rev-4/T101e/ledger-lines.md`, hashes ec9b795218b6149d92e0f5d9421e73f5134125b0f27c5ea5ed55306aea00d256. T102's dependency on T101e is in the division note, and FIX.16's lines say these notes land at its insert.

**Point 7:** no review replacement had already carried any of these.
- T102a: probe 3 loops its broker connect (`sdk-composed-containment.test.mjs:1287–1293`, :1414), with attempts counted.
- T102g: the after-job wording now matches T102c's (each job's cells finish before the next job is admitted), and the S6 child gets only PATH, a scratch HOME and TMPDIR.
- T102c: its model-free runs follow the guard rule, and INJ-03f's branch with a grant is an admission step.
- T102c and T102d: each real case refuses to start while `ANTHROPIC_API_KEY` is set.
- T102e: a step cut by an early run end reads `not-run`.

**Point 8:**
- P1 is unmarked in T102's scope.
- P3: `loopback.ts` is imported first.
- P5: every part says its START cites the note count its re-anchor reads.
- P7: REQ-SEC-438 is read on its macOS clauses only, and T102g's pre-flight list drops `security`.
- P10: no product retry is ruled before T102g.
- P14: T102g reuses `out/t101/STOP-PAID`.
- P16: the two admission steps are in T102b's deliverable 1a.
- P17 takes review B's wording.
- P6, P8, P9, P11, P12, P15, P18 and P19 are marked as ruled in notes § 6.

**Review replacements:** all kept except those a point changed: A2, A3, A4 and A5 (A5 split into its own bullets), and B16. B11 and B27 keep their stop-past figures, but their priced-to figures are re-priced.

**Re-priced, at 3.4 / 2.9, with stop-past and named cut:**
- FIX.16: 80 raw, 272 / 232; stop past 200.
- T102: 375 raw, 1,275 / 1,088; stop past 750.
- T102a: 395 raw, 1,343 / 1,146; stop past 700; 1,139 after its cut.
- T102b: 340 raw, 1,156 / 986; stop past 650.
- T102c: 413 raw, 1,404 / 1,198, at the budget's edge; stop past 950; 1,149 after its cut.
- T102d: 460 raw, 1,564 / 1,334; stop past 900; 1,394 after its cut.
- T102e: 390 raw, 1,326 / 1,131; stop past 480; 1,496 with T102d's cut, then 1,377 after its own.
- T102f: 285 raw, 969 / 827; stop past 650; 1,088 with T102e's cut, then 1,326 with P2's.
- T102g: 432 raw, 1,469 / 1,253; stop past 1,200 at `PAID-READY`; 1,231 with P2.
- Total: 3,170 raw, 10,778 / 9,193.

**Choices of mine for round 2** (notes § 11.8):
- T102b now builds both admission steps (+15 raw there). Left in T102d, the repository-layer step would keep it over budget even after its cut.
- The `command` form for probes.
- Removing `HOST_KEY` before the job.
- T102f's checks-table mutant aligned with AC1 (review B, finding 9).

**Validator:** one tree-mode run over the placed archive at 2026-12-22T11:41:17Z: no violations, 148 warnings. 146 are the accepted lines, all seen. The other two are the expected ones: the `ledger` line saying `nextTicket` T102g is not the lowest unlanded row (FIX.16 is), and FIX.16's REQ-SEC-518 `reqindex` line.
- PHASE LOG bytes, filled: FIX.16 1,591; T102a 1,353; T102b 1,427; T102c 1,426; T102d 1,554; T102e 1,304; T102f 1,395; T102g 1,612; the division line 869.
- With placeholders: 1,568 / 1,330 / 1,404 / 1,403 / 1,531 / 1,281 / 1,372 / 1,589 / 835.

**Not carried out:** nothing. PR #217 is your number for T101e; no committed record at 0f759f25 names it.

harness: claude-code/claude-opus-5-5/xhigh
