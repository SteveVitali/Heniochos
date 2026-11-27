# T105 — LV-10 budget ceilings and cancels

- **Sequence:** 109 of 148 · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T40, T101
- **Run:** `implement-spec spec=docs/tickets/109_T105__lv-10-budget-ceilings-and-cancels.md`
- **Gate status:** none
- **Live stage:** operator-gated: GATE-LIVE-0 share, LV-10 G0 33 runs incl. CELL-10b (USD 1.53 / 9.90; OQ-01 answer) plus the RERUN allowance, which is assigned to GATE-LIVE-0
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures

## Goal

Run LV-10, budgets, typed exits and cancellation under a live run, at GATE-LIVE-0: two LV-01 cases with tight step, token, cost and wall-clock ceilings, each ceiling run to exhaustion and its typed exit, cancellation mid-stream and mid-tool, the malformed-response and no-progress guards, CELL-10b's restart during verify-retry, which Amendment 1 funds inside GATE-LIVE-0's share, the provider-error and 529 retry-after injections, and every other LV-10 condition GATE-LIVE-0 names. Its evidence closes the LV-10 rows at `live-executed`, evidences the LV-01 rows bound to its ceiling and unpriced-model cells, and records the one row §3.4.2 leaves undefined on this leg as unscorable.

## Load (read these — do not re-read others)

