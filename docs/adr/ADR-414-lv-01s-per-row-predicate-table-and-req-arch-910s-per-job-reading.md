# ADR-414: LV-01's per-row predicate table, and REQ-ARCH-910's per-job reading

- **Status:** Accepted
- **Date:** 2026-12-22
- **Ticket:** T101f
- **Requirement ids:** none stamped (the contract: `req-index.csv` gives this insert none). The rows these predicates read close at `live-executed` only in T101e's paid runs.
- **Spec:** §3.4.1 (the hold rule; :930, REQ-ARCH-1301; :939), the §9 statements of LV-01's 32 spine rows and of the 27 shared rows, their Appendix A hooks, and NFT-3 and NFT-4 (:4872) under REQ-ARCH-910. No spec, schema, `contracts`, package source, version or lockfile change.
- **Builds on:** ADR-398 (the claim report), ADR-390 (NFT-3's and NFT-4's lines), ADR-395 (the NFT reader), ADR-411 (the rows' cells and claim input) and ADR-413 (the bindings).
- **Consumers:** T101e (it reports each job with `predicates`, and calls `perJobNft` in each job beside T101c's `perJobCells`); T121 (the rows read `not-run` here, at GATE-LIVE-1); GATE-G1's readout; REC.2.
- **Evidence:** `packages/reference-agent/test/legs/lv01-predicates.test.ts` (37 cases) and `test/lv01-scan.test.ts` (T101d's fixture run extended, and one new case). Mutants M1 to M13, each killed on its own assertion, none committed; the run ledger `docs/build/runs/T101f.md` lists them.

## Context

Ruling 2 for T101 (point 5) found that `live-legs.csv` line 2's observable pass is necessary on every LV-01 cell and never sufficient, since Appendix A names only each row's leg and gate. Ruling 3 (points 2 and 3) made the gate's honesty explicit: a `table` row passes only on its whole predicate, a clause the G0 runs do not elicit leaves the row `not-run`, a run that fails the general pass or contradicts the predicate fails the row's cell, and no LV-01 cell lists REQ-ARCH-910. This part builds the table, the cells and REQ-ARCH-910's per-job reading, offline, over T101d's fixture runs. Worker ruling 1 for T101f gave GO at the checkpoint (788 measured), accepted the custody line's form (decision 8) and let the readings below stand.

## Decision

1. **The table** (`LV01_PREDICATES`, `legs/lv01-predicates.ts`) is derived over T101b's `lv01Rows`, never hand-copied. Each entry gives the row's statement (`docs/2_canonical_spec.md:<line>`, from the part tables), its source, what it reads, the observable that meets it, and, where it reads `not-run` at G0, why.
   - **A condition's, seed's or binding's row** reads on the cells T101a to T101d give it. A condition row whose every condition has its part off at G0 (T101a's `NOT_AT_G0`) names that record: REQ-KRN-446, from INJ-01k's MCP half.
   - **A `table` row** reads on its kind-V row's check (`CHECKS`). Its observable is that row's how-to-verify, read from `DEFERRALS.md`.
   - **REQ-ARCH-910** reads `not-run` (decision 7). Every other row reads `not-run`, "no per-row predicate at this gate", re-checked by T121 at GATE-LIVE-1.
2. **The whole row.** Each check splits its how-to-verify into clauses, and each clause names the rows whose statement it bears on.
   - A clause the G0 runs do not elicit is carried with its reason and bars its rows, which go on no cell and read `not-run`, naming it. Examples: a refusal of a forged or absent input, a resume or compaction, a spawn, a stale edit, another definition or profile, or a suite outside the run.
   - A clause whose records the composed run does not write fails the row's cell, so the row holds.
   - Only REQ-OBS-302's reasoning clause (T101's AC7) is outside its check.
3. **`predicateCells`** gives each row one cell per subject run that elicits its clauses (`lv01/<case>/r<n>/<row>`), listing that row alone.
   - **The general pass** is `lv01Report`'s general pass, failed also by an unexpected not-scorable reading. The cell passes only when it holds and every clause bearing on the row holds on that run's records.
   - **A failed general pass** fails every scorable row's cell on that run, whether its clauses are elicited or not.
   - **A run that elicits none of a row's clauses** puts no cell for it on that run, unless another clause contradicts it.
   - **The opt-in input:** `lv01Report` calls `predicateCells` only when given `predicates`, so T101b to T101d's cases are unchanged.
4. **The reuse rule.** The non-spine rows that a cited kind-V row's item names, with no condition, seed or binding, share that row's check. They derive to the contract's 27.
   - Clauses the G0 runs do not elicit leave six of them `not-run`: REQ-KRN-422, -610, REQ-RUN-210, -245 and REQ-SCOPE-320.
   - REQ-POS-705's and REQ-RUN-108's clauses (an output over its threshold, a payload over its kind's cap) have no check at this gate, because no fixture run reaches either. Each reads `not-run`, naming that.
   - The other 121 non-spine rows with no entry read `not-run` (T121).
5. **The composed rows only HOST conditions serve** (ruling 3, point 2) derive to the ruled nine once HOST-01b is left out, since HOST-01b's rows read on its per-run cells with the byte scan in every run (the contract's spine table).
   - With `predicates`, they go on one cell per job report (`lv01/<case>/composed`).
   - T17 requires an attempt on every cell (`validateReport`), so "a cell with no attempt" is a cell whose one attempt reads `not-run` (worker ruling 1, point 3).
   - So each reads `not-run`, or `hold` where T101c's not-scorable HOST-01i cells hold it, and never passes on its HOST cell alone.
6. **The spine's sources:** 5 by condition, 1 by binding, 25 by table over 18 kind-V rows (17 checks), and REQ-ARCH-910 `not-run`.
   - **Can pass at G0:** REQ-EVAL-117, REQ-KRN-207, -427, -618, REQ-OBS-302, -329, REQ-PLAT-303, -413, REQ-RUN-220 and REQ-SEC-708. REQ-PLAT-413 passes only on the macOS backend with the real model adapter, so only at T101e.
   - **Not-run by an unelicited clause:** REQ-DX-303, -305, -307, REQ-EVAL-506, -532, REQ-KRN-505, -600, -612, -632, REQ-OBS-305, -328, REQ-PLAT-300, -323, -408 and REQ-SEC-202.
   - **The readings that stand** (worker ruling 1, point 3):
     - **REQ-KRN-232** holds on every composed run. Such a run commits no `compose.plan.resolved` or `compose.component.placed`, because it assembles with no sinks (ADR-402 decision 9).
     - **REQ-PLAT-300 and REQ-PLAT-323:** the start takes a `heniochos/deployment@1` profile through `LiveCoreComposition.start`, but no record names it, and no G0 start takes a refused profile.
     - **REQ-KRN-505:** the run records the cache boundaries, never the markers the dialect places.
     - **REQ-SEC-239:** "each decision" is read over the effect gate's decisions. A model request's decision is the broker's secret-use decision, whose records carry no integrity facts.
     - **D-T91-1's scoring run:** its first effect is the verifier's, after its sandbox session, and its correlate keys are on its header.
7. **REQ-ARCH-910's per-job reading** (`perJobNft`, `perJobReport`, `writeNft`). It starts one new composition over the job's store in T101c's HOST form, reads its start to ready on T20's injected `TimingClock`, and reads its new custody sidecar's RSS (the sidecar's own process, by `/bin/ps`) on at least five turns.
   - **The report** is T99b's committed report with this host's NFT-3 and NFT-4 lines replaced, under cells of their own (`….lv01-<case>`), so `latestMeasured` keeps T99b's lines.
   - **The lines not measured as defined** are written not-run (`skipped`) through `judgeNft`, never judged:
     - NFT-3's cold start (`not-a-cold-start`), quoting the ready time;
     - NFT-4's idle kernel line (`kernel-shares-the-test-worker`);
     - NFT-4's 200-step line (`no-200-step-run-at-g0`).
   - **The report must pass `checkNftReport`.** It carries `NFT_STATEMENT` (no public performance claim), and a miss holds the line and its claim.
   - **No LV-01 cell lists REQ-ARCH-910**, so it reads `not-run` ("no cell at this gate"). An `nft-` cell listing it would read T99b's met cold-start p99 line and pass it; AC5's case shows that, and holds the row against it.
