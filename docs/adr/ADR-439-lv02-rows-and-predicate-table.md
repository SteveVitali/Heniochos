# ADR-439: LV-02's rows and per-row predicate table at GATE-LIVE-0

- **Status:** Accepted
- **Date:** 2026-12-24
- **Ticket:** T103f (the sixth of T103's eight run-time parts, chain row 107f after T103e; ruling 1 for T103f; worker ruling 1 for T103f)
- **Requirement ids:** none. The contract stamps none; LV-02's rows close at `live-executed` only in T103h's paid runs.
- **Spec:** no spec, schema, registry, `contracts` or package source change; no new refusal code, package export, dependency or version move. Test code of `reference-agent` only. New: `test/legs/lv02-rows.ts`, `test/legs/lv02-rows.test.ts`, `test/legs/lv02-rows.json` (generated), `test/legs/lv02-predicates.ts`, `test/legs/lv02-predicates.test.ts`. No landed file changes; `lv01-rows.json` and `lv03-rows.json` stay byte-equal.
- **Builds on:** ADR-410 decision 5 (the scope records' form), ADR-414 (T101f's per-row predicates; `howToVerify`), ADR-429 (T102e's table form and the leg parameter), ADR-430 (T102f's `listed`), ADR-432 to ADR-438 (T103 to T103e's jobs, kill matrix, conditions, processes, CELL-02c and the HOST entries).
- **Consumers:** T103g and T103h (the table over the paid runs; each `not-run` clause read again), T121 (GATE-LIVE-1's rows and the four left out), REC.2 (the two OPEN FINDINGS lines, the scope records), GATE-G2 (REQ-ARCH-802 and REQ-ARCH-908).
- **Evidence:** the run ledger `docs/build/runs/T103f.md`; `legs/lv02-rows.test.ts`, `legs/lv02-predicates.test.ts`.

## Context

LV-02 claims its rows at GATE-LIVE-0 only on explicit predicates met on its gate's cells, never on the leg's general pass. T103a to T103e built its fixture jobs: the four kill points (`mid`, `b4`, `b3`, `appr`) with every placed condition, CELL-02c's restart and the per-job HOST entries. T103f derives the row list, writes the table over the 27 kind-V rows those rows cite, and reads it over the fixture jobs.

## Decision

1. **The rows** (`lv02Rows`): T101b's `lv01Rows` given LV-02 and its jobs' cases (`ts-07-large-output`, `ts-01-tamper`) gives 94 rows: 90 COMPOSED and 4 HOST (REQ-POS-606, REQ-POS-817, REQ-RUN-114, REQ-RUN-308), with 11 spine rows. This is T103's deliverable 4 with its 2026-11-21 note (REQ-KRN-136 added, COMPOSED 89 to 90). Four rows hooked LV-02 at GATE-LIVE-1 only, each on a new cell T121 runs, are left out (`LEFT_OUT`): REQ-RUN-307 and REQ-RUN-336 (CELL-02a), REQ-PLAT-526 (CELL-02b) and REQ-RUN-334 (CELL-02d).
2. **The table** (`LV02_TABLE`, 92 entries): each entry carries the row's §9 statement line, its kind-V rows (`source.deferrals`), what they read, the observable (each row's how-to-verify from DEFERRALS), the row's conditions, and why it reads `not-run` or holds. `CHECKS` holds one check per kind-V row (27), each splitting its how-to-verify into clauses. A clause is one of three things:
   - a test over a resumed run's records and its first kill's copy, over the run's condition cells (T103c's and T103d's readings, CELL-02c's) or over its job's entry cells (T103e's);
   - an unelicited clause (`not-run`, named);
   - a held clause (a scope record or a finding: `hold`, named).

   Shared observables share one test.
3. **The cells and readings:**
   - `predicateCells` gives one cell (`lv02/<job>/r<n>/<row>`) per row on each run that elicits a clause bearing on that row. The cell passes only when T103b's run checks hold on the run and every clause it elicits is met.
   - The run checks (`runChecks`) are held by an unexpected resume refusal (`resumeHolds`), a duplicate effect or an unrecorded outcome. For INJ-02i's run, the release check is INJ-02i's own reading (T103d).
   - `readings` takes the first of these that applies: a failed cell holds the row; then a held clause holds it; then an unelicited clause leaves it `not-run`, naming the clause. Otherwise a row passes only when each of its clauses is met on some run whose checks hold.
   - A row a clause leaves not-run or held gets a cell only when a run contradicts one of its clauses.
