# ADR-327: The composition-census bounds raised

- **Status:** Accepted
- **Date:** 2026-12-02
- **Ticket:** T94l.1
- **Requirement ids:** none stamped; it bounds krn-224's composition-census gate (REQ-KRN-224).
- **Spec:** none changed. Amends ADR-268's and ADR-323 decision 9's caps for these cases only, and adds to ADR-214's closed list. Builds on ADR-197, ADR-255, ADR-267 and ADR-268.

## Context

T94l.1's final gate failed twice in `tooling/test/composition-census.test.mjs`, a hard bound each time: the census child's 60,000 ms cap (`CHILD_TIMEOUT_MS`), and the describe's 60,000 ms. T94k.3's caps stop clause and the START kept both fixed, so the worker stopped, and the coordinator put the bound to the operator.

**The operator's answer** (addendum 21, item 29, 2026-12-02T20:20:28.301Z; `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`, SHA256 `0008b1e75e2bdeac4c09ca92d760279fcb32adb2287aa587c3a1efc25efd45f4`), verbatim: "Raise the census bounds (Recommended)". The option read: "Census child cap from 60 s to 180 s, and the census cases' bound from 60 s to 240 s, in a separate test commit with an ADR, then one whole-gate rerun. Nothing is removed or weakened, and every time is still recorded." The question told the operator the gate failed only in the composition-census tests; it also had one `sdk` failure, which the coordinator corrected to the operator. The answer covers the census bounds only, and does not excuse that failure.

**Measured.** T94l's gate took 7.3 to 10.7 s for the every-census case, at load 7 to 22. T94l.1's gate took, in seconds (bold failed):

| case | run 1 v24 | run 1 v26 | run 2 v24 | run 2 v26 |
|---|---|---|---|---|
| not-run while no composition landed | pass | **71.3** | **99.7** | **65.4** |
| every census the real tree carries | pass | 33.2 | **94.2** | **61.6** |
| lists each unpublished composition | pass | **69.5** | **103.2** | pass |

Run 1 was at load 47 to 54 and run 2 at load 35 to 64. A case that failed took about the time shown before it was stopped or ended. A diagnostic of run 1's child gave `ETIMEDOUT`, `SIGTERM`, 60,030 ms against the 60,000 ms cap, at load 51 to 52.

**The hook's cost.** One cell's 13 runs inside the gate's child, over five alternating pairs at load 23 to 34 (two runs an arm): median 2,464 ms without T94l.1's flow hook and 3,127 ms with it, about 0.66 s a cell. One run with it was 6,758 ms.

**Not established.** Nothing was measured on the base tree at this load, so the split between load and the hook in the failed cases is not known.

## Decision

1. **The child's cap.** `runCompositionCensus`'s default cap is a new named constant, `CENSUS_CHILD_TIMEOUT_MS` = 180,000 ms (`tooling/graph/example-run.mjs`). Examples keep `CHILD_TIMEOUT_MS` (60,000) and kits `KIT_CHILD_TIMEOUT_MS`. A test still injects a short cap. ADR-255's syntax-tree rule is unchanged: it now holds the census's default by the new name, and no production caller passes a cap.
2. **The cases' bound.** The four real-tree cases of `composition-census.test.mjs` take a named bound, `COMPOSITION_CENSUS_TIMEOUT_MS` = 240,000 ms (`tooling/test/whole-tree.mjs`), through ADR-214's closed list with its measurement. They are "is not-run while no composition has landed", "runs the kernel's census", "runs every census" and "lists each unpublished composition". The six other cases keep the describe's 60,000 ms: they run no real-tree census, and the list admits only measured whole-tree work.
3. **Nothing else.** No case is removed or weakened, every time is still recorded, and no other bound, cap or case changes.

## Consequences

- A crashed census still names its cause (ADR-268), and ADR-266's and ADR-268's tests still inject a short cap.
- A hung census child now takes up to 180 s, and its case up to 240 s, before it fails. One case may run a child for each of several censuses, so its bound can be reached without one child being capped.
- The gate takes longer when the machine is loaded. The bound says nothing about the hook's cost, which ADR-326 records.

## Alternatives considered

- **Rerunning until a pass:** ruled out, and recorded as a stop.
- **A lower cost per fact** (one commit group for a request's new segments): it needs an `authority` change.
- **The whole describe at 240 s:** its synthetic cases run no real-tree census.

## Revisit trigger

A composition-census case over 120 s in a gate at load below 15, or a census child over 90 s at any load; or a pass that shows the time on the base at this load.
