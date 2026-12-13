# T106 — LV-11 local-runner pipeline

- **Sequence:** 110 of 148 · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T81, T102, T103, T104, T105
- **Run:** `implement-spec spec=docs/tickets/110_T106__lv-11-local-runner-pipeline.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 900 changed lines excl. generated/fixtures

## Goal

Run LV-11, the real build pipeline over the real artifacts, at GATE-LIVE-0 on the operator's local runner (never hosted CI): the package-graph census with its injected-violation mutants, the API reports, the dependency floor and Q-47 exception audit, licence admission, the confidentiality and secret sweeps (including REQ-ARCH-1504's location-only check), spikes excluded, the composition census with its missing-binder mutant, the generated-artifact drift checks, the NFT benchmark tickets, CI-11a over every C0 conformance kit and suite and CI-11b's seam and binder census. Every check runs over the exact build and stores of the LV-01 gate run (SR-03). It is model-free and adds no run to GATE-LIVE-0's share. Its evidence closes the LV-11 CI rows at GATE-LIVE-0.

## Load (read these — do not re-read others)

- **Spec sections** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): [§3.3](../2_canonical_spec.md#s3-3); [§3.4](../2_canonical_spec.md#s3-4) (LV-11's row, the sweeps and NFT tickets it names); [§3.5](../2_canonical_spec.md#s3-5) (SR-03: CI rows over the composed build's artifacts); [§3.8](../2_canonical_spec.md#s3-8) (GATE-LIVE-0's share, to which LV-11 adds nothing); [§2.4](../2_canonical_spec.md#s2-4) (the AdoptionGraph invariants and the injected-violation gate); [Appendix A](../2_canonical_spec.md#appx-a) (the hooks of the rows below; query by script; never page Appendix A into context).
- **Leg tables:** `docs/design/X4_artifacts/live-legs.csv` line 12 (LV-11's data, procedure, pass and hold); `docs/design/X4r1_artifacts/leg-corrections.csv` lines 30–31.
- **Hand-off:** [§4.5](../decomposition-prompt.md#inv-confidentiality) (the local sweep, `CONF_TERMS`, and the REQ-ARCH-1504 exemptions) and [§4.7](../decomposition-prompt.md#inv-secrets) (the secret sweep).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules` and `§ Milestone gates` (GATE-G1).
- **Earlier tickets:** T1 (SD-002, SD-173: the LV-11 entry point, check registry, check-result record and location-only findings); T4 (SD-007, SD-008, SD-009: the term-list loading contract, the REQ-ARCH-1504 exemption list and the secret scan); T6 (SD-155, SD-158: API reports and the declaration census); T8 (SD-045, SD-080: graph rules and the suites' devDependency rule); T5 (SD-030: glossary lint); T17 (SD-043); T45 (SD-089: the model kit harness); T55 (SD-115: the effect and connection census); T73 (SD-077: the crash-matrix harness); T72 (SD-186); T100 (SD-169, SD-184, SD-185); T81 (the last kit-owning ticket before this one); T99 (the NFT benchmarks); T101 to T105 (the composed G0 runs whose build and stores these checks bind to).

## In scope — deliverables

1. **The GATE-LIVE-0 pipeline run.** LV-11's procedure (`live-legs.csv` line 12) once at GATE-LIVE-0 through T1's single entry point on the operator's Mac, over the round-1 workspace at its tested commit and the exact build of the LV-01 gate run. Model-free: it adds 0 run-equivalents to GATE-LIVE-0's 90-run share and needs no HUMAN release.
2. **The LV-11 conditions at GATE-LIVE-0**, entered in T100's catalogue: the X4r1 cells CI-11a (line 30), CI-11b (line 31) of `leg-corrections.csv` (every C0 conformance kit and suite over the built packages on Node 24 and 26; the API report and composition census of the `ExecHandle` seam and the slot binders); and the procedure's own checks: the graph census and its injected-violation mutants, API reports, floor and Q-47 exception audit, licence admission, the confidentiality sweep with REQ-ARCH-1504's location-only digest and prefix check, the secret sweep, the spikes exclusion, the composition census with its missing-binder mutant, generated-artifact drift checks and the NFT benchmark tickets.
3. **Evidence and the claim report.** One T100 evidence report whose every check-result record binds to the LV-01 gate run's build and stores (SR-03), with a per-requirement cell for each row LV-11 observes at GATE-LIVE-0, entered into T100's claim report: 131 C0 rows, 20 of them spine rows. CI (131): REQ-ARCH-109, REQ-ARCH-112, REQ-ARCH-113, REQ-ARCH-217, REQ-ARCH-218, REQ-ARCH-225, REQ-ARCH-814, REQ-ARCH-909, REQ-ARCH-913, REQ-ARCH-916, REQ-ARCH-917, REQ-ARCH-920, REQ-ARCH-1105, REQ-ARCH-1110, REQ-ARCH-1400, REQ-ARCH-1504, REQ-DX-100, REQ-DX-101, REQ-DX-102, REQ-DX-103, REQ-DX-104, REQ-DX-105, REQ-DX-106, REQ-DX-108, REQ-DX-109, REQ-DX-113, REQ-DX-120, REQ-DX-121, REQ-DX-122, REQ-DX-123, REQ-DX-132, REQ-DX-143, REQ-DX-144, REQ-DX-146, REQ-DX-153, REQ-DX-160, REQ-DX-161, REQ-DX-162, REQ-DX-163, REQ-DX-164, REQ-DX-167, REQ-DX-250, REQ-DX-251, REQ-DX-253, REQ-DX-309, REQ-DX-328, REQ-DX-330, REQ-DX-510, REQ-DX-511, REQ-DX-513, REQ-KRN-204, REQ-KRN-215, REQ-KRN-221, REQ-KRN-222, REQ-KRN-224, REQ-KRN-227, REQ-KRN-313, REQ-KRN-315, REQ-KRN-329, REQ-KRN-409, REQ-KRN-530, REQ-KRN-539, REQ-OBS-324, REQ-PLAT-100, REQ-PLAT-101, REQ-PLAT-105, REQ-PLAT-112, REQ-PLAT-200, REQ-PLAT-201, REQ-PLAT-202, REQ-PLAT-203, REQ-PLAT-204, REQ-PLAT-206, REQ-PLAT-207, REQ-PLAT-208, REQ-PLAT-210, REQ-PLAT-211, REQ-PLAT-212, REQ-PLAT-213, REQ-PLAT-214, REQ-PLAT-218, REQ-PLAT-219, REQ-PLAT-220, REQ-PLAT-226, REQ-PLAT-227, REQ-PLAT-228, REQ-PLAT-229, REQ-PLAT-232, REQ-PLAT-233, REQ-PLAT-401, REQ-PLAT-402, REQ-PLAT-403, REQ-PLAT-404, REQ-PLAT-405, REQ-PLAT-407, REQ-PLAT-410, REQ-PLAT-411, REQ-PLAT-412, REQ-PLAT-416, REQ-PLAT-424, REQ-PLAT-426, REQ-PLAT-615, REQ-POS-100, REQ-POS-101, REQ-POS-219, REQ-POS-308, REQ-POS-325, REQ-POS-521, REQ-POS-1305, REQ-POS-1308, REQ-RUN-106, REQ-RUN-207, REQ-RUN-209, REQ-RUN-211, REQ-RUN-249, REQ-RUN-311, REQ-RUN-343, REQ-RUN-603, REQ-SCOPE-102, REQ-SCOPE-103, REQ-SCOPE-106, REQ-SCOPE-107, REQ-SCOPE-301, REQ-SCOPE-304, REQ-SCOPE-312, REQ-SEC-209, REQ-SEC-308, REQ-SEC-329, REQ-SEC-401, REQ-SEC-500, REQ-SEC-601. Spine rows among them: REQ-ARCH-1105, REQ-DX-309, REQ-DX-328, REQ-DX-330, REQ-DX-510, REQ-DX-511, REQ-DX-513, REQ-KRN-221, REQ-OBS-324, REQ-PLAT-100, REQ-PLAT-101, REQ-PLAT-105, REQ-PLAT-112, REQ-PLAT-203, REQ-PLAT-401, REQ-PLAT-412, REQ-PLAT-615, REQ-SCOPE-102, REQ-SCOPE-103, REQ-SEC-308. It also records the LV-11 cell of REQ-ARCH-1500, whose first hook is LV-04 at GATE-LIVE-1.

## Out of scope

- The GATE-LIVE-1 run: T121 (1b). Hosted CI of any sweep: never (REQ-SCOPE-103).
- The checks, kits and benchmarks themselves: their owning tickets (T1, T4, T6, T8, T14 to T16, T26, T99 and each kit owner). The harness and claim report: T100.
- Opening, hashing or printing the term list: never (hand-off §4.5 items 3 and 4).

## Acceptance criteria

- [ ] AC1 — The run: LV-11 runs once at GATE-LIVE-0 on the operator's local runner through T1's entry point, model-free, adding 0 run-equivalents to GATE-LIVE-0's 90-run share; no hosted-CI job runs any sweep; the run record names the tested commit and the LV-01 gate run's build digest. *(agentic · layer: live-executed)*
- [ ] AC2 — CI-11a (`leg-corrections.csv` line 30): every C0 conformance kit and suite runs over the built packages on Node 24 and 26 and passes; no S6 stage runs in this model-free pipeline, since S6 stages are evidenced by their own legs (T101, T107); CI-11b (line 31): the API report and composition census of the `ExecHandle` seam and the slot binders pass. *(agentic · layer: live-executed)*
- [ ] AC3 — Every mutant is rejected: each injected package-graph violation and the missing-binder mutant fail their checks on the real artifacts, and the unmutated build passes. *(agentic · layer: live-executed)*
- [ ] AC4 — The floor and Q-47 exception audit, licence admission, API reports and drift checks pass on the real artifacts; the spikes exclusion finds no import of `spikes/`. *(agentic · layer: live-executed)*
- [ ] AC5 — The confidentiality sweep runs with `CONF_TERMS` set to the primary checkout's term list and fails closed on a missing or empty list; REQ-ARCH-1504's check finds the current term list's digest and its prefixes of 8 or more hex characters in no tracked file outside the exempt path and locations; findings are reported by location only; the context never opens the list. The secret sweep reports 0 hits, credentials `provided: yes/no`. *(agentic · layer: live-executed)*
- [ ] AC6 — The NFT benchmark tickets named in §3.4 run on macOS with T20's timing record and report each target as met or a held performance claim, never a pass on a miss. *(agentic · layer: live-executed)*
- [ ] AC7 — Pass and hold per `live-legs.csv` line 12: every check passes on the real built artifacts and every mutant is rejected; any check that cannot run on the real artifacts holds its rows. Each CI cell binds to the LV-01 gate run's build and stores (SR-03; T100's SD-185); the claim report, regenerated after this ticket, holds one cell per row of deliverable 3, with no row reported that this run did not check. *(agentic · layer: live-executed)*
- [ ] AC8 — REQ-ARCH-1500's second hook, the LV-11 CI presence negatives (TTY, keystroke and peer-flag), runs in this pipeline and its cell is recorded as partial evidence; the row's composed half is LV-04's INJ-04f at GATE-LIVE-1 (T115), so the row itself is not claimed at GATE-LIVE-0 (the binding T31's AC8 names). *(agentic · layer: live-executed)*
- [ ] AC9 — Before the gate run, the whole pipeline runs on the operator's runner against a recorded fixture build and reports each check's result, so a failing check is fixed before the gate. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives this leg ticket no requirement id. Its evidence closes, at GATE-LIVE-0, the CI rows of deliverable 3, which their owning tickets stamp.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the normative graph and its injected-violation gate; the composition census), **confidentiality** (the local sweep only, location-only findings, no term-list digest recorded), **spikes are throwaway**, **secrets**, **live-first acceptance** (CI rows bind to the composed build), **out of scope** (no hosted-CI confidentiality sweep), **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none.
- **Shared decisions consumed:** SD-001, SD-002, SD-004, SD-173 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-007, SD-008, SD-009 (T4); SD-030 (T5); SD-155, SD-158 (T6); SD-045, SD-080 (T8); SD-015 (T16); SD-043 (T17); SD-089 (T45); SD-115 (T55); SD-186 (T72); SD-077 (T73); SD-169, SD-184, SD-185 (T100).
- **Live stage:** `offline-only`, as `tickets.csv` gives it: the leg makes no model call and no runner push, so it waits on no HUMAN row. Its cells still reach `live-executed` as the real pipeline over the gate run's artifacts (REQ-SCOPE-300 as revised).
- **Order:** it runs after the composed G0 legs T102 to T105 (and T101, through them), so that every CI cell binds to the gate run's build and stores (plan.md, GATE-G1).
- **Anchors to re-confirm at build time:** `live-legs.csv` line 12; `leg-corrections.csv` lines 30–31; the NFT ticket list in §3.4's LV-11 row.
- **Open questions and gaps:** no residual row and none of §3.4.2's ten rows decided at exit (as the 2026-11-12 erratum amends it) is on LV-11; no open question withholds an AC.