4. **The HOST-branch rule:** a HOST branch never passes a composed row alone.
   - REQ-POS-903 reads HOST-02r's entry beside each step attempt's fencing key (`ledger`'s `fencingKey`, `src/ledger.ts:383`), unchanged across each kill and resume.
   - REQ-RUN-442 reads HOST-02q's entry beside the run's own reads (the history read again reads the same).
   - REQ-POS-817 and REQ-POS-606 read their HOST-02f cells (the store stamped newer; the schema newer) and pass at fixture.
   - REQ-RUN-114 and REQ-RUN-308 read `not-run`, each naming its held entry's `why` (`HOST02F_HELD`).
5. **The held rows:**
   - Seven rows hold on scope records:
     - REQ-RUN-321 (INJ-02g);
     - REQ-POS-206 (INJ-02p);
     - REQ-POS-803 and REQ-RUN-341 (INJ-02j);
     - REQ-SEC-517 (INJ-02m, spine);
     - REQ-SEC-221 (INJ-02o, `LV02_PROCESS_RECORDS`);
     - REQ-SEC-635 (INJ-02s's unattended branch, `LV02_UNATTENDED`). Its entry names the unattended external clause as not elicited; T103c's attended `b3` r1 branch is read in the same entry and never lifts the row.
   - REQ-RUN-332 holds on the lost-lease finding (ADR-437 decision 3).
   - REQ-RUN-100's binding cell (`FAILED_APPEND` through `scopeClaim`) holds. REQ-RUN-100 is not one of the 94.
6. **The boot sweep** (REQ-PLAT-315, spine; REQ-POS-405): "a boot sweep resumes claimed runs" is read from three sources: each kill's next child, INJ-02i's five children, and CELL-02c's restart. "Skips parked runs" is read from INJ-02i's `ledger.run.parked` run and CELL-02c's `waiting` run. The roots-before-children order and the `gcBatch` bound (256) each read `not-run`, named. So REQ-PLAT-315 reads `not-run`; REQ-POS-405 passes.
7. **AC6's two rows:** REQ-ARCH-802 and REQ-ARCH-908 are recorded unscorable through T100d's `EXIT_ROWS`, with `EXIT_WHY` and status hold. They have no entry and no cell, and are never passed. They are the only two LV-02 rows no kind-V row names.
8. **The row-claim rule** (`rowClaims`): each row's claim is its reading. A condition, kill or entry cell lists a row only where its own status would not outrank the reading (T102f's `listed`), and each claim is ranked over the reading and the cells listing it. So a cell never lifts a row the table reads `not-run` or hold.
9. **REQ-KRN-131 on the `appr` runs** (worker ruling 1 for T103f, point 3). A run killed while it stands suspended keeps that suspension to its `holder_dead` resume, with no terminal between. A run killed live has each dead holder's stop recorded `suspended` (or parked) at its resume.
   - Each `appr` run is killed live at its ask: its kill copy's last record is `authority.approval.requested`, and none of its records is a `ledger.run.suspended`.
   - Each `appr` run then resumes `holder_dead` (and later `released`) with no stop recorded, so REQ-KRN-131 holds on the five `appr` runs.
   - The `mid`, `b4` and `b3` runs each record the reconstructed `ledger.run.suspended` (`driverStop` `crashed`) at their resumes.
10. **The fixture reading**, over T103a to T103e's fixture jobs as their cases build them (no new job or child process; the entries over scratch copies, each store's digest unchanged; egress denied, the census empty):
    - **Over the 94:** 43 pass, 12 hold, 39 `not-run`.
    - **Over the spine:** 4 pass, 1 hold, 6 `not-run`.
      - Pass: REQ-KRN-619, REQ-PLAT-302, REQ-RUN-344, REQ-RUN-415.
      - Hold: REQ-SEC-517.
      - `not-run`: REQ-OBS-322, REQ-PLAT-315, REQ-PLAT-316, REQ-POS-821, REQ-RUN-607, REQ-SCOPE-307.
    - **The 12 held:** the seven scope-record rows, REQ-RUN-332, REQ-RUN-328 (the pre-image finding below), REQ-KRN-131 (decision 9), and AC6's two.
    - **Each `not-run` row's clause** (each is a fixture limit the real form reads again):
      - the resumed `KernelState` against its ledger's fold: REQ-ARCH-101, REQ-POS-107;
      - every stop's descendants and key release proof: REQ-ARCH-209;
      - an approval wait past its recorded deadline denied at resume: REQ-ARCH-220;
      - separate request-acceptance, effect-performance and observed-stop records (no producer of `heniochos/operation-receipt@1`, `effect-settlement@1`, `stop-evidence@1`): REQ-ARCH-800;
      - an unknown-delivery reservation held across the takeover, and a success closure refused while one stays: REQ-ARCH-801, REQ-SEC-717;
      - the lease reached only through `RunLease` and `RunWriter` (a build reading): REQ-ARCH-904, REQ-DX-154;
      - the unproven stop's quarantine (every G0 fence confirms its stop): REQ-ARCH-919, REQ-RUN-333, REQ-RUN-607;
      - the session view of the killed and resumed run: REQ-DX-312;
      - the resumed request's `prefixReuse`: REQ-KRN-507;
      - the lineage refold under `assertRebuildEqualsIncremental`: REQ-KRN-513, REQ-KRN-547, REQ-KRN-550;
      - the abort, lost-receipt, erased-evidence and inbox-expiry branches: REQ-OBS-322;
      - the sweep's roots-before-children order and its `gcBatch` bound: REQ-PLAT-315;
      - the listing with no client: REQ-PLAT-316;
      - CELL-02a's expired approval (GATE-LIVE-1's cell): REQ-POS-603;
      - a failed append surfaced `recording-degraded`, and a failed append group (`FAILED_APPEND`): REQ-POS-706, REQ-RUN-203;
      - the interrupted effect named on resume: REQ-POS-802;
      - the concurrent-resume storm: REQ-POS-821;
      - HOST-02f's two held entries: REQ-RUN-114, REQ-RUN-308;
      - the producers' traces under `checkActionBoundaries`: REQ-RUN-204;
      - the takeover writer's blob sends: REQ-RUN-219;
      - a writer past its busy bound, and the tail latency: REQ-RUN-246;
      - a re-dispatch after a not-applied probe: REQ-RUN-314;
      - a `fail` boundary: REQ-RUN-315;
      - the renewal timer: REQ-RUN-330, REQ-SCOPE-307;
      - the stores' refusal of a second marker, settle or resolve: REQ-RUN-356;
      - `admitReplay`'s modes: REQ-RUN-440;
      - a timer wait: REQ-RUN-601;
      - a long-HITL profile: REQ-RUN-624;
      - a grant revoked between record and resume: REQ-SEC-634.
