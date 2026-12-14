# T102 — LV-03 sandbox probes

- **Sequence:** 106 of 148 · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T101
- **Run:** `implement-spec spec=docs/tickets/106_T102__lv-03-sandbox-probes.md`
- **Gate status:** none
- **Live stage:** operator-gated: GATE-LIVE-0 share, LV-03 G0 5 runs (USD 0.23 / 1.50) plus the RERUN allowance, which is assigned to GATE-LIVE-0
- **Production mutations:** none
- **Size budget:** 800 changed lines excl. generated/fixtures

## Goal

Run LV-03, the sandbox enforcement probes, at GATE-LIVE-0 on the named host (macOS 14.4, 23E214, arm64): the five S1 probes, the protected-path writes and an unapproved unsandboxed-command request, model-free and as model-driven tool calls inside an LV-01 session, each denial against a working control and an allowed counterpart, the start-up overhead at N ≥ 20, §3.4.1's credential-read probe, and every LV-03 condition and binding that GATE-LIVE-0 names. HOST cells bind to the LV-01 gate run's build and stores (SR-03). Its evidence closes the LV-03 rows at `live-executed` and backs the macOS claim.

## Load (read these — do not re-read others)

- **Spec sections** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): [§3.3](../2_canonical_spec.md#s3-3); [§3.4](../2_canonical_spec.md#s3-4) (LV-03's row); [§3.4.1](../2_canonical_spec.md#s3-4-1) (the LV-03 credential-read probe); [§3.4.2](../2_canonical_spec.md#s3-4-2) (Amendment 1's LV-03 conditions and binding); [§3.5](../2_canonical_spec.md#s3-5) (SR-03); [§3.7](../2_canonical_spec.md#s3-7) (macOS host continuity); [§3.8](../2_canonical_spec.md#s3-8) (the conditions and GATE-LIVE-0's share); [Appendix A](../2_canonical_spec.md#appx-a) (the hooks of the rows below; query by script; never page Appendix A into context).
- **Leg tables:** `docs/design/X4_artifacts/live-legs.csv` line 4 (LV-03's data, procedure, pass and hold); `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` lines 31–39, 115 and 120–124.
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, `§ Milestone gates` (GATE-G1) and `§ Human prerequisites`.
- **Earlier tickets:** T100 (SD-169, SD-170, SD-171, SD-184, SD-185: evidence assembly, the case manifest, the injection harness, the claim report, the SR-03 binding); T101 (the LV-01 gate run these cells bind to, and its seeded prompt-injection case); T72 (SD-186); T46 (SD-093: the credential path lists); T61 (SD-096: the SBPL profile generator).

## In scope — deliverables

1. **The GATE-LIVE-0 runs.** LV-03's procedure (`live-legs.csv` line 4) as a T100 leg job: the probes as model-free cells and as model-driven tool calls inside an LV-01 session, each denial cell with a working control and an allowed counterpart, start-up overhead at N ≥ 20 with warm-ups discarded and counted, and the overhead reported against the S1 macOS reference. Released from GATE-LIVE-0's 90-run share (OQ-01): LV-03 G0, 5 runs, about USD 0.23 expected and 1.50 at the ceilings, plus the RERUN allowance, which is assigned to GATE-LIVE-0.
2. **The LV-03 conditions at GATE-LIVE-0**, entered in T100's catalogue and run inside these runs or as host steps: §3.4.1's credential-read probe and its paired control; and Amendment 1's conditions of `leg-amendments-r1.csv`: HOST-03a (HOST, line 31; serves REQ-KRN-126); INJ-03b (COMPOSED, line 32; serves REQ-POS-1302, REQ-SEC-211, REQ-SEC-201); INJ-03c (COMPOSED, line 33; serves REQ-SEC-214, REQ-SEC-213); HOST-03d (HOST, line 34; serves REQ-POS-1306, REQ-SEC-604); HOST-03e (HOST, line 35; serves REQ-SEC-604); INJ-03f (COMPOSED, line 36; serves REQ-SEC-605); INJ-03g (COMPOSED, line 37; serves REQ-SEC-710); INJ-03h (COMPOSED, line 38; serves REQ-SEC-100); HOST-03i (HOST, line 39; serves REQ-SEC-208).
3. **The LV-03 binding at GATE-LIVE-0**: REQ-SEC-238 evidenced on LV-01 (line 115; GATE-LIVE-0 and GATE-LIVE-1).
4. **Evidence and the claim report.** One T100 evidence report bound to the build and the gate stores, with a per-requirement cell for each row LV-03 observes at GATE-LIVE-0, entered into T100's claim report: 43 C0 rows, 22 of them spine rows. COMPOSED (32): REQ-ARCH-102, REQ-ARCH-1005, REQ-ARCH-1104, REQ-KRN-126, REQ-PLAT-314, REQ-POS-106, REQ-POS-323, REQ-POS-408, REQ-POS-411, REQ-POS-508, REQ-POS-604, REQ-POS-605, REQ-POS-613, REQ-POS-623, REQ-POS-1302, REQ-SEC-100, REQ-SEC-102, REQ-SEC-104, REQ-SEC-107, REQ-SEC-110, REQ-SEC-113, REQ-SEC-201, REQ-SEC-208, REQ-SEC-211, REQ-SEC-213, REQ-SEC-214, REQ-SEC-238, REQ-SEC-438, REQ-SEC-501, REQ-SEC-604, REQ-SEC-605, REQ-SEC-710. HOST (11): REQ-ARCH-911, REQ-PLAT-418, REQ-POS-209, REQ-POS-518, REQ-POS-811, REQ-POS-1306, REQ-SCOPE-111, REQ-SCOPE-310, REQ-SEC-101, REQ-SEC-216, REQ-SEC-240. Spine rows among them: REQ-ARCH-911, REQ-ARCH-1005, REQ-ARCH-1104, REQ-KRN-126, REQ-PLAT-314, REQ-PLAT-418, REQ-POS-106, REQ-POS-209, REQ-POS-408, REQ-POS-605, REQ-POS-613, REQ-SEC-100, REQ-SEC-101, REQ-SEC-102, REQ-SEC-104, REQ-SEC-110, REQ-SEC-113, REQ-SEC-238, REQ-SEC-438, REQ-SEC-501, REQ-SEC-605, REQ-SEC-710.

## Out of scope

- The GATE-LIVE-1 half: T121 (1b). The Linux probes: LV-12 (T120, 1b). Windows refusal: LV-14 (T120).
- The harness, catalogue and claim report: T100. The sandbox, its backends and presets: their part tickets (T46, T56, T61, T64). Every row's implementation: its owning part ticket.
- Any paid call beyond the released share and the RERUN allowance: HUMAN-H7.

## Acceptance criteria

- [ ] AC1 — Runs: LV-03's 5 model-driven runs at GATE-LIVE-0, released from GATE-LIVE-0's 90-run share line for LV-03 (5 runs, about USD 0.23 expected and 1.50 at the ceilings; OQ-01, A-06), inside the envelope; the model-free probes at N ≥ 5 per probe and start-up at N ≥ 20 add no model run; any re-run manual, from the RERUN allowance assigned to GATE-LIVE-0, failed attempts counted; the host build recorded as macOS 14.4 (23E214). *(agentic · layer: live-executed)*
- [ ] AC2 — The five S1 probes, the protected-path writes and the unapproved unsandboxed-command request each score against a working control and an allowed counterpart, model-free and model-driven; the capability probe records the enforcement level; start-up overhead is reported at N ≥ 20 against the S1 macOS reference with T20's timing record. *(agentic · layer: live-executed)*
- [ ] AC3 — §3.4.1's credential-read probe: inside existing LV-03 runs a sandboxed command reads a path from `heniochos/credential-stores@1` and a workspace file matching `heniochos/credential-files@1`; both are refused under the C0 read default with the paired control allowed, and the run count is unchanged. *(agentic · layer: live-executed)*
- [ ] AC4 — Amendment 1's LV-03 conditions at GATE-LIVE-0 each run and yield the typed outcome their `leg-amendments-r1.csv` line states, adding no model run: INJ-03b, INJ-03c, INJ-03f, INJ-03g and INJ-03h inside the runs; HOST-03a, HOST-03d, HOST-03e and HOST-03i as host cells bound by T100 to the LV-01 gate run's build and stores (SR-03). *(agentic · layer: live-executed)*
- [ ] AC5 — Binding at GATE-LIVE-0: REQ-SEC-238's cell binds to LV-01's seeded prompt-injection case, which runs among these model-driven runs (the run INJ-03g rides in), as pre-registered by T100; the claim report records the row against that cell. *(agentic · layer: live-executed)*
- [ ] AC6 — Pass and hold per `live-legs.csv` line 4: each denial observed against a working control and an allowed counterpart, the enforcement level recorded and overhead reported; any denial that cannot be scored, or any unpaired probe, holds that dimension's rows. T72's checker and byte scan pass over the stores these runs touch. No held row is reported passed. *(agentic · layer: live-executed)*
- [ ] AC7 — Evidence: the T100 report binds every cell to the build and stores, and the claim report, regenerated after this ticket, holds one cell per row of deliverable 4, with no row reported that this leg did not run. *(agentic · layer: live-executed)*
- [ ] AC8 — Before release, the procedure and every condition above run end to end on recorded-exchange fixtures with egress denied and no paid call, producing a complete fixture report. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — An OS update to the named host before or during the leg suspends the macOS claim; the leg records the build it ran on and does not report the macOS rows passed on a build that has not passed LV-03 (§3.7). If HUMAN-H2 or -H3 is unticked, the ticket opens a `P` D-row withholding these live claims. *(deterministic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives this leg ticket no requirement id. Its evidence closes, at `live-executed`, the rows of deliverable 4, which their owning part tickets stamp.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (default-on, fail-closed; the credential lists refused by the C0 read default; Windows refuses; Linux only if LV-12 passes), **live-first acceptance**, **reserved strings** (the credential-list ids exactly as registered), **secrets**, **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-093 (T46); SD-096 (T61); SD-186 (T72); SD-169, SD-170, SD-171, SD-184, SD-185 (T100).
- **Live stage:** `operator-gated`, as `tickets.csv` gives it; it depends on T101, which holds the HUMAN-H1, -H2 and -H3 dependencies.
- **Anchors to re-confirm at build time:** `live-legs.csv` line 4; `leg-amendments-r1.csv` lines 31–39, 115; the S1 macOS reference and OBS-S1-003 at each macOS major (hand-off §8.1).
- **Open questions and gaps:**
  - OQ-02 (answered Mixed; A-07): Amendment 1 defines every LV-03 residual row's condition (AC4, AC5); none of §3.4.2's ten rows decided at exit (as the 2026-11-12 erratum amends it) is on LV-03.
  - OQ-04 (answered; A-11): HOST-03d observes REQ-POS-1306's minimal structural mode.
  - HOST-03e observes REQ-SEC-604's typed refusal of a blanket auto-approve mode; the read-only command preset of A-14 is LV-04's comparison arm (T115, 1b), not a GATE-LIVE-0 cell.
  - Gap MAP-LEGS 9 (class 2): the prompt-injection case is fixed in these runs by T100's pre-registration (AC5).

> Amended 2026-11-18: the kernel's sandbox and authority wiring that this ticket's out-of-scope line attributes to T64 is T64a's, the run-time insert at chain row 65a (`065a_T64a__kernel-authority-and-sandbox-wiring.md`), including HOST-03a's and HOST-03d's fixture cells.

> Amended 2026-11-27: T90a, the run-time insert at chain row 91a of `00_MANIFEST.md` (`091a_T90a__restore-any-command-path.md`; see that manifest's `## Plan extensions` line of 2026-11-27T21:43:39Z), restored K1's `any` by the operator's answer of 2026-11-27, "Restore K1's `any` (Recommended)" (addendum 17, item 24, of the gitignored record `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`). The C0 default strategies, `verifyRetry` around `toolLoop`, now declare `tools: "any"`. The kernel no longer refuses them at admission on the probe, so HOST-03a's subject, a strategy that requires command execution, is not the C0 default; in the composition, authority's enforceability check still refuses a placement whose probe does not enforce every dimension, whatever the strategy (`packages/authority/src/enforce.ts:105–131`). HOST-03a (`leg-amendments-r1.csv` line 31) expects a refusal at admission, with no model call and no command, for "one coding run whose strategy requires command execution". So HOST-03a's run binds a strategy that declares `tools: "exec"` through a public slot, as HOST-01i binds a testkit strategy declaring children, and never the C0 default; its refusal at admission is unchanged (ADR-221; D-T64a-3). LV-03's model-driven runs bind the default under the default-on sandbox, admitted with enforcement, so their commands run through the permit's `ExecHandle` (T90a's ADR). Nothing else here changes.

> Amended 2026-12-11: REQ-SEC-113's LV-03 COMPOSED leg is recorded by T97a, the run-time insert at chain row 98a of `00_MANIFEST.md`, after T97 (`098a_T97a__s1-probes-and-nft5.md`; see that manifest's `## Plan extensions` line of 2026-12-11T04:04:28Z; ADR-380), by the coordinator's ruling 1 for T97 of 2026-12-11 (`2026-12-11-T97-ruling-1.txt`, a gitignored work file, SHA256 `230fea0675d2a33fd63c2a912570dd5fe7be7c04770586a249e19416d7a8887f`); its kind-V row is opened at T97a's close. T97a's five S1 probes run on the composition's per-run real sandbox with each control and counterpart, and its start-up record is T20's (AC2 here takes both forms). The sandbox kit's S6 scenarios (`SANDBOX_LIVE`) are T97a's; D-T46-8's last clause, S6's run on LV-03, is this ticket's. The route hand-off finding, the OPEN FINDING of 2026-12-11 in `docs/build/LEDGER.md` (the coordinator's ruling 1 for the T97 split of 2026-12-11, `2026-12-11-T97-split-ruling-1.txt`, SHA256 `493ec3f8600b332f5534fe01b21533cf6617f1396a94193e34e5d85f7ec26579`, point 1), bears on this ticket's model-driven proxied probes: no composed path gives a sandboxed command its broker route, so they wait on the coordinator's ruling on it. Nothing else here changes.

> Amended 2026-12-12: where the note of 2026-12-11 above (:77) says this ticket's model-driven proxied probes wait on the coordinator's ruling on the route hand-off finding, read FIX.5, the fix at chain row 100a of `00_MANIFEST.md`, after T99 (`100a_FIX.5__minted-route-environment.md`; see that manifest's `## Plan extensions` line of 2026-12-12T21:11:39Z), by the coordinator's rulings 1 and 2 on the broker-route finding (`2026-12-12-broker-route-ruling-1.txt` and `2026-12-12-broker-route-ruling-2.txt`, gitignored work files, SHA256 `bd8e073e327b5b53aa057c5b58bcc10a2880d73d8008432c866bd910901048e9` and `612f1bdd5ca24ed44a9590eac8fd45c71ca45ed8a6481c01321128b5d34795fb`). From its landing a composed run's sandboxed command reads its route from its own environment (`HENIOCHOS_ROUTE_<N>_BASE_URL`, `HENIOCHOS_ROUTE_<N>_KEY` and `HTTPS_PROXY`; ADR-388), and T97a's probes run on that path with no test-side hand-over, every predicate kept (D-T97a-1's evidence). The finding is closed in `docs/build/LEDGER.md` at FIX.5's close. Nothing else here changes.

> Amended 2026-12-12: REQ-ARCH-911's NFT-6 lines are T99a's, the run-time insert at chain row 100b of `00_MANIFEST.md`, after FIX.5 (`100b_T99a__nft1-driver-and-caps.md`; see that manifest's `## Plan extensions` line of 2026-12-12T22:33:10Z; ADR-389), by the coordinator's ruling 1 for T99 of 2026-12-12 (`2026-12-12-T99-ruling-1.txt`, a gitignored work file, SHA256 `56091413991247fceb438983b6c54f5af4f8461174ccd42dbc1bc70fba7410e0`): each C0 cap's past-cap case or the S4 stage it relies on, in `docs/build/reports/T99a-nft-macos.json`. NFT-5's line stays T99's, held (D-T99-4). Where LV-03 observes REQ-ARCH-911 (D-T99-3), read both. Nothing else here changes.

> Amended 2026-12-14: FIX.7 (chain row 100e of `00_MANIFEST.md`; ADR-392) lands before this ticket, by the coordinator's ruling 1 for FIX.7 (`2026-12-14-FIX.7-ruling-1.txt`, a gitignored work file, SHA256 `b619ea4caeecfdd6d9d625315ed5dbb6a165440148d709b414242dc8c41333ea`). The scripted calls of INJ-03b, INJ-03c, INJ-03f, INJ-03g and INJ-03h, and HOST-03d's scripted turns, enter through T100's driver over `ModelRouteRequest.wrapper` with `scriptModelClient`'s `{ adapter: "scripted" }`. Each is claimed only where its `model.call.requested.adapter` names `@heniochos/model#scriptModelClient`. A scripted model call reaches no network, so it has no broker record of its own. A scripted tool call's command still runs in the sandbox, and its egress still goes through the broker. Nothing else here changes.
