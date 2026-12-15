# ADR-397: The leg report, the SR-03 binding and the store's record and blob passes

- **Status:** Accepted
- **Date:** 2026-12-15
- **Ticket:** T100d
- **Requirement ids:** none stamped (`req-index.csv` gives T100 none). Cited only: REQ-SCOPE-300 (SR-03), REQ-DX-315 (T96c's scan), REQ-ARCH-1301 (a condition with no seam is unscorable).
- **Spec:** no spec, schema or `contracts` change. §3.5 SR-03 (HOST and CI cells over the exact build and stores of an LV-01 run at the same gate; LV-12's 15 rows bound by `sourceSha` and the helper's digest), §3.4.1 (a not-scorable cell is missing data, never a pass). Builds on T17's evidence vocabulary (SD-043, SD-044; `validateReport`, `NOT_SCORABLE`), T72's checker and file scan (SD-186, ADR-244), T94n.6a's three-pass form (ADR-356, read for form only), T96c's scan (ADR-378), T100's catalogue (ADR-393) and T100c's journal (ADR-396), amending none. Owns SD-169 and SD-185.
- **Consumers:** T100e (the dry runs assemble leg reports), T101 to T107 (each leg's report), T120 (LV-12's binding fields), the claim report (ADR-398).
- **Evidence:** `packages/reference-agent/test/legs/evidence.test.ts` (AC1, 11 cases), `packages/reference-agent/test/byte-scan.test.ts` (AC1's passes and the composed hold, 4 cases); the mutants named in the run ledger and the PR body, never committed.

## Context

T100's deliverable 4 needs one report per leg. It must be bound to the composed build and the run's stores, carry T72's checker and the byte scan for each store, name the job's journal entry, and keep T17's `EvidenceReport` in its closed keys (`evidence.ts:138` admits no binding). SR-03 binds HOST and CI cells to the LV-01 gate run. Direction 8 adds T94n.6a's record and blob passes to the reference agent's own test support, since `sdk`'s test support is never imported. The contract names three designed not-scorable cells, each with a registered `outcome.not-scorable-reason@1` value.

## Decision

1. **The envelope** (`legs/evidence.ts`, `assembleLegReport`). A `LegReport` (`reference-agent.leg-report`, schema version 1) holds, beside the `EvidenceReport` that `validateReport` accepts:
   - the leg and gate;
   - the build (`artifact` and `helper` digests, `sourceSha` a 40-hex commit), with the evidence's subject equal to the artifact;
   - each store, by its scope's identity (`deployment/tenant/store@epoch`), with `checkLedger`'s counts and violations, and the scan as given;
   - the job by its journal's repository path and an `admitted` event of this leg at this gate;
   - each cell's condition, `named`, and the wrapper's use, plus `bound` for a HOST or CI cell;
   - the not-scorable cells, `expected` and `unexpected`;
   - `held`, which lists each store's violation, canary found, vacuous pass, missed control, or missing pass (`store`, `records` and `blobs` are required).

   Each refusal is a code at its field: `build_invalid`, `evidence_invalid`, `subject_mismatch`, `stores_missing`, `job_unadmitted`, `cell_unknown`, `condition_unrunnable` (an uncatalogued, withdrawn or `seam-finding` condition), `store_unknown`, `host_unbound` and `host_path`. The report is test code: `pnpm api` does not move.
2. **Naming.** `named` is true when the cell's run, read from its store, has a `model.call.requested` whose `adapter.kind` is `@heniochos/model#scriptModelClient` (SD-188; ruling 1 for FIX.7). A wrapper's use (INJ-02i, INJ-05k, INJ-10n, INJ-10w, HOST-10v's timing wrapper; D-FIX.7-1 item 9) is named by the caller per cell. The claim report applies both rules (ADR-398).
3. **SR-03** (`bindHostCell`). A HOST or CI cell, on any leg but LV-12, binds to the given gate run only when that run is LV-01's, at the cell's gate, of the same artifact, and its stores include every one of the leg's stores. Anything else is refused `host_unbound`, including the absence of a gate run. The cells of one leg share its build and stores, so the binding is checked per cell over the leg's. LV-12's cells bind by the build's `sourceSha` and helper digest instead, which the envelope validates for every leg.
4. **The designed not-scorable readings** (worker ruling 1 for T100d, point 5). The readings are the tests-cannot-start case → `reward_missing` (E3; T100a's check, spec :938), INJ-01g → `evidence_missing`, and HOST-01s's timed-out instrument → `verifier_timeout` (E3). Each is registered (`packages/contracts/src/generated/registry.ts:808`, :814–816), and a case holds it so. The tests-cannot-start case has no catalogue entry, so it is named by its seeded case id. Any other not-scorable cell is listed as `unexpected`, and the claim report holds its row. T17's attempt keeps the reason as a not-run `unavailable`.
5. **No host path.** The assembled report is serialized, and each placeholder's host path is replaced with its name (`<eval root>`, `<node bin>`), longest first. The report is refused `host_path` if any path under the `Users`, `home`, `private`, `var`, `tmp` or `Volumes` roots remains (`legs/evidence.ts`' `HOST_PATH`). The envelope copies nothing from a run's records but `named`.
6. **The store's passes** (`test/byte-scan.ts`, `scanStore`). It opens the SQLite file read-only through `node:sqlite`.
   - **The record pass** reads every TEXT column of every row of every table. A finding reads `record <table>.<column> <kind>#<seq>`, or `#<row id>` for a row that is not an event.
   - **The blob pass** reads every `blobs` row whole, and a finding reads `blob <digest>@<offset>`.
   - The caller supplies each canary in every encoding searched (ADR-244), and a record control (a run's principal) and a blob control. Each pass reports itself vacuous when it reads nothing, and its control missed when not found. An empty canary is refused.
   - `scanCase` and every landed case are unchanged, and `sdk` exports nothing new.
7. **Where the cases sit** (worker ruling 1 for T100d, point 3). `public-import.test.ts`'s `SUPPORT` list does not admit `../byte-scan.js`. So the passes and the leg report composed over them are cased in `test/byte-scan.test.ts`, outside `test/legs/`, and the envelope takes the scan as a structural type of its own. The fixture's split canary is 5,040 bytes, past a 4,096-byte page. The file pass misses it, and the blob pass finds it.

## Consequences

- Every leg ticket passes its stores, scans, journal and cells. A missing pass, canary or violation holds every row its cells serve.
- A HOST cell run against any store outside the LV-01 gate run's is refused, so a leg cannot attach host evidence from its own store.
- A fourth designed not-scorable reading would be a change to `DESIGNED` and its case. A value not registered would stop for the operator (P5).
- The host-path pattern names the macOS and Linux roots the build uses. A host whose temporary root lies elsewhere would need it widened.

## Alternatives considered

- **A binding key on `EvidenceReport`:** refused by the contract's stop clause (no new key; T17 unchanged).
- **Binding each HOST cell to its own subset of stores:** not taken. A cell names no store, and the leg's stores are the ones its runs touched.
- **The store's passes in a legs module:** not possible without editing `public-import.test.ts`, which must stay unchanged.
- **Reading `outcome.not-scorable-reason@1` at run time to refuse an unregistered reading:** not taken. A case holds the three, and the stop clause gives an unregistered one to the operator.

## Revisit trigger

A registered not-scorable value changes, or a fourth designed cell is named. SR-03's binding moves from the leg's stores to per-cell stores. A host's temporary root falls outside the host-path pattern. `public-import.test.ts` admits `../byte-scan.js`. The store's schema gains a column that holds text outside a TEXT column.
