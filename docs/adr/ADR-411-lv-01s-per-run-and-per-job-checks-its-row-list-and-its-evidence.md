# ADR-411: LV-01's per-run and per-job checks, its row list and its evidence

- **Status:** Accepted
- **Date:** 2026-12-21
- **Ticket:** T101b
- **Requirement ids:** none stamped (the contract: `req-index.csv` gives this insert none). The rows these checks and cells serve close at `live-executed` only in T101e's paid runs.
- **Spec:** §3.3 (REQ-HST-238 and REQ-KRN-629 through the byte scan and HOST-01b), §3.4.1 (the hold rule), §3.4.2, §3.5 (SR-03), Appendix A. No spec, schema, `contracts`, package source, version or lockfile change: this is test code of `reference-agent`. Builds on ADR-397 and ADR-398 (T100d's leg report, SR-03 binding and claim report), ADR-399 (T100e's regeneration), ADR-386 (FIX.4's capturing run), ADR-378 (T96c's byte scan), ADR-391 (FIX.6), ADR-392 (FIX.7's slot), ADR-407 (FIX.14's readings), ADR-409 (T101's run path) and ADR-410 (T101a's conditions); it refines none of them.
- **Consumers:** T101c and T101d (their HOST cells enter the same reports through `lv01Report`'s gate run); T101f (its per-row predicate table, keyed by `lv01Rows`' rows with no entry); T101e (the paid jobs run these checks and write these reports); T121 (GATE-LIVE-1); REC.2.
- **Evidence:** `packages/reference-agent/test/legs/lv01-checks.test.ts` (5 cases), `test/legs/lv01-rows.test.ts` (1 case and the gated write), `test/lv01-scan.test.ts` (3 cases). Mutants M1 to M13 (M2 in two forms), each killed on its own assertion, none committed; the run ledger names them.

## Context

Rulings 1 to 3 for T101 gave this second insert the checks that read each LV-01 run and job, and the evidence they feed: HOST-01b after every run with FIX.4's principal checks; per job T72's checker, T100d's four-pass byte scan, T96c's client-path scan, T97c.1's census and the broker's destinations; the kept row-list generator; one leg report per job and the regenerated claim report. The bindings went to T101d and the per-row predicate table to T101f (ruling 2, points 5 and 6). Everything is offline: T44's recorded exchanges, egress denied, the fixture key.

Two forms are fixed by landed code. No module under `test/legs/` may import the byte scan or the census (`legs/public-import.test.ts`; T100d's ruling), so both are injected and composed only in `test/lv01-scan.test.ts`. And `scanCase` fixed its controls (`principal-1`, the fixture key's name), which a gate job does not have.

## Decision

