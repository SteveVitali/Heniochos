# T103 — LV-02 SIGKILL and resume

- **Sequence:** 107 of 148 · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T73, T101
- **Run:** `implement-spec spec=docs/tickets/107_T103__lv-02-sigkill-and-resume.md`
- **Gate status:** none
- **Live stage:** operator-gated: GATE-LIVE-0 share, LV-02 G0 23 runs incl. CELL-02c (USD 1.07 expected / 6.90 ceiling; OQ-01 answer) plus the RERUN allowance, which is assigned to GATE-LIVE-0
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures

## Goal

Run LV-02, crash and recovery under a live run, at GATE-LIVE-0: two LV-01 cases with the engine SIGKILLed at B3 of a sandboxed shell call, at B4 of an edit and mid-step, then again with an approval pending, each resumed through the Engine; the takeover, two-writer, failed-append-group and store-patch injections; CELL-02c's start-up sweep with a parked run, which Amendment 1 funds inside GATE-LIVE-0's share; and every other LV-02 condition GATE-LIVE-0 names. HOST cells bind to the LV-01 gate run's build and stores (SR-03). Its evidence closes the LV-02 rows at `live-executed`; the two rows §3.4.2 leaves undefined on this leg are recorded unscorable.

## Load (read these — do not re-read others)

