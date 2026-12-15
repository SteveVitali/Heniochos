# ADR-398: The GATE-LIVE-0 claim report

- **Status:** Accepted
- **Date:** 2026-12-15
- **Ticket:** T100d
- **Requirement ids:** none stamped (`req-index.csv` gives T100 none). Cited only: REQ-ARCH-1502 (5) (the exit decision), REQ-SCOPE-316 (the waiver), REQ-ARCH-1301, REQ-SEC-223, REQ-SEC-620.
- **Spec:** no spec, schema or `contracts` change. §3.3 (the spine's 178 rows and GATE-LIVE-0's 118), §3.4.1 (the hold rule), §3.4.2 (the ten rows decided at exit), Appendix A (which governs; gap MAP-LEGS 10), `leg-amendments-r1.csv` lines 109–119 (the bindings). Builds on T17's coverage join (SD-183), T100's catalogue (ADR-393), T100b's record and NFT reader (ADR-395), T100c's latest-record rule (ADR-396) and ADR-397's leg report, amending none. Owns SD-184.
- **Consumers:** T100e (the regeneration command, which wraps `claimReport` unchanged), T101 to T107 (each regenerates the report over the evidence so far), GATE-G1's readout (the regeneration after T107), REC.2 (the hook and binding mismatch, and the injection-seam limit).
- **Evidence:** `packages/reference-agent/test/legs/claim-report.test.ts` (AC2, 7 cases); the mutants named in the run ledger and the PR body, never committed.

## Context

T100's deliverable 5 needs a per-requirement GATE-LIVE-0 report over the coverage join, with five statuses. Each row's leg, kind and gate come from the amended spec. The conditional rows follow T100b's record, the bindings route some rows' evidence, and the rows that only `seam-finding` conditions serve are held. The spine must derive to 178 with at most 118 rows at GATE-LIVE-0. Two G0 rows, REQ-SEC-223 and REQ-SEC-620, have bindings that name a GATE-LIVE-1 cell only.

## Decision