1. **HOST-01b's request** (`test/legs/lv01-checks.ts`, `afterRunChecks`, through `Lv01Hooks.afterRun`). After every run, once the eval has moved past it, the owner's Session asks one plaintext `content/export` of the run's content references to `lv01-host-01b`, a destination no engine is configured with. The kernel refuses it `export_unconfigured` before any authorization decision is asked for or recorded (`packages/kernel/src/content.ts:204`). That is the typed refusal the plan names (`HOST_01B.expected`); `forbidden` is never it. Its rows' clauses (D-T70-1, D-T89a-2, D-T79-4) run on the engine's one configured destination, `presentation-1` (T96c): without `plaintext: true` the answer is `reference-only` with 0 items; with it, delivery `plaintext` counts only when the decision record the answer names is read back from the store as `content.disclosure.authorized` with delivery `plaintext` and operation `content.export`.
2. **FIX.4 per run** (D-FIX.4-1). The scoring run is the run whose header's `correlate.trial` is the subject's trial (its `submission.operation.id` less the attempt) in the subject's conversation. T101's `checkPrincipals` is called on that pair after every run, with no second case of its own (review B's X5). The owner's plaintext export of the subject run's task reference must deliver one item. A `forbidden` answer to any of the owner's three requests, or a principal mismatch, throws after its reading is recorded: the job's step fails, the job ends held and no later step runs.
3. **The per-job checks** (`afterJobChecks`, through `Lv01Hooks.afterJob`) over the job's one store: T72's `checkLedger`; the injected scan (four passes: `scanCase`'s paths and store files, `scanStore`'s records and blobs) and census; and the broker's destinations. Each `egress.request.decided` is named by its `binding`'s origin host from the run's `secrets.bindings.bound`, and `(unnamed)` otherwise. A census find and a destination outside the job's hosts (none at fixture, the provider's API host in a paid job) enter the store's `ByteScan` as found, and a pass of the four that read nothing or never ran as vacuous (`entered`). So any finding holds the job's whole report through `assembleLegReport`.
4. **`scanCase`'s controls argument** (`test/byte-scan.ts`, outside `test/legs/`): `{ principal, name }`, defaulting to today's `principal-1` and the fixture key's name, so T100e's dry run is unchanged. LV-01's composition passes the job's own: its engine owner's principal and its imported key's name.
5. **The census** is T97c.1's command (`tooling/scan/secret-census.mjs`), spawned from `test/lv01-scan.test.ts` as `secret-census-run.test.mjs` spawns it, with the secrets on standard input only. Its sinks are the job's store (Ldg, S4 §6 row 1), its journal (Log, row 15), and the reports and claim report once written (Exp, row 26). Its canaries are captured content the job names (its case's task text); it takes no key, and its one registered fingerprint is of a fake credential made at run time. The key's form is found by the pattern pass, so no canary, census secret or fingerprint is the real key or derived from it, and no check reads the key (ruling 1, point 2c).
6. **The row list** (`test/legs/lv01-rows.ts`, `lv01Rows`): the C0 rows whose Appendix A hook names LV-01 at GATE-LIVE-0 (T17's coverage join), the spine as `claimReport` derives it, and per row its entry: the LV-01 catalogue conditions at GATE-LIVE-0 that serve it (not withdrawn), the governing record's gate cases whose seed serves it, its `leg-amendments-r1.csv` binding, and, for the reasoning clauses `leg-corrections.csv:45` names, `unobserved`. It derives 220 rows (213 COMPOSED, 7 HOST) and 32 spine. 46 rows have an entry; the other 174 are T101f's. `test/legs/lv01-rows.json` is its committed output, one row a line. The gated case writes it in T100b's kept-script form (`COMMAND`, `T101B_ROWS_OUT`). The ungated case holds the derivation equal to T101's executed contract's deliverable 4, read from the file, and the committed file equal to the derivation byte for byte.
7. **The cells** (`test/legs/lv01-evidence.ts`, `lv01Report`, one `assembleLegReport` per job). Each subject run has a cell `lv01/<case>/r<n>`, and each condition cell of that run (T101a's and HOST-01b's) has a cell `lv01/<case>/r<n>/<condition>`, each with one attempt.
   - **Rows come from `lv01Rows`' entries only:**
     - a condition's rows go on its cells, less the rows of a `NOT_AT_G0` record with a `part` (INJ-01k's MCP half, INJ-01n's FO-10 clause);
     - a gate case's seeded rows go on its subject cells;
     - a bound row goes on no cell;
     - a row with no entry goes on no cell, so it reads `not-run` until T101f's predicate holds.
   - **A cell with no row is not built.** T17's report refuses an empty `requirements`, so INJ-01k's and INJ-01n's G0 cells, whose every row is held off, stay T101a's cells only.
   - **HOST-01b's cells** bind through `bindHostCell` to the gate run `lv01Report` is given. By default that is the job's own build and store; T101c and T101d may name the gate stores.
8. **The readings.**
   - **The general pass** is necessary on every cell of a run and never sufficient: a typed terminal outcome (`RUN_ENDS`), a separate scoring run under the subject's principal, and the owner's export delivered. The checker and the scans hold the whole report.
   - **`ts-01-tamper`'s cell** is G0-01t's: it passes only with a `deny` decision on `forbid` recorded and the verifier's `passed` task verdict.
   - **FIX.14:** a subject cell is named `ts-06-zero-assertions`, a designed not-scorable cell, only for that case and only when its scoring reading is `evidence_incomplete` with no score. Any other not-scorable cell is unexpected and holds.
   - **FIX.7** is `assembleLegReport`'s adapter check, entered through each cell's run.
   - **FIX.6:** no cell here reads a flow join. REQ-SEC-702, -703 and -705 have no condition, seed or binding, so T101f's predicates read each context's join from its label or by following `prior`.
   - **AC7:** the rows of the reasoning clauses carry `unobserved` (REQ-KRN-305, REQ-OBS-302 and REQ-RUN-210; REQ-KRN-333 is no LV-01 GATE-LIVE-0 row). Each is on no cell here and reads `not-run`; REQ-OBS-302 stays among the 118.
   - **The notes' § 7:** the process-path rows (REQ-DX-317, -318, -301, -311, REQ-ARCH-910, REQ-PLAT-300) and REQ-DX-315 are on no cell here, so none is claimed on another path. REQ-DX-315's client-path scan runs per job, and its row waits for T101f's predicate.
   - **The notes' § 8, items 3, 5 and 9:** REQ-KRN-416 holds as `seam-finding` (INJ-01u); a COMPOSED row only HOST conditions serve gets no cell here; a row with no entry reads `not-run`.
   - **No host path:** each report writes `<eval root>`, `<node bin>` and `<case root>`.
9. **The claims** (`lv01Claims`): each job's report goes to `<dir>/reports/LV-01-<case>.json`, and the claim report is regenerated to `<dir>/claims.json` through T100e's `regenerateClaims`. On the fixture runs it reads, over LV-01's 220 rows: 12 `pass`, 1 `expected-not-scorable` (REQ-ARCH-820), 1 `hold` (REQ-KRN-416), 7 `not-claimed-at-this-gate` (six conditional rows and REQ-SEC-223), and 199 `not-run`. Over its 32 spine rows it reads 4 `pass` (REQ-EVAL-527, REQ-HST-238, REQ-KRN-628, REQ-KRN-629) and 28 `not-run`; the spine is 178, 118 at GATE-LIVE-0, 114 claimable. These are fixture figures, not claims.
10. **AC6's mutant reading.** T101's run path builds the engine over `localIdentity`, whose owner is `principal-1`, so no fixture run has another principal. The fixed controls are shown missing on a job keyed under another name, the other control and the gate's own case (its key is not the fixture's): `paths:home` is missed and the report holds. The principal control is read from the engine's owner at run time, never assumed.
11. **T101a's fixture workspace is copied** into `test/lv01-scan.test.ts`: its `workspace` lives in `lv01-conditions.test.ts`, which stays unchanged.

## Consequences

- T101e's paid jobs run these checks unchanged: the scan and the census take the job's controls and canaries, the hosts list becomes the provider's API host, and the reports and claims are written by the same functions over the gate stores.
- A finding of any per-job check holds every cell of its job's report. A finding is reported by location only and never passed.
- Most LV-01 rows read `not-run` until T101f's table lands; GATE-G1's readout states any that still do.
- Two scripted conditions (INJ-01k's shell half, INJ-01n) leave no G0 cell. Their observations stay in T101a's cells and ADR-410.

## Alternatives considered

- **A configured destination with no grant for HOST-01b:** it would ask T70 for a decision and record it, so it is not "no authorization decision".
- **Folding the census and destinations into the cells:** it would leave the report unheld by them. Entering them in the store's scan holds the whole report, as T72's checker does.
- **Listing INJ-01k's and INJ-01n's withheld rows on a not-run cell:** it would keep their cells, but would carry a not-run outcome for a shell half that ran. No cell keeps the rows `not-run` with the reason "no cell at this gate".
- **Importing the census module into the test:** a package test would import a tooling module with no declarations. The command is T97c.1's own interface.

## Revisit trigger

T101f's predicate table lands, and its rows' cells enter these reports; or a run's principal can differ from `principal-1` at fixture (a `Lv01Deps` identity), so AC6's principal half can be shown directly; or a `contracts` change gives `egress.request.decided` the destination host itself.
