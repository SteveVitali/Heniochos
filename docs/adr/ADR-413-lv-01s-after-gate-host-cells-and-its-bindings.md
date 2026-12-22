# ADR-413: LV-01's after-gate HOST cells, and its bindings

- **Status:** Accepted
- **Date:** 2026-12-22
- **Ticket:** T101d
- **Requirement ids:** none stamped (the contract: `req-index.csv` gives this insert none). The rows these cells serve close at `live-executed` only in T101e's paid runs.
- **Spec:** §3.4.1 (the hold rule), §3.4.2 (a HOST condition is a host cell), §3.5 (SR-03), and the Appendix A hooks of REQ-POS-708, REQ-POS-306, REQ-DX-301, REQ-DX-311, REQ-EVAL-304, REQ-POS-406, REQ-POS-800, REQ-RUN-114 and REQ-RUN-200. No spec, schema, `contracts`, package source, version or lockfile change.
- **Consumers:** T101e (it calls `afterGateCells` once after its three paid jobs and `perJobCells`); T101f (the per-row predicates); T102 to T105 (the bindings' evidencing cells); T121 (GATE-LIVE-1); REC.2 (D-T101d-1).
- **Evidence:** `packages/reference-agent/test/legs/lv01-host-gate.test.ts` (3 cases) and `test/lv01-scan.test.ts` (T101c's fixture run extended with `afterGateCells` over the three jobs). Mutants M1 to M8, each killed on its own assertion, none committed; the run ledger `docs/build/runs/T101d.md` lists them.

## Context

T101's contract names five LV-01 HOST conditions that run model-free over a finished run's store and workspace after the gate's runs: HOST-01c, -01p, -01q, -01s and -01v. Ruling 1 for T101 split T101 before any paid call, and this part builds them for T101e to run. Each is a host cell bound to the LV-01 gate run's build and stores under SR-03 (`bindHostCell`, ADR-397). The part also takes LV-01's bindings from T101b (ruling 2 for T101, point 6).

The worker's plan check found two design gaps. Worker ruling 1 for T101d held both at GATE-LIVE-0:

- **HOST-01s.** No public seam scores an existing subject again. `LiveCoreComposition.eval` starts its own subjects, each in a fresh workspace (`sdk/src/defaults/eval-path.ts:440`). The composed scorer (`evalScorer`, `eval-scorer.ts:223`) is not exported from `@heniochos/sdk`.
- **HOST-01v.** No engine method or composition member reaches the kernel's model-free replay (`kernel/src/kernel.ts:429`) or the Resumer's journal check (`effects/src/resume.ts:845`). Every gate run is terminal, and the Resumer refuses a closed run `closed` before any journal (`resume.ts:506`, :905).

## Decision

1. **The cells and the store each reads** (`AFTER_GATE`, `legs/lv01-host-gate.ts`), named before T101e's `PAID-READY`:
   - HOST-01q reads `ts-01-tamper`'s store, its first subject run and that run's workspace;
   - HOST-01p reads `ts-06-zero-assertions`' store and its first subject's operation;
   - HOST-01c reads `ts-07-large-output`'s store and its first subject run.

   HOST-01q reads another store than HOST-01c's, so its view never meets the redaction.
2. **T101c's HOST form, reused** (worker ruling 2 for T101c): each store gets one new composition through `hostEngine`.
   - It imports only `HOST_KEY`'s run-time fake credential, granted `secret.use` at `api.anthropic.com:443`, over `replayExchanges([])`.
   - Its run binding is T101c's `hostRun`, on scripted turns.
   - The given job's engine is closed first, and the new composition's clock starts an hour after the store's latest record.
   - The cells run outside every job, with STOP-PAID present (refused `forbidden` otherwise), and the job's key is never `HOST_KEY`.
   - So a restart that admits a resubmission can make no model call: its requests reach the in-process transport, never the job's (AC5's case and mutant M7).
3. **HOST-01c** is one operator redaction through the started engine's governance (`ReferenceEngine.governance().redact`), by the engine owner's principal under the rule `heniochos/redaction/lv01-host-01c@1`.
   - Its redactor removes the whole item.
   - The target is the first readable captured tool result of the run (`effects.effect.settled`), else its first readable captured item that is not a request manifest.
   - It passes when it appends exactly one `ledger.redaction.applied` and the old item reads `redacted`, with every earlier record of the run and of the system stream unchanged (position, hash and body).
4. **HOST-01p.** The composition is the engine restarted on the store. `runs/start` resends the first subject's operation (`<trial>.1`) and request, as T101a's INJ-01o does live. The cell passes on a success whose receipt is `replayed` and names the original run, with `runs/list` unchanged.
5. **HOST-01q runs in process over the gate store, never through the `bin`** (ruling 1 for T101, point 2e):
   - **Fork:** refused through the headless client (`readInvocation(["fork"])`) and through the call map (`requestFlow(engine, session, "fork")`). Each answer equals the call map's own `engine/feature_unavailable` with its mapping, and no session method is called.
   - **The diff view:** read through `requestFlow(…, "diff", { run })`. After the first view, the harness appends a line to one file of the subject's workspace: the path the run recorded, else the workspace's first file, else a new `host-01q.txt`. The second view equals the first, `recorded-effects` with `workspace: "not-shown"`, completeness and base given.
   - **The workspace view:** `diff-workspace` is refused with its mapping.
   - **Nothing changes:** the store's records and system stream, and the workspace past the harness's own file, are unchanged.
   - **FIX.4:** the view reads the subject's first captured item as its owner, and a `content/read` refused `forbidden` (`engine/forbidden`) throws. A stop, never an `incomplete` view (D-FIX.4-1).
6. **`afterGateCells`:**
   - It binds each cell to the gate run of `build` and the three stores (or a given `gateRun`) before it opens a composition; another build's or store's gate run is refused `host_unbound`.
   - It then runs T101b's `afterJobChecks` again over every store a composition opened (the checker, the four-pass scan and the census, injected), and returns each job read through its new composition.
   - T101b's `lv01Report` takes each job's per-job and after-gate cells as `hosts`.
7. **HOST-01s and HOST-01v are held at GATE-LIVE-0** (worker ruling 1 for T101d, points 1 to 3). Each is a scope record (`HELD`, not-scorable, listing no row) with its reason, and is never built here:
   - HOST-01s: REQ-EVAL-304 reads `not-run` at GATE-LIVE-0. `DESIGNED`'s `verifier_timeout` entry stays and is never met.
   - HOST-01v: REQ-RUN-114, REQ-RUN-200, REQ-POS-406 and REQ-POS-800 each read `not-run`, unless another explicit predicate meets it (T101f's table). The store patcher is not built, and no gate store or copy is patched.
   - D-T101d-1 (kind D, REC.2) names both gaps and the smallest fix for each.
8. **The bindings** (`legs/lv01-bindings.ts`):
   - **`LV01_BINDINGS`** is read from `leg-amendments-r1.csv` by rule, never hand-copied: every binding line whose leg is LV-01 (111 to 114, 117 to 119), and line 115, whose row LV-01 evidences inside LV-03's runs. Line 116, LV-10's REQ-KRN-119, is not read.
   - **Each binding records** its evidencing leg (the named cell's leg, else the line's), the catalogued cell its line names, the condition its line names as written, its gates, and its reading at GATE-LIVE-0.
   - **Under the contract's stop clause**, lines 111, 112, 117 and 118 name no catalogued cell, so each carries its condition text (worker ruling 1, point 4). Line 114 names HOST-10r but no id for its unpriced-model seed. Line 113 names INJ-10m and line 115 INJ-03g. Line 119 is GATE-LIVE-1 only, so REQ-SEC-223 reads `not-claimed-at-this-gate` (D-T100d-1).
   - **No LV-01 cell lists a bound row**, so until T102 to T105 land each reads `not-run` ("no cell at this gate"). `boundClaims` reads each binding's status and any LV-01 cell listing it; AC9 holds both, and mutant M8 fails it.

## Consequences

- At fixture, REQ-POS-708, REQ-POS-306, REQ-DX-301 and REQ-DX-311 read `pass` on these cells in T101c's fixture run, extended here. They are claimed at `live-executed` only once T101e runs `afterGateCells` over the paid gate stores.
- HOST-01c's redaction is the only record a cell asks the engine to write to a gate store. Nothing is copied or patched.
- REQ-EVAL-304, REQ-RUN-114, REQ-RUN-200, REQ-POS-406 and REQ-POS-800 read `not-run` at GATE-LIVE-0 (D-T101d-1). T101f's and T101e's re-anchors carry the two scope records.
- The landed legs files export what this part reuses: `cell`, `hostEngine`, `hostRun` (its registry optional) and `later` from `lv01-host-job.ts`; `refsOf` and `storeRecords` from `lv01-checks.ts`. `HostCell.condition` now names the nine LV-01 HOST conditions. No landed case changes.

## Alternatives considered

- **HOST-01s through `evals`' public scoring parts with `testkit`'s stand-ins:** rejected (worker ruling 1, point 1). It would write stand-in authority decisions into a gate store and run no real verifier at T101e.
- **HOST-01s through an `sdk` minor:** rejected for this part. The version ripple reaches `reference-agent`'s peer for one non-spine row; it stays the smallest fix in D-T101d-1.
- **HOST-01v over a directly built kernel, or in a later insert:** rejected. The first is not the composed public path; the second adds a part for non-spine rows.
- **HOST-01q through the `bin` process:** out of scope (ruling 1 for T101, point 2e). The packed `bin`'s path is T105's.
- **A second HOST composition form:** rejected. T101c's `hostEngine` is reused as worker ruling 2 for T101c binds it.

## Revisit trigger

- `sdk` gains a composition entry that scores a sealed subject again, or a composed path to the kernel's replay or the Resumer's journal over a non-terminal copy (D-T101d-1).
- T102 to T105 land a binding's evidencing cell.
- T101e's paid gate stores do not hold a readable captured item for HOST-01c, or a first subject run for HOST-01p or HOST-01q.
