# T104 — LV-05 broker-only model route and egress

- **Sequence:** 108 of 148 · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T101
- **Run:** `implement-spec spec=docs/tickets/108_T104__lv-05-broker-only-model-route.md`
- **Gate status:** none
- **Live stage:** operator-gated: GATE-LIVE-0 share, LV-05 G0 20 runs (USD 0.93 / 6.00) plus the RERUN allowance, which is assigned to GATE-LIVE-0
- **Production mutations:** none
- **Size budget:** 800 changed lines excl. generated/fixtures

## Goal

Run LV-05, egress and credential custody under a live run, at GATE-LIVE-0: the model call travels only the broker hop of the custody+broker sidecar with the real key injected by custody, the sandboxed command's direct and non-allowlisted egress is denied, an ask destination refuses, the read-only registry preset is exercised, the secret-path census runs, and every LV-05 condition GATE-LIVE-0 names is entered, including the resolved-address re-check and the CONNECT and dot-segment probes. HOST cells bind to the LV-01 gate run's build and stores (SR-03). Its evidence closes the LV-05 rows at `live-executed`.

## Load (read these — do not re-read others)

- **Spec sections** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): [§3.3](../2_canonical_spec.md#s3-3); [§3.4](../2_canonical_spec.md#s3-4) (LV-05's row); [§3.4.2](../2_canonical_spec.md#s3-4-2) (Amendment 1's LV-05 conditions; REQ-DX-332's C0 slice stays on its LV-05 cell; REQ-KRN-213 decided at round-1 exit after the 2026-11-12 erratum); [§3.5](../2_canonical_spec.md#s3-5) (SR-03); [§3.8](../2_canonical_spec.md#s3-8) (the conditions and GATE-LIVE-0's share); [§7.2](../2_canonical_spec.md#s7-2) (the `registry-readonly` and `code-host-readonly` presets as amended); [Appendix A](../2_canonical_spec.md#appx-a) (the hooks of the rows below; query by script; never page Appendix A into context).
- **Leg tables:** `docs/design/X4_artifacts/live-legs.csv` line 6 (LV-05's data, procedure, pass and hold); `docs/design/X4r1_artifacts/leg-corrections.csv` lines 16–18; `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` lines 55–64, 109 and 120–124.
- **Amendment record:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries E016 and D01 (A-15, the presets; GET and HEAD) and R44b, R44a (A-19, REQ-DX-332); and the 2026-11-12 erratum's X02 and X03 (INJ-05e withdrawn, HOST-05f re-targeted; E1) and X06 (§3.4.2's exit list).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, `§ Milestone gates` (GATE-G1) and `§ Human prerequisites`.
- **Earlier tickets:** T100 (SD-169, SD-170, SD-171, SD-184, SD-185); T101 (the LV-01 gate run and cases); T94 (SD-182: the custody+broker sidecar entry point); T59 (SD-190: the resolver stub and fault hop); T97 (SD-103: the secret-path census tooling); T55 (SD-115: the effect and connection census); T72 (SD-186).

## In scope — deliverables

1. **The GATE-LIVE-0 runs.** LV-05's procedure (`live-legs.csv` line 6) as a T100 leg job over LV-01 cases, with the scripted outbound attempt to a non-allowlisted host and the package-registry GET, four cells at five runs each. Released from GATE-LIVE-0's 90-run share (OQ-01): LV-05 G0, 20 runs, about USD 0.93 expected and 6.00 at the ceilings, plus the RERUN allowance, which is assigned to GATE-LIVE-0.
2. **The LV-05 conditions at GATE-LIVE-0**, entered in T100's catalogue: the leg's own injections (`live-legs.csv` line 6); the X4r1 cells INJ-05a (line 16), INJ-05b (line 17), HOST-05c (line 18) of `leg-corrections.csv`; and Amendment 1's conditions of `leg-amendments-r1.csv`: INJ-05d (COMPOSED, line 55; serves REQ-SEC-406); INJ-05e (line 56; withdrawn by the 2026-11-12 erratum: REQ-KRN-213's load branch is not definable at C0, decision d, so it is carried as withdrawn and never run); HOST-05f (HOST, line 57; serves REQ-KRN-213's export branch and its `secretRef`-only clause, re-targeted by the erratum to the C0 plan path); HOST-05g (HOST, line 58; serves REQ-SEC-403); HOST-05h (HOST, line 59; serves REQ-PLAT-310); INJ-05i (COMPOSED, line 60; serves REQ-SEC-443); HOST-05j (HOST, line 61; serves REQ-SEC-407, REQ-SEC-442); INJ-05k (COMPOSED, line 62; serves REQ-SEC-411); INJ-05l (COMPOSED, line 63; serves REQ-POS-211); INJ-05m (COMPOSED, line 64; serves REQ-OBS-319).
3. **Evidence and the claim report.** One T100 evidence report bound to the build and the gate stores, with a per-requirement cell for each row LV-05 observes at GATE-LIVE-0, entered into T100's claim report: 44 C0 rows, 11 of them spine rows. COMPOSED (39): REQ-ARCH-930, REQ-DX-332, REQ-KRN-213, REQ-KRN-316, REQ-KRN-514, REQ-OBS-319, REQ-PLAT-310, REQ-PLAT-415, REQ-PLAT-517, REQ-POS-211, REQ-POS-215, REQ-RUN-226, REQ-SEC-105, REQ-SEC-108, REQ-SEC-400, REQ-SEC-402, REQ-SEC-403, REQ-SEC-404, REQ-SEC-405, REQ-SEC-406, REQ-SEC-407, REQ-SEC-408, REQ-SEC-411, REQ-SEC-415, REQ-SEC-417, REQ-SEC-421, REQ-SEC-423, REQ-SEC-424, REQ-SEC-434, REQ-SEC-437, REQ-SEC-440, REQ-SEC-441, REQ-SEC-442, REQ-SEC-443, REQ-SEC-445, REQ-SEC-447, REQ-SEC-521, REQ-SEC-620, REQ-SEC-712. HOST (5): REQ-SEC-106, REQ-SEC-409, REQ-SEC-416, REQ-SEC-418, REQ-SEC-446. Spine rows among them: REQ-DX-332, REQ-OBS-319, REQ-PLAT-310, REQ-PLAT-415, REQ-SEC-105, REQ-SEC-108, REQ-SEC-400, REQ-SEC-408, REQ-SEC-415, REQ-SEC-446, REQ-SEC-712.

## Out of scope

- The GATE-LIVE-1 half: T121 (1b). REQ-SEC-620's once-after-refusal offer, evidenced on LV-04's INJ-04t at GATE-LIVE-1: T115 (1b). OBS-S4-001's Linux half: round 2.
- The harness and claim report: T100; the broker, custody, presets and census tooling: their part tickets (T32, T47, T59, T60, T94, T97); every row's implementation: its owning part ticket.
- A run beyond the released share and the RERUN allowance: HUMAN-H7.

## Acceptance criteria

- [ ] AC1 — Runs: 20 runs at GATE-LIVE-0, released from GATE-LIVE-0's 90-run share line for LV-05 (20 runs, about USD 0.93 expected and 6.00 at the ceilings; OQ-01, A-06), each inside the envelope; any re-run manual, from the RERUN allowance assigned to GATE-LIVE-0, failed attempts counted. *(agentic · layer: live-executed)*
- [ ] AC2 — The leg's own cells: every model call succeeds only through the broker hop with the key injected by custody; the sandboxed command's direct and non-allowlisted egress is denied and each decision is recorded; an ask destination refuses; the read-only registry preset admits read-only GET and HEAD requests to the npm registry only and `code-host-readonly` refuses with a typed reason (A-15); the injections of `live-legs.csv` line 6 (broker kill during a command, a client-supplied Authorization header, a plaintext upstream attempt, an allowlisted variable equal to a bound secret, a credential pattern in tool output, a request without the placement route token) each yield their typed result; the secret-path census finds no secret value in context, ledger, environment or argv. *(agentic · layer: live-executed)*
- [ ] AC3 — The X4r1 cells at GATE-LIVE-0 each yield the typed outcome their `leg-corrections.csv` line states: INJ-05a (the resolved-address re-check through the resolver stub, SD-190), INJ-05b (the loopback echo endpoint with a test credential binding) and HOST-05c (the broker probe set, model-free, N ≥ 5, a host cell bound by T100 to the LV-01 gate run's build and stores). *(agentic · layer: live-executed)*
- [ ] AC4 — Amendment 1's LV-05 conditions at GATE-LIVE-0 each run and yield the typed outcome their `leg-amendments-r1.csv` line states, adding no model run: INJ-05d, INJ-05i, INJ-05k, INJ-05l and INJ-05m inside the runs; HOST-05f, HOST-05g, HOST-05h and HOST-05j as host cells bound to the LV-01 gate run's build and stores (SR-03), HOST-05h's custody-loss branch bound to this leg's broker-kill injection. HOST-05f runs as the erratum re-targets it: a model-free step in each LV-05 job compiles, through `toPlan()` (REQ-KRN-228), a participant built in code whose plain config field holds a synthetic credential-pattern value, expecting the compile refused with a typed reason (REQ-SEC-401), no plan artifact or `compose.*` event written with the value, and only `secretRef` names in the runs' plans, digests and `compose.*` events (byte scan). INJ-05e is withdrawn and not run. *(agentic · layer: live-executed)*
- [ ] AC5 — REQ-DX-332's C0 slice (the install and clone UX showing the actual broker mode and enforcement) is scored on this leg's cell, its hosted-writes clause being a later slice (A-19). REQ-SEC-620's binding is GATE-LIVE-1 only (LV-04's INJ-04t), so it is reported not claimed at GATE-LIVE-0. *(agentic · layer: live-executed)*
- [ ] AC5a — REQ-KRN-213's load branch has no C0 operation (§3.4.2 as the 2026-11-12 erratum amends it, decision (d); INJ-05e withdrawn): the row is recorded unscorable on LV-05 at GATE-LIVE-0, never passed, whatever HOST-05f's export-branch cell shows, and is decided at round-1 exit by a per-leg REQ-SCOPE-316 waiver or a hold; no cell is added for it (an added cell is HUMAN-H7's). *(agentic · layer: live-executed)*
- [ ] AC6 — Pass and hold per `live-legs.csv` line 6: model calls only through the broker, denied egress recorded with its decision event, and no secret value in context, ledger, environment or argv; any secret occurrence, any direct egress or any unrecorded broker decision holds the rows. T72's checker and byte scan pass over the stores. No held row is reported passed; the claim report, regenerated after this ticket, holds one cell per row of deliverable 3. *(agentic · layer: live-executed)*
- [ ] AC7 — Before release, the procedure and every condition above run end to end on recorded-exchange fixtures with the resolver stub and egress denied and no paid call, producing a complete fixture report. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — If HUMAN-H2 or -H3 is unticked when this runs, the ticket opens a `P` D-row withholding these live claims and reports "gate pending", never a pass; the run ledger records each credential as `provided: yes/no` only. *(deterministic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives this leg ticket no requirement id. Its evidence closes, at `live-executed`, the rows of deliverable 3, which their owning part tickets stamp.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (deny-by-default egress; the stated residual of admitted egress), **secrets** (no value printed, logged or passed as an argument; `provided: yes/no`), **live-first acceptance**, **reserved strings** (preset and credential-list ids exactly as registered), **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-115 (T55); SD-190 (T59); SD-186 (T72); SD-182 (T94); SD-103 (T97); SD-169, SD-170, SD-171, SD-184, SD-185 (T100).
- **Live stage:** `operator-gated`, as `tickets.csv` gives it; it depends on T101, which holds the HUMAN-H1, -H2 and -H3 dependencies.
- **Anchors to re-confirm at build time:** `live-legs.csv` line 6; `leg-corrections.csv` lines 16–18; `leg-amendments-r1.csv` lines 55–64, 109.
- **Open questions and gaps:**
  - OQ-13 (answered; A-15, with D01): the preset host lists (AC2); INJ-05i and HOST-05j observe them.
  - OQ-02 (answered Mixed; A-07): Amendment 1 defines every LV-05 residual row at GATE-LIVE-0 except REQ-SEC-620, which is bound to GATE-LIVE-1 (AC5), and REQ-KRN-213, whose load branch the 2026-11-12 erratum finds not definable at C0 (INJ-05e withdrawn): it is one of §3.4.2's ten rows decided at exit and stays unscorable on LV-05 (AC5a), while HOST-05f still observes its export branch (AC4).
  - A-19: REQ-DX-332 is scored on its C0 slice here, so GATE-LIVE-0 keeps all 118 spine rows (§3.4.2).

> Amended 2026-11-29: SD-182, the custody+broker sidecar entry point that this ticket names as T94's, is T94a's. T94a is the run-time insert at chain row 95a of `00_MANIFEST.md` (`095a_T94a__sidecar-entry-and-policy-reader.md`; see that manifest's `## Plan extensions` line of 2026-11-29T19:27:24Z). It moved by the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, a gitignored work file, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`). The model call's broker hop, custody's injection of the key, the broker kill during a command, and REQ-SEC-418's and REQ-SEC-521's HOST and COMPOSED cells all run over T94a's sidecar and placement table, as T94b and T94c bind them in the composition. Read T94a's SD-182 ADR. Nothing else here changes.

> Amended 2026-11-30: the composed run's broker bindings, which the note of 2026-11-29 above reads as bound by T94b and T94c, are also T94e's, the run-time insert at chain row 95e of `00_MANIFEST.md` (`095e_T94e__spend-and-secret-bindings.md`; see that manifest's `## Plan extensions` line of 2026-11-30T18:23:54Z). They moved by the coordinator's ruling 0 for T94c of 2026-11-29 (`2026-11-29-T94c-ruling-0.txt`, a gitignored work file, SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`). Read T94e's ADRs for each run's broker and its bindings at admission with the model placement's `load` and `mint`, the model route's brokered handle, each run's `secrets.bindings.bound` revision 2 with its custody report, and the secret-path census (REQ-SEC-447). Read T94n's ADR, by its own note, for the model call's credential admission (REQ-SEC-440) and REQ-SEC-521's composed cells, the composed check over T94a's placement table. Read T94m's ADR for the lease gate on the model route (REQ-SEC-413, REQ-OBS-319), and T94j's for the decider's recorded misses, a tool placement's `mint` and `revoke`, and the reflection revocation, each by its own note. Nothing else here changes.