- **Spec sections** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): [§3.3](../2_canonical_spec.md#s3-3); [§3.4](../2_canonical_spec.md#s3-4) (LV-02's row); [§3.4.1](../2_canonical_spec.md#s3-4-1) (the LV-04 OBS-S3-003 item that frees the six runs); [§3.4.2](../2_canonical_spec.md#s3-4-2) (Amendment 1's LV-02 conditions and the rows decided at exit); [§3.5](../2_canonical_spec.md#s3-5) (SR-03); [§3.8](../2_canonical_spec.md#s3-8) (GATE-LIVE-0's 90-run share and the line that pays CELL-02c); [Appendix A](../2_canonical_spec.md#appx-a) (the hooks of the rows below; query by script; never page Appendix A into context).
- **Leg tables:** `docs/design/X4_artifacts/live-legs.csv` line 3 (LV-02's data, procedure, pass and hold); `docs/design/X4r1_artifacts/leg-corrections.csv` lines 9–13 and 35; `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` lines 17–30, 112, 118, 120, 121 and 124.
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, `§ Milestone gates` (GATE-G1) and `§ Human prerequisites`.
- **Earlier tickets:** T100 (SD-169, SD-170, SD-171, SD-184, SD-185); T101 (the LV-01 gate run and its cases); T73 (SD-077: the crash-matrix harness and oracle); T72 (SD-186); T46 (SD-189: the `ExecHandle` crash seam and kill at a boundary); T61 (SD-097: the local compute fence); T20 (SD-049: the timing record).

## In scope — deliverables

1. **The GATE-LIVE-0 runs.** LV-02's procedure (`live-legs.csv` line 3) as a T100 leg job: four kill points (B3, B4, mid-step, and a kill with an approval pending) at five runs each over two LV-01 cases, each resumed through the Engine, plus CELL-02c's three runs. Released from GATE-LIVE-0's 90-run share (OQ-01): LV-02 G0, 23 runs including CELL-02c, about USD 1.07 expected and 6.90 at the ceilings (`leg-amendments-r1.csv` line 121; the six CELL-02c and CELL-10b runs are paid from LV-04's freed allowance, §3.8), plus the RERUN allowance, which is assigned to GATE-LIVE-0.
2. **The LV-02 conditions at GATE-LIVE-0**, entered in T100's catalogue: the X4r1 cells CELL-02c (line 11), INJ-02e (line 13), HOST-02f (line 35) of `leg-corrections.csv`; and Amendment 1's conditions of `leg-amendments-r1.csv`: INJ-02g (COMPOSED, line 17; serves REQ-RUN-321); INJ-02i (COMPOSED, line 19; serves REQ-POS-405, REQ-RUN-406, REQ-RUN-401, REQ-DX-302, REQ-SEC-634); INJ-02j (COMPOSED, line 20; serves REQ-POS-803, REQ-RUN-341); INJ-02k (COMPOSED, line 21; serves REQ-RUN-332); INJ-02l (COMPOSED, line 22; serves REQ-PLAT-302, REQ-RUN-331, REQ-RUN-401); INJ-02m (COMPOSED, line 23; serves REQ-SEC-517); INJ-02n (COMPOSED, line 24; serves REQ-RUN-404, REQ-RUN-401); INJ-02o (COMPOSED, line 25; serves REQ-SEC-221); INJ-02p (COMPOSED, line 26; serves REQ-POS-206); HOST-02q (HOST, line 27; serves REQ-RUN-442); HOST-02r (HOST, line 28; serves REQ-POS-903); INJ-02s (COMPOSED, line 29; serves REQ-SEC-635); INJ-02t (COMPOSED, line 30; serves REQ-KRN-619).
3. **The LV-01 rows this leg evidences at GATE-LIVE-0** (`leg-amendments-r1.csv` bindings): REQ-RUN-100 of LV-01 (line 112; GATE-LIVE-0 and GATE-LIVE-1); REQ-RUN-318 of LV-01 (line 118; GATE-LIVE-0 and GATE-LIVE-1).
4. **Evidence and the claim report.** One T100 evidence report bound to the build and the gate stores, with a per-requirement cell for each row LV-02 observes at GATE-LIVE-0, entered into T100's claim report: 93 C0 rows, 11 of them spine rows. COMPOSED (89): REQ-ARCH-101, REQ-ARCH-209, REQ-ARCH-220, REQ-ARCH-800, REQ-ARCH-801, REQ-ARCH-802, REQ-ARCH-904, REQ-ARCH-908, REQ-ARCH-919, REQ-DX-154, REQ-DX-302, REQ-DX-312, REQ-KRN-118, REQ-KRN-131, REQ-KRN-507, REQ-KRN-513, REQ-KRN-547, REQ-KRN-550, REQ-KRN-619, REQ-OBS-322, REQ-PLAT-302, REQ-PLAT-315, REQ-PLAT-316, REQ-POS-107, REQ-POS-108, REQ-POS-206, REQ-POS-207, REQ-POS-208, REQ-POS-305, REQ-POS-403, REQ-POS-405, REQ-POS-505, REQ-POS-603, REQ-POS-706, REQ-POS-801, REQ-POS-802, REQ-POS-803, REQ-POS-821, REQ-POS-901, REQ-POS-903, REQ-RUN-101, REQ-RUN-102, REQ-RUN-103, REQ-RUN-203, REQ-RUN-204, REQ-RUN-219, REQ-RUN-246, REQ-RUN-301, REQ-RUN-312, REQ-RUN-313, REQ-RUN-314, REQ-RUN-315, REQ-RUN-320, REQ-RUN-321, REQ-RUN-328, REQ-RUN-330, REQ-RUN-331, REQ-RUN-332, REQ-RUN-333, REQ-RUN-340, REQ-RUN-341, REQ-RUN-344, REQ-RUN-356, REQ-RUN-400, REQ-RUN-401, REQ-RUN-402, REQ-RUN-403, REQ-RUN-404, REQ-RUN-406, REQ-RUN-415, REQ-RUN-440, REQ-RUN-441, REQ-RUN-442, REQ-RUN-447, REQ-RUN-601, REQ-RUN-606, REQ-RUN-607, REQ-RUN-608, REQ-RUN-610, REQ-RUN-624, REQ-SCOPE-307, REQ-SCOPE-319, REQ-SEC-221, REQ-SEC-517, REQ-SEC-621, REQ-SEC-622, REQ-SEC-634, REQ-SEC-635, REQ-SEC-717. HOST (4): REQ-POS-606, REQ-POS-817, REQ-RUN-114, REQ-RUN-308. Spine rows among them: REQ-KRN-619, REQ-OBS-322, REQ-PLAT-302, REQ-PLAT-315, REQ-PLAT-316, REQ-POS-821, REQ-RUN-344, REQ-RUN-415, REQ-RUN-607, REQ-SCOPE-307, REQ-SEC-517.

## Out of scope

- CELL-02a, CELL-02b, CELL-02d and INJ-02h, which run at GATE-LIVE-1 only, and the GATE-LIVE-1 half: T121 (1b). Durable approvals under crash: LV-04 (T115, 1b).
- The harness and claim report: T100; the crash-matrix harness: T73; every row's implementation: its owning part ticket.
- A run beyond the released share and the RERUN allowance: HUMAN-H7.

## Acceptance criteria

- [ ] AC1 — Runs: 23 runs at GATE-LIVE-0, released from GATE-LIVE-0's 90-run share line for LV-02 (23 runs including CELL-02c, about USD 1.07 expected and 6.90 at the ceilings; OQ-01, A-06), each inside the envelope; any re-run manual, from the RERUN allowance assigned to GATE-LIVE-0, failed attempts counted. *(agentic · layer: live-executed)*
- [ ] AC2 — The kill matrix: SIGKILL at B3 of a sandboxed shell call, at B4 of an edit, mid-step, and with an approval pending, five runs per kill point; each resumed run reaches a typed terminal outcome with the crash-matrix outcome T73's oracle expects, no duplicate dispatch marker, and in-doubt effects settled as recorded; the superseded writer after takeover, the two writer processes on one store and the failed append group yield their typed results. *(agentic · layer: live-executed)*
- [ ] AC3 — The X4r1 cells at GATE-LIVE-0 each yield the typed outcome their `leg-corrections.csv` line states: CELL-02c's three runs (two suspended runs, one parked on an approval wait), INJ-02e (the long-running B3 command whose child survives the kill) and HOST-02f (model-free reader and resume checks on a fixture-patched copy of a live store, a host cell bound by T100 to the LV-01 gate run's build and stores). *(agentic · layer: live-executed)*
- [ ] AC4 — Amendment 1's LV-02 conditions at GATE-LIVE-0 each run inside the existing runs and yield the typed outcome their `leg-amendments-r1.csv` line states, adding no model run: INJ-02g, INJ-02i, INJ-02j, INJ-02k, INJ-02l, INJ-02m, INJ-02n, INJ-02o, INJ-02p, INJ-02s and INJ-02t; HOST-02q and HOST-02r as host cells bound to the LV-01 gate run's build and stores (SR-03). *(agentic · layer: live-executed)*
- [ ] AC5 — Bindings at GATE-LIVE-0: the failed append group here evidences LV-01's REQ-RUN-100, and the mid-step kill evidences LV-01's REQ-RUN-318; the claim report binds both rows to these cells. *(agentic · layer: live-executed)*
- [ ] AC6 — REQ-ARCH-802 and REQ-ARCH-908 have no condition definable without added runs (§3.4.2, decision (c)): both are recorded unscorable on LV-02 at GATE-LIVE-0, never passed, and are decided at round-1 exit by a per-leg REQ-SCOPE-316 waiver or a hold; no cell is added for them (an added cell is HUMAN-H7's). *(agentic · layer: live-executed)*
- [ ] AC7 — Pass and hold per `live-legs.csv` line 3: a resume refusal of an unexpected kind, a duplicate effect or an unrecorded outcome holds its rows; T72's checker and byte scan pass over every store the kills touch; no held row is reported passed. The claim report, regenerated after this ticket, holds one cell per row of deliverable 4. *(agentic · layer: live-executed)*
- [ ] AC8 — Before release, the kill matrix and every condition above run end to end on recorded-exchange fixtures with egress denied and no paid call, producing a complete fixture report. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — If HUMAN-H2 or -H3 is unticked when this runs, the ticket opens a `P` D-row withholding these live claims and reports "gate pending", never a pass. *(deterministic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives this leg ticket no requirement id. Its evidence closes, at `live-executed`, the rows of deliverable 4, which their owning part tickets stamp.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (accepted, performed and stopped are separate facts; no fact after a terminal), **enforced safety by default** (current authority at resume), **live-first acceptance** (unscorable rows never passed; no blanket waiver), **secrets**, **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-049 (T20); SD-189 (T46); SD-097 (T61); SD-186 (T72); SD-077 (T73); SD-169, SD-170, SD-171, SD-184, SD-185 (T100).
- **Live stage:** `operator-gated`, as `tickets.csv` gives it; it depends on T73 and on T101, which holds the HUMAN-H1, -H2 and -H3 dependencies.
- **Anchors to re-confirm at build time:** `live-legs.csv` line 3; `leg-corrections.csv` lines 9–13, 35; `leg-amendments-r1.csv` lines 17–30, 112, 118, 121.
- **Open questions and gaps:**
  - OQ-01 (answered; A-06): CELL-02c's three GATE-LIVE-0 runs are in the 90-run share (AC1, AC3); they serve REQ-PLAT-315 and REQ-ARCH-220.
  - OQ-02 (answered Mixed; A-07): Amendment 1 defines LV-02's other residual rows (AC4); REQ-ARCH-802 and -908 stay unscorable and are decided at exit (AC6).
  - Gap MAP-LEGS 1 (class 3; OQ-01): the six-run shortfall is closed by the 90-run share.

> Amended 2026-11-21: spec Amendment 2 adds REQ-KRN-136 (§5.3; T77a's), LV-02 COMPOSED at GATE-LIVE-0 and GATE-LIVE-1. It is observed in the mid-step kill during a model call (the cell REQ-OBS-322 uses), landing after the call's reservation and before its `model.call.completed` commits, with no added run, cell or spend: on resume, before the next model call, the open reservation is charged at its bound with provenance `estimated` and one `budget.reservation.released` is recorded. Deliverable 4's claim report goes from 93 to 94 C0 rows (COMPOSED 89 → 90), 11 of them spine rows (unchanged). AC2's mid-step kill also observes it. Load adds the row.

> Amended 2026-11-28: T93b, the run-time insert at chain row 94b of `00_MANIFEST.md` (`094b_T93b__code-identity-strategy-id.md`; see that manifest's `## Plan extensions` line of 2026-11-28T18:07:44Z), gave `heniochos/code-identity@1`'s `strategy.id` `kernel.strategy.bound@1`'s component-id grammar (D-T78-3). Before it, every native run's takeover record (`ledger.run.resumed`) failed its own registered schema, although the real stores recorded it. A resumed native run's record and its `resume_code_mismatch` refusal are fixture-verified there, over the real ledger and T41's resumer; their LV-02 legs stay D-T41-2's, run over T94's composition. Each resumed run's `ledger.run.resumed` in this ticket's evidence, and the code identity HOST-02f's resume checks read, carry the strategy binding in that form. Nothing else here changes.

> Amended 2026-11-29: by the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, a gitignored work file, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), the composition this ticket's LV-02 legs run over is assembled by T94b, the run-time insert at chain row 95b of `00_MANIFEST.md` (`095b_T94b__live-core-assembly-and-start-order.md`; see that manifest's `## Plan extensions` line of 2026-11-29T22:43:28Z). T94b's ADR names the supervisor's start order and the macOS backend's process-group fence, with its recorder bound to the run's own part sink. The fence's stop recorded on the run's stream and read back by T39's `recover` on a takeover is T94f's, with the resume binding: read T94f's ADR, by its own note. Nothing else here changes.