1. **The report** (`legs/claim-report.ts`, `claimReport`). `reference-agent.claim-report`, schema version 1, holds the gate, the pre-registration's stamp, the spine's figures and one row per C0 row of `joinCoverage(parseRequirementIndex(spec))`, 956 today. It holds no clock, so the same inputs give the same report. It is a plain function of its inputs (`reports`, `record`, and optionally `spec`, `bindings` and `nft`), so T100e's command wraps it unchanged (worker ruling 1 for T100d, point 1). `latestRecord` applies T100c's rule over `preregistrationRecords()`: the accepted record with the latest stamp.
2. **A row's status**, by the first rule that applies:
   1. **§3.4.2's ten rows** are `hold`, with "unscorable at C0 (§3.4.2); decided at round-1 exit by a REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)); never passed", citing §3.4.2. They are never passed, whatever their cells, and REQ-KRN-213 stays held with HOST-05f's passing cell (worker ruling 1 for T100d, point 6).
   2. **No GATE-LIVE-0 cell in Appendix A** (NONE, or GATE-LIVE-1 only): `not-claimed-at-this-gate`, citing the hook's line.
   3. **A conditional row** (the hook's "GATE-LIVE-0 only if…" phrase) that the record leaves out of scope: `not-claimed-at-this-gate`, citing the hook and the record. `parseHook` alone would read every one as GATE-LIVE-0.
   4. **A binding that names a GATE-LIVE-1 cell only**, read from the `binding (+0 model runs; <gates>)` lines: `not-claimed-at-this-gate`, citing the hook and the binding. Today that is REQ-SEC-223 (Appendix A :7108; `leg-amendments-r1.csv:119`) and REQ-SEC-620 (:7273; :109). A binding that names a condition the catalogue lacks is refused (`binding_uncatalogued`).
   5. **A row that only `seam-finding` conditions serve at GATE-LIVE-0**: `hold`, citing the LEDGER's 2026-12-14 injection-seam finding (F3, F5) and each entry's basis. Nothing stands in for the condition.
   6. **Its cells:** every cell of a GATE-LIVE-0 leg report whose requirements name the row. A cell holds when:
      - its report holds;
      - its condition enters `model-script` and its run names no script;
      - its condition enters `model-wrapper` and the wrapper's use is not named;
      - it is failed;
      - it is not-scorable without being designed.

      An NFT cell (`nft-…`) takes T100b's `latestMeasured` verdict: met is a pass, held a hold, none not-run. A designed not-scorable cell is `expected-not-scorable`. A row takes the first status among its cells' of hold, not-run, pass and expected-not-scorable. A row with no cell is `not-run`, never passed.

      This meets the contract's "each condition's cells are read through T100's catalogue entries and the bindings" differently. A cell meets a row through its evidence requirements, which the leg run states. The catalogue gives each cell's seam, for the naming rule, and each row's serving conditions, for the seam rule. The bindings give the GATE-LIVE-1-only rule and the catalogued-condition check.
3. **The spine** is the part-table rows whose hook cell holds `· spine`. It must derive to 178, and at most 118 of its rows may name GATE-LIVE-0 in Appendix A, or the report is refused (`spine_mismatch`). Today all 178 derive, 118 are at GATE-LIVE-0, and 114 can be claimed while the 2026-12-14 injection-seam finding stands. The four held rows are REQ-OBS-308 (INJ-10s), REQ-OBS-314 (INJ-10t), REQ-SEC-105 and REQ-SEC-712 (INJ-05a). Both the 114 and the four are derived from the catalogue, the bindings and Appendix A, and never hard-coded (worker ruling 1 for T100d, point 4).
4. **The record's unobserved arms** stand beside their rows, citing the record: REQ-ARCH-820's zero-assertion arm, and REQ-EVAL-304's removal arm, which also cites T100b's 2026-12-15 OPEN FINDINGS line. Neither arm counts as observed. Each row's status still comes from its cells.
5. **The hook and binding mismatch.** REQ-SEC-223's and REQ-SEC-620's Appendix A hooks name GATE-LIVE-0, while their bindings name a GATE-LIVE-1 cell only. The report claims neither at GATE-LIVE-0, and REC.2 takes the reconciliation as a kind-D row. Neither is a spine row, so the 118 is unaffected.
6. **The named cut** (worker ruling 1 for T100d, point 1). Deliverable 5, the regeneration command `legs/regenerate-claims.ts`, and AC3 moved to T100e.

## Consequences

- The report never passes a row without a GATE-LIVE-0 cell. Until a leg ticket's evidence lands, every in-scope row reads `not-run`.
- When a seam lands for INJ-10s, INJ-10t or INJ-05a, the catalogue entry turns `runnable`, and the row is read from its cells with no change here. The claimable count rises with it.
- A spec amendment that moves the spine or the GATE-LIVE-0 count refuses the report until this file's two figures are ruled.
- A cell matches a row through its requirements, so each leg ticket must state the requirements of its evidence cells.

## Alternatives considered

- **A row's gate from the part tables or `requirement-map-proposals.md`:** refused. Appendix A governs (gap MAP-LEGS 10), and the proposals file is never read.
- **`hold` for REQ-SEC-223 and REQ-SEC-620:** refused by T100's AC5. Their only evidence is at GATE-LIVE-1.
- **A distinct status for the ten exit rows:** not taken. The five statuses are fixed, and the reason text sets them apart from a finding's hold (ruling 1, point 6).
- **Counting a `seam-finding` row as `not-run`:** refused by ruling 2 for T100, point 2. The finding holds it.

## Revisit trigger

The spec's spine or GATE-LIVE-0 count changes. A binding line is added or changes its gates. A `seam-finding` entry gets a seam. REC.2 reconciles REQ-SEC-223's or REQ-SEC-620's hook. T100e's command needs an input `claimReport` lacks. A sixth status is ruled.
