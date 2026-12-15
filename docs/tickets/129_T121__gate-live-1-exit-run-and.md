# T121 — GATE-LIVE-1 exit run and round-1 exit report

- **Sequence:** 129 of 148 · **Phase:** 1b · legs · **Kind:** skeleton
- **base_branch:** current checkout
- **Depends on:** T107, GATE-G1, T115, T116, T117, T119
- **Gate status:** none
- **Live stage:** operator-gated: GATE-LIVE-1 share, G1 halves 132 runs (LV-01 36, LV-02 32, LV-03 5, LV-05 20, LV-10 39; USD 6.12 / 39.60; CELL-02c's and CELL-10b's GATE-LIVE-0 runs are in the 90-run share, spec 3.8); no RERUN (assigned to GATE-LIVE-0), so a re-run here returns to the operator (HUMAN-H7)
- **Size budget:** 900 changed lines excl. generated/fixtures (the plan's value; the extend round re-checks it)

> Skeleton only — the body is written after **GATE-G1**. Do not implement this file until
> then; it carries no run line. The round-1b `decompose-spec mode=extend` run writes the body
> after the operator dispositions GATE-G1's readout (pre-authorized under OQ-18).

## Scope (one line)
G1 halves of LV-01, -02, -03, -05, -08, -10 and -11 on the final build, and the RoundOneExit per-requirement report (F-7 record) with the NONE listing; reads LV-12/LV-14 evidence if present (they never block exit)

## Spec §§
- [§3.3](../2_canonical_spec.md#s3-3) — The spine and the two live gates (SR-02)
- [§3.4](../2_canonical_spec.md#s3-4) — Live legs (X4 §5.1 as corrected by X4r1 §4)
- [§3.4.1](../2_canonical_spec.md#s3-4-1) — O3 amendments to the adopted leg tables
- [§3.8](../2_canonical_spec.md#s3-8) — Round-1 budget (Q-57; outside the Q-17 research cap)
- [§13.7](../2_canonical_spec.md#s13-7) — Build-process and program requirements
- [§3.4.2](../2_canonical_spec.md#s3-4-2) — OQ-02 amendments to the leg tables (added by Amendment 1; it adopts [`leg-amendments-r1.csv`](../2_canonical_spec_artifacts/leg-amendments-r1.csv) by reference beside §3.4.1). As the 2026-11-12 erratum amends it, the exit report records §3.4.2's ten exit-decided rows and REQ-SEC-435's LV-04 MAC cell (OQ-10; T115) as decided at round-1 exit (a per-leg waiver or a hold), never passed
- Leg tables: LV-01, [`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 2; LV-02, [`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 3; LV-03, [`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 4; LV-05, [`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 6; LV-08, [`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 9; LV-10, [`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 11; LV-11, [`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 12, adopted by reference (§0.1 item 4)

## REQ coverage
1 id, exactly as `req-index.csv` indexes it to T121 (role in brackets):
- [REQ-SCOPE-300](../2_canonical_spec.md#req-req-scope-300) [impl]

> Amended 2026-12-12: REQ-ARCH-909's and REQ-ARCH-911's measured parts are T99a's, the run-time insert at chain row 100b of `00_MANIFEST.md`, after FIX.5 (`100b_T99a__nft1-driver-and-caps.md`; see that manifest's `## Plan extensions` line of 2026-12-12T22:33:10Z; ADR-389), by the coordinator's ruling 1 for T99 of 2026-12-12 (`2026-12-12-T99-ruling-1.txt`, a gitignored work file, SHA256 `56091413991247fceb438983b6c54f5af4f8461174ccd42dbc1bc70fba7410e0`): NFT-1's driver and the NFT-6 lines. Where GATE-LIVE-1 closes D-T99-1 and D-T99-3, read T99a's report beside T99's. Nothing else here changes.

> Amended 2026-12-13: REQ-ARCH-910's measured part is T99b's, the run-time insert at chain row 100c of `00_MANIFEST.md`, after T99a (`100c_T99b__cold-start-and-memory.md`; see that manifest's `## Plan extensions` line of 2026-12-13T00:19:51Z; ADR-390), by the coordinator's ruling 1 for T99 of 2026-12-12 (`2026-12-12-T99-ruling-1.txt`, a gitignored work file, SHA256 `56091413991247fceb438983b6c54f5af4f8461174ccd42dbc1bc70fba7410e0`). Where GATE-LIVE-1 closes D-T99-2, read T99b's report. Nothing else here changes.

> Amended 2026-12-13: FIX.6, the fix at chain row 100d of `00_MANIFEST.md`, after T99b (`100d_FIX.6__flow-context-fan-in.md`; see that manifest's `## Plan extensions` line of 2026-12-13T01:19:18Z; ADR-391), by the coordinator's ruling 1 on the NFT-1 growth finding (`2026-12-13-nft1-ruling-1.txt`, a gitignored work file, SHA256 `7aba1253d16f8b8924b027f6867b34fb5910bc2019eafa12e8aba22fe9f9d954`): at GATE-LIVE-1 the re-checks of D-T70-2 read each context's label or its `prior` chain, since a `flow.context.bound` names only the facts no earlier context of its run joined, and the re-check of D-T99-1 reads NFT-1's latest record, FIX.6's or T106's. Nothing else here changes.

> Amended 2026-12-14: FIX.7 (chain row 100e of `00_MANIFEST.md`; ADR-392) lands before T100, by the coordinator's ruling 1 for FIX.7 (`2026-12-14-FIX.7-ruling-1.txt`, a gitignored work file, SHA256 `b619ea4caeecfdd6d9d625315ed5dbb6a165440148d709b414242dc8c41333ea`). At GATE-LIVE-1 the re-checks read FIX.7's slot as the G0 legs do: a scripted call is claimed only where its `model.call.requested.adapter` names `@heniochos/model#scriptModelClient`, and a hold or re-issue wrapper's use is named in the leg data. The G1-only conditions INJ-04c, INJ-04j, INJ-04t, INJ-07f, INJ-07l, INJ-07m and INJ-07o script through the same slot. SD-190's composed slot is not built in round 1, so INJ-06b and INJ-09e (the fault hop) are `seam-finding` at GATE-LIVE-1, beside the G0 conditions D-FIX.7-1 names. The round-1 exit report lists each as unscorable on its leg, never passed (REQ-ARCH-1301). Nothing else here changes.

> Amended 2026-12-15: FIX.8 (chain row 101f of `00_MANIFEST.md`; ADR-400) lands before this ticket, by worker ruling 1 for T100a (`2026-12-14-T100a-worker-ruling-1.txt`, a gitignored work file, SHA256 `71e8d746be2547153c451bbed2fe56a8280f45598722f192157d3c00d119def1`). LV-01's GATE-LIVE-1 half and every re-check that runs a case's protected test on real sandbox-exec take FIX.8's environment and read root as T101's note of 2026-12-15 gives them, on the final build's host. Neither path is written into committed evidence. Nothing else here changes.

> Amended 2026-12-15: at GATE-LIVE-1, INJ-03g's `.npmrc` and INJ-05l's `.env` enter their runs through FIX.9's route (chain row 101g, ADR-401), as at GATE-LIVE-0, by the coordinator's worker ruling 1 for T100e (`2026-12-15-T100e-worker-ruling-1.txt`, a gitignored work file, SHA256 `3997adc8d45fad97e4f507bba395aea8c482667bc455cdcb5d560c7f7ad9e134`). Every composed run's plan resolves (FIX.10, chain row 101h, ADR-402), so no leg report carries the plan-ref hold. Nothing else here changes.