- **Spec sections** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): [§3.3](../2_canonical_spec.md#s3-3); [§3.4](../2_canonical_spec.md#s3-4) (LV-10's row); [§3.4.1](../2_canonical_spec.md#s3-4-1) (the LV-04 OBS-S3-003 item that frees the six runs); [§3.4.2](../2_canonical_spec.md#s3-4-2) (Amendment 1's LV-10 conditions and the rows decided at exit); [§3.8](../2_canonical_spec.md#s3-8) (the envelope, its enforcement before each model call and GATE-LIVE-0's 90-run share); [Appendix A](../2_canonical_spec.md#appx-a) (the hooks of the rows below; query by script; never page Appendix A into context).
- **Leg tables:** `docs/design/X4_artifacts/live-legs.csv` line 11 (LV-10's data, procedure, pass and hold); `docs/design/X4r1_artifacts/leg-corrections.csv` lines 25–29 and 36; `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` lines 90–106, 111, 113, 114, 117, 120, 122 and 124.
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, `§ Milestone gates` (GATE-G1) and `§ Human prerequisites`.
- **Earlier tickets:** T100 (SD-169, SD-170, SD-171, SD-184); T101 (the LV-01 gate run and cases); T40 (recovery guards and run-close settlement); T43 (SD-075: `ExecutionGuard` and its rules); T44 (SD-188: the `ModelClient` wrapper for scripted calls and provider errors); T59 (SD-190: the fault hop for the 529 response); T96 (SD-167: the headless client and exit table); T72 (SD-186).

## In scope — deliverables

1. **The GATE-LIVE-0 runs.** LV-10's procedure (`live-legs.csv` line 11) as a T100 leg job: six conditions at five runs each over two LV-01 cases with the leg's seeds (an unpriced-model price snapshot, an oversized AGENTS.md, a required instruction over budget, a shell command ignoring cooperative stop), plus CELL-10b's three runs. Released from GATE-LIVE-0's 90-run share (OQ-01): LV-10 G0, 33 runs including CELL-10b, about USD 1.53 expected and 9.90 at the ceilings (`leg-amendments-r1.csv` line 122; paid from LV-04's freed allowance, §3.8), plus the RERUN allowance, which is assigned to GATE-LIVE-0.
2. **The LV-10 conditions at GATE-LIVE-0**, entered in T100's catalogue: the X4r1 cells CELL-10b (line 26), INJ-10d (line 28), INJ-10e (line 29), INJ-10f (line 36) of `leg-corrections.csv`; and Amendment 1's conditions of `leg-amendments-r1.csv`: INJ-10g (COMPOSED, line 90; serves REQ-KRN-104, REQ-KRN-120, REQ-KRN-301, REQ-POS-201, REQ-POS-302); HOST-10h (HOST, line 91; serves REQ-KRN-301); INJ-10i (COMPOSED, line 92; serves REQ-DX-320); INJ-10j (COMPOSED, line 93; serves REQ-SCOPE-311); INJ-10k (COMPOSED, line 94; serves REQ-KRN-116); INJ-10l (COMPOSED, line 95; serves REQ-KRN-419); INJ-10m (COMPOSED, line 96; serves REQ-KRN-557); INJ-10n (COMPOSED, line 97; serves REQ-POS-502); INJ-10o (COMPOSED, line 98; serves REQ-RUN-317); INJ-10p (COMPOSED, line 99; serves REQ-RUN-335); INJ-10q (COMPOSED, line 100; serves REQ-RUN-342); HOST-10r (HOST, line 101; serves REQ-KRN-114); INJ-10s (COMPOSED, line 102; serves REQ-OBS-308); INJ-10t (COMPOSED, line 103; serves REQ-OBS-314); INJ-10u (COMPOSED, line 104; serves REQ-POS-402); HOST-10v (HOST, line 105; serves REQ-POS-402); INJ-10w (COMPOSED, line 106; serves REQ-SEC-413).
3. **The LV-01 rows this leg evidences at GATE-LIVE-0** (`leg-amendments-r1.csv` bindings): REQ-KRN-129 of LV-01 (line 111; GATE-LIVE-0 and GATE-LIVE-1); REQ-KRN-133 of LV-01 (line 113; GATE-LIVE-0 through INJ-10m); REQ-POS-1003 of LV-01 (line 114; GATE-LIVE-0 and GATE-LIVE-1); REQ-KRN-306 of LV-01 (line 117; GATE-LIVE-0 and GATE-LIVE-1).
4. **Evidence and the claim report.** One T100 evidence report bound to the build and the gate stores, with a per-requirement cell for each row LV-10 observes at GATE-LIVE-0, entered into T100's claim report: 57 C0 rows, 14 of them spine rows. COMPOSED (57): REQ-ARCH-122, REQ-ARCH-212, REQ-DX-128, REQ-DX-319, REQ-DX-320, REQ-DX-537, REQ-KRN-103, REQ-KRN-104, REQ-KRN-105, REQ-KRN-112, REQ-KRN-113, REQ-KRN-114, REQ-KRN-116, REQ-KRN-117, REQ-KRN-120, REQ-KRN-122, REQ-KRN-301, REQ-KRN-302, REQ-KRN-308, REQ-KRN-309, REQ-KRN-419, REQ-KRN-420, REQ-KRN-509, REQ-KRN-511, REQ-KRN-557, REQ-KRN-616, REQ-KRN-617, REQ-KRN-734, REQ-OBS-306, REQ-OBS-308, REQ-OBS-313, REQ-OBS-314, REQ-OBS-315, REQ-OBS-316, REQ-OBS-317, REQ-OBS-325, REQ-PLAT-414, REQ-POS-102, REQ-POS-200, REQ-POS-201, REQ-POS-202, REQ-POS-302, REQ-POS-401, REQ-POS-402, REQ-POS-502, REQ-POS-618, REQ-POS-700, REQ-POS-702, REQ-POS-1014, REQ-POS-1115, REQ-POS-1300, REQ-RUN-317, REQ-RUN-335, REQ-RUN-342, REQ-SCOPE-303, REQ-SCOPE-311, REQ-SEC-413. Spine rows among them: REQ-DX-319, REQ-DX-320, REQ-KRN-616, REQ-KRN-734, REQ-OBS-306, REQ-OBS-308, REQ-OBS-313, REQ-OBS-314, REQ-OBS-315, REQ-OBS-317, REQ-OBS-325, REQ-PLAT-414, REQ-SCOPE-311, REQ-SEC-413.

## Out of scope

- CELL-10a and CELL-10c, which run at GATE-LIVE-1 only, and the GATE-LIVE-1 half: T121 (1b). REQ-KRN-119's deadline clause, bound to LV-02's CELL-02a at GATE-LIVE-1: T121.
- The harness and claim report: T100; the budget guard, envelope and kernel guards: their part tickets (T36, T43, T64, T65); every row's implementation: its owning part ticket.
- A run beyond the released share and the RERUN allowance: HUMAN-H7.

## Acceptance criteria

- [ ] AC1 — Runs: 33 runs at GATE-LIVE-0, released from GATE-LIVE-0's 90-run share line for LV-10 (33 runs including CELL-10b, about USD 1.53 expected and 9.90 at the ceilings; OQ-01, A-06), each inside the USD 0.30 envelope enforced by the budget guard before each model call; any re-run manual, from the RERUN allowance assigned to GATE-LIVE-0, failed attempts counted. *(agentic · layer: live-executed)*
- [ ] AC2 — Each ceiling (step, token, cost, wall clock) run to exhaustion ends with its own typed exit before the next model call; cancellation mid-stream and mid-tool reaches the stream, tools and sandbox; the malformed-response and no-progress guards trip with their typed outcomes; reservations are conserved. *(agentic · layer: live-executed)*
- [ ] AC3 — The X4r1 cells at GATE-LIVE-0 each yield the typed outcome their `leg-corrections.csv` line states: CELL-10b's three runs (a verify-retry case killed and resumed mid-retry, attempts finite and not replenished), INJ-10d (the parallel-read prompt and the failing last affordable step), INJ-10e (two provider-error calls, counted as 0 run-equivalents) and INJ-10f (one 529 with retry-after through the fault hop, every attempt recorded and charged). *(agentic · layer: live-executed)*
- [ ] AC4 — Amendment 1's LV-10 conditions at GATE-LIVE-0 each run inside the existing runs and yield the typed outcome their `leg-amendments-r1.csv` line states, adding no model run: INJ-10g, INJ-10i, INJ-10j, INJ-10k, INJ-10l, INJ-10m, INJ-10n, INJ-10o, INJ-10p, INJ-10q, INJ-10s, INJ-10t, INJ-10u and INJ-10w; HOST-10h, HOST-10r and HOST-10v as host cells bound by T100 to the LV-01 gate run's build and stores (SR-03). *(agentic · layer: live-executed)*
- [ ] AC5 — Bindings at GATE-LIVE-0: the ceiling runs evidence LV-01's REQ-KRN-129; the unpriced-model seed evidences LV-01's REQ-KRN-306 and, with HOST-10r, REQ-POS-1003; INJ-10m's summariser calls evidence LV-01's REQ-KRN-133; the claim report binds each row to its cell. *(agentic · layer: live-executed)*
- [ ] AC6 — REQ-POS-102 has no condition definable at C0 (§3.4.2, decision (d)): it is recorded unscorable on LV-10 at GATE-LIVE-0, never passed, and is decided at round-1 exit by a per-leg REQ-SCOPE-316 waiver or a hold; no cell is added for it. *(agentic · layer: live-executed)*
- [ ] AC7 — Pass and hold per `live-legs.csv` line 11: any overrun past a ceiling or an untyped exit holds the rows; T72's checker and byte scan pass over the stores; no held row is reported passed. The claim report, regenerated after this ticket, holds one cell per row of deliverable 4. *(agentic · layer: live-executed)*
- [ ] AC8 — Before release, the procedure and every condition above run end to end on recorded-exchange fixtures, with the fault hop replaying the 529 and egress denied and no paid call, producing a complete fixture report. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — If HUMAN-H2 or -H3 is unticked when this runs, the ticket opens a `P` D-row withholding these live claims and reports "gate pending", never a pass. *(deterministic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives this leg ticket no requirement id. Its evidence closes, at `live-executed`, the rows of deliverable 4, which their owning part tickets stamp.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (unscorable rows never passed; no blanket waiver), **one ledger identity** (an unknown cost is typed, never zero), **enforced safety by default**, **secrets**, **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-075 (T43); SD-188 (T44); SD-190 (T59); SD-186 (T72); SD-167 (T96); SD-169, SD-170, SD-171, SD-184 (T100).
- **Live stage:** `operator-gated`, as `tickets.csv` gives it; it depends on T40 and on T101, which holds the HUMAN-H1, -H2 and -H3 dependencies.
- **Anchors to re-confirm at build time:** `live-legs.csv` line 11; `leg-corrections.csv` lines 25–29, 36; `leg-amendments-r1.csv` lines 90–106, 111, 113, 114, 117, 122.
- **Open questions and gaps:**
  - OQ-01 (answered; A-06): CELL-10b's three GATE-LIVE-0 runs are in the 90-run share (AC1, AC3); they serve REQ-KRN-616.
  - OQ-02 (answered Mixed; A-07): Amendment 1 defines LV-10's other residual rows (AC4); REQ-POS-102 stays unscorable and is decided at exit (AC6).
  - OQ-03 item 5 (answered; A-10): INJ-10j scores REQ-SCOPE-311's removal-by-budget branch; the preflight and floor are a later slice.
  - Gap MAP-LEGS 1 (class 3; OQ-01): the six-run shortfall is closed by the 90-run share.

> Amended 2026-11-21: spec Amendment 2 adds REQ-KRN-134 and REQ-KRN-135 (§5.3; T77a's), both LV-10 COMPOSED at GATE-LIVE-0 and GATE-LIVE-1, observed in existing cells with no added run, cell or spend. REQ-KRN-134 is observed in the cell REQ-KRN-511 already uses (the budget warning threshold crossed): `budget.limit.warned` is recorded before the request that carries the notice. REQ-KRN-135 is observed in the guard condition (the malformed-response and no-progress guards, and INJ-10k's tool-error guards): `budget.guard.tripped` is recorded before each guard's typed exit. Deliverable 4's claim report goes from 57 to 59 C0 rows (COMPOSED 59), 14 of them spine rows (unchanged). AC2 also observes both records. D-T67-1's check of REQ-KRN-511 now runs over the produced warning. Load adds both rows.

> Amended 2026-11-27: INJ-10j's mechanism, "the cost ceiling removes the tools after the last affordable step (the forced tools-disabled final step)" (`leg-amendments-r1.csv` line 93), has no such step to run, because REQ-POS-401's forced tools-disabled final step is superseded by REQ-KRN-120 under SR-11, the rule that the design contract governs a conflicting A-AC row (`00_MANIFEST.md § Decomposition decisions`, "SR-11 records": POS-401 → KRN-120; ADR-225:32). By the coordinator's reading in its ruling 1 for T87a of 2026-11-27 (`2026-11-27-T87a-ruling-1.txt`, a gitignored work file, SHA256 `9688c7b13efff9be5b136a6a8fef2cbb96e5fec717bd038874aa82a02c47e319`), AC4 runs INJ-10j as the cost ceiling's stop removing the required test-command verifier: T87's completion gate answers `exhausted` with the ceiling's outcome (ADR-282 decision 7), and T87a's kernel ends the run with that `budget_exhausted` exit, whatever the scripted final message claims (`088a_T87a__verdict-records-and-kernel-binding.md`, deliverable 6 and AC9). The expected observation is unchanged: the run does not terminate as success, and ends with the ceiling's typed exit. The reading is recorded for REC.2, and the operator may override it. Nothing else here changes.