8. **Custody's NFT-4 line** is written in T99's line form, with its verdict computed as `nft4Verdict` computes it, not through `judgeNft`, since `judgeNft` judges timing conditions only (ADR-390 decision 5; worker ruling 1, point 2). With fewer than five samples of one new sidecar, the line reads not-run `custody-samples-insufficient`.

## Consequences

- **In T101d's fixture run, extended,** the regenerated claim report reads the spine as 13 pass, 1 hold and 18 not-run.
  - **The 13 passes:** the four condition rows and the nine table rows of decision 6, less REQ-PLAT-413, which holds on the fake backend.
  - **The 220 LV-01 rows** read 47 pass, 6 hold (HOST-01i's three, INJ-01u's seam finding, REQ-KRN-232 and REQ-PLAT-413), 7 not-claimed-at-this-gate, 1 expected-not-scorable and 159 not-run. All 956 rows read 47 pass, 28 hold, 358 not-claimed-at-this-gate, 1 expected-not-scorable and 522 not-run.
  - The fixture's readings are claims at `fixture-verified`. The rows close at `live-executed` only in T101e's paid runs, and GATE-G1's readout states each `not-run` row.
- **A substantial share of the spine reads `not-run` at GATE-LIVE-0.** This is the gate's honest reading under rulings 2 and 3 for T101, recorded for the operator's GATE-G1 disposition. T121 re-checks with all cases.
- **Two landed files gain an input and a case, and no landed assertion changes:** `legs/lv01-evidence.ts` (`Lv01ReportInput.predicates`) and `test/lv01-scan.test.ts`.
- **The per-job NFT report** is written where T101e names it. If it is committed under `docs/build/reports/`, its custody line is a measured line of its own cell, and `latestMeasured` reads it only by that cell.

## Alternatives considered

- **Passing a table row on the clauses its runs show:** rejected by ruling 3, point 3. A row with an unelicited clause would pass on a partial predicate.
- **Hand-copying each row's statement line and observable:** rejected. The contract has the table generated from its sources.
- **Judging custody's resident set through `judgeNft`:** rejected (decision 8). Memory in a timing record's milliseconds would misstate its unit.
- **Measuring NFT-4's idle kernel line in the job:** rejected. The kernel shares the vitest worker's process with the harness.
- **Building checks for REQ-POS-705's and REQ-RUN-108's thresholds on a scripted large output:** deferred. It needs a new scripted condition, which is out of this part's scope, and it is left to T121.

## Revisit trigger

- The composed run assembles with sinks, so it commits compose's lifecycle (REQ-KRN-232), or records its deployment profile (REQ-PLAT-300, -323) or its cache markers (REQ-KRN-505).
- A gate case or condition elicits a clause recorded here as unelicited.
- `judgeNft` or `checkNftReport` gains a memory judgement (ADR-390's trigger).
- T121 builds predicates for the non-spine rows that read `not-run` here.