> Amended 2026-11-26: this ticket also depends on T81a, the run-time insert at chain row 82a of `00_MANIFEST.md` (`082a_T81a__instructions-kit-matrix-and-docs-page.md`; see that manifest's `## Plan extensions` line of 2026-11-26T06:58:49Z). By the coordinator's ruling 1 for T81 of 2026-11-25 (`2026-11-25-T81-ruling-1.txt`, a gitignored work file, SHA256 `ea5cc14112795f169d8f070056bffe60b02d0d72c96c8cf0abb05989fda1da13`), the `instructions` conformance kit moved from T81 to T81a. So § Load's "T81 (the last kit-owning ticket before this one)" names T81a for the `instructions` kit, which T81a lands over T81's case modules, and CI-11a's run of every C0 conformance kit (deliverable 2, AC2) includes that kit as T81a lands it. REQ-KRN-700's CI-11a leg is GATE-LIVE-1's (T121), not this gate's. Nothing else here changes.

> Amended 2026-12-12: where AC6 runs "the NFT benchmark tickets named in §3.4" on macOS, NFT-1's benchmark is T99a's driver, the run-time insert at chain row 100b of `00_MANIFEST.md`, after FIX.5 (`100b_T99a__nft1-driver-and-caps.md`; see that manifest's `## Plan extensions` line of 2026-12-12T22:33:10Z; ADR-389), by the coordinator's ruling 1 for T99 of 2026-12-12 (`2026-12-12-T99-ruling-1.txt`, a gitignored work file, SHA256 `56091413991247fceb438983b6c54f5af4f8461174ccd42dbc1bc70fba7410e0`): `packages/reference-agent/test/nft1.test.ts`, run alone by its `COMMAND`, writes T20's record, and T99a's `nft-lines.ts` judges it through T99's `judgeNft` and `checkNftReport` (ADR-387). REQ-ARCH-909's leg row is D-T99-1. NFT-2's stays D-T72-2. NFT-3 and NFT-4 are T99b's, which takes its own note at its insert. Nothing else here changes.

> Amended 2026-12-13: where AC6 runs "the NFT benchmark tickets named in §3.4" on macOS, NFT-3's and NFT-4's benchmark is T99b's driver, the run-time insert at chain row 100c of `00_MANIFEST.md`, after T99a (`100c_T99b__cold-start-and-memory.md`; see that manifest's `## Plan extensions` line of 2026-12-13T00:19:51Z; ADR-390), by the coordinator's ruling 1 for T99 of 2026-12-12 (`2026-12-12-T99-ruling-1.txt`, a gitignored work file, SHA256 `56091413991247fceb438983b6c54f5af4f8461174ccd42dbc1bc70fba7410e0`): `packages/reference-agent/test/nft34.test.ts`, run alone by its `COMMAND` over the packed box. Nothing else here changes.