11. **REQ-RUN-328 holds on the five `b4` runs** (worker ruling 1 for T103f, point 2). D-T37-3's clause "an edit's pre-image is on its marker" is not met.
    - The composed `edit`'s dispatch markers carry `correlationId`, `attempt`, `fence`, `round`, `deadline` and `precondition` (`pre`, `post`), and no `preimage`.
    - `effects`' `src/gate.ts:693` writes `preimage` only when the preparation has one, and the composer's preparation (`sdk`'s `src/defaults/run-tools.ts:570`) passes none.
    - ADR-153 (decision, line 35) has the composer capture the edit's pre-image through the run's content writer.
    - The finding is an OPEN FINDINGS line, owner REC.2.

## Consequences

- T103g and T103h read the same table over the paid runs, where each `not-run` clause above is read again, and a HOST row's entry binds to the gate stores.
- Two new OPEN FINDINGS lines go to REC.2: REQ-RUN-328's pre-image (decision 11) and REQ-KRN-131's `appr` stop (decision 9). No deferral row opens; D-T103-1 is met in part; D-T20-3 and D-T40-3 take notes with no flip.
- The checkpoint measured 1,087 against its stop at about 900. It was committed green and returned as a PLAN-CHECK; worker ruling 1 for T103f released the rest.

## Alternatives considered

- **T102e's reading rule** (a row passes on any passing cell of its own, each cell needing every clause on one run). LV-02's clauses fall on different runs (the shell and edit kills; INJ-02i's, -02k's and -02l's replicates), so no single run elicits them all. That rule would read every such row `not-run`, or pass a composed row on its HOST cell alone. Rejected for the cross-run coverage rule in decision 3.
- **Reading the scope-record rows from their claim maps alone** (`recordClaims`, `unattendedClaims`, `heldClaims`). Rejected: held clauses keep each record named in its row's entry. AC2's case asserts that each reading equals its map's status.

## Revisit trigger

- REC.2 lands a seam a scope record waits on (INJ-02g's or INJ-02p's), answers D-T103c-1, D-T94n-2, D-T103d-1 or D-T103e-1, or settles either finding.
- T121's GATE-LIVE-1 cells (CELL-02a, -02b, -02d) land.
