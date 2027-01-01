# ADR-466: LV-10's leg reports, the regenerated claims, AC9 and AC8 in memory, and the request gate's race

- **Status:** Accepted
- **Date:** 2026-12-31
- **Ticket:** T105h, chain row 109h, under ruling 1 and worker ruling 1 for T105h.
- **Requirement ids:** none. The contract stamps none; LV-10's rows close at `live-executed` only in T105i's paid runs.
- **Spec:** nothing changes in the spec, a schema, the registry, `contracts`, the catalogue or any package source. There is no new refusal code, package export, dependency or version move. Only `reference-agent`'s test code changes. New: `test/legs/lv10-evidence.ts`, `test/copy-scan.ts`, `test/lv10-evidence.test.ts` and `test/legs/lv02-gate.test.ts`. One landed file changes: `test/legs/lv02-gate.ts` (T103's request gate, decision 13). Nothing is written under `docs/build/reports/`.
- **Builds on:** ADR-244 (the invariant checker), ADR-397 to ADR-399 (the leg report and SR-03's binding, the claim report, its regeneration), ADR-430 (`macosHeld`, `ticked`), ADR-440 and ADR-450 (binding by content, the hold cell, the claims over the earlier legs), and LV-10's own ADR-453, ADR-454, ADR-459, ADR-460, ADR-462, ADR-463 and ADR-465. It amends none of them.
- **Amends:** ADR-432, decision 4 (the IPC request gate), by decision 13 here.
- **Consumers:** T105h.1 (the real pre-flight) and T105i (the paid runs, whose reports and claims it writes into `docs/build/reports/lv10-g0/`).
- **Evidence:** the run ledger `docs/build/runs/T105h.md`; `test/lv10-evidence.test.ts`; `test/legs/lv02-gate.test.ts`.

## Context

T105 to T105g built LV-10's seven jobs, their conditions and entries, the collector, and the table that reads each of the 59 rows. This part turns a collected leg into evidence: one report a job, and the claims made from them beside the four earlier legs' reports. It makes no paid call.

LV-10 keeps more stores than an earlier leg: CELL-10b's snapshots, each `bin` step's own, INJ-10e's two and the required seed's. All of them share one scope id, so an id cannot tell one from another.

Running the seven jobs whole also showed a defect in the request gate that every engine child's job uses. A child sends `done` for one request, then its next `request`. When the job's process was busy and both arrived in one tick, `serveGate` judged the second before the job had counted the first closed. It refused the second as concurrent, and that run failed. With the job's event loop blocked 700 ms at a time, none of three `c10b` jobs completed.

## Decision

1. **One report a job** (`lv10Reports`), through `assembleLegReport` unchanged, with every cell bound to the build's artifact digest.
2. **Every store is named, checked and scanned.** The report lists each store `collectLv10` returned by its role, with its digest and what was read in it.
   - `collectLv10` copies the job's store before the job's entries run, and HOST-10v, HOST-10h, HOST-10r and two seeds run in that store afterwards. `withEntries` keeps it a second time, as `entries`. Without that copy those runs are in no store, and the report is refused.
   - The checker and the byte scan are clean over all of them. That includes the required seed's store, whose run has no terminal, and the kill snapshots, taken in mid-run.
3. **A run is bound by content (SR-03).** Its records' hashes must match those in the store its report names, and a kill's snapshot must hold the run up to its kill. A run or entry that is not there is refused as `store_unknown`. A HOST cell binds through `bindHostCell` to the build and to the digest of the store its job left, or is refused as `host_unbound`.
4. **An incomplete report holds.** `held` names each run, kill snapshot, entry or admission the job should have and does not, so no row of that job is claimed.
5. **Each wrapper is named** on its cells and its run (`LV10_USED`; D-FIX.7-1 (9)): the scripted slot for INJ-10n, `reissue` with its option for INJ-10w, INJ-10q's hold and clock, the cut in mid-stream, CELL-10b's aim, and HOST-10v's own. The hold on a `bin` step's first call exists only in the in-process form, so a packed `bin`'s step names none.
6. **What did not run is a scope record,** never a pass and never a cell that lists a row.
   - T105f's eight records go once, on the first job's report. INJ-10f's 529 is one of them and is never replayed.
   - INJ-10o is named on `wall` and INJ-10p on `cancel`, each with why it did not run (ruling 1, point 5).
7. **Every claim is T105g's reading.** The rows are listed by T104f's rule. Each report also carries one cell for the rows no run elicits and one for the eleven rows a clause holds, so a passing cell lifts neither: REQ-KRN-302's two replays pass, and the row stays `not-run`. The exit row holds by the claim report's own rule. LV-01's four bound rows take their LV-10 cells.
8. **The claims** (`lv10Claims`). LV-01's three, LV-03's two, LV-02's five and LV-05's four committed reports are copied byte-equal beside LV-10's seven, and `regenerateClaims` runs unchanged into the root it is given. The cases give it a per-test root.
   - At fixture, 21 rows pass, 26 are `not-run` and 12 hold, of 59. Of the spine's 14, 4 pass, 5 are `not-run` and 5 hold.
   - At GATE-LIVE-0, 114 of the 118 spine rows can be claimed.
9. **AC9.** A job off macOS 14.4 (23E214) at either end holds every row of the leg, and so does a build that changes within a job. While HUMAN-H2 or HUMAN-H3 is unticked, `lv10Withheld` gives the `P` row that withholds the live claims, gate pending. Both are signed, so no row opens.
10. **AC8 in memory.** The seven jobs run whole through `collectLv10`, one at a time and once for the case file: 33 runs with every placed condition, every entry and every cell. Every trial is scored, every egress decision is a denial, no request goes unanswered, and no key is found in any root or report.
    - `cost` is given one tariff for the job, whose rates are read as each run is charged. INJ-10j's run therefore meets Haiku 5.5's rates inside a whole job. T105g ran `cost` outside the collector for want of this.
    - No case moves the host's clock, so `wall` r2 waits out its `edit`'s own 30 seconds.
11. **The case file sits outside `test/legs/`.** It runs the byte scan, which `legs/public-import.test.ts` bars there. The contract names `legs/lv10-evidence.test.ts`, and this is the one departure from its paths. `copyScan` is a module of its own, so T105i's job file can use it.
12. **The real pre-flight is T105h.1's** (ruling 1, point 2), with AC5. Nothing of it is built here.
13. **The request gate waits for a finished request to close** (`serveGate`, amending ADR-432's decision 4). A request that arrives while one its child has reported done is still closing waits for that close, and is then judged as before. Two safeguards hold it to that:
    - It waits only when something is closing. With nothing closing, a request takes the landed synchronous path.
    - A request still waiting when `end()` is called or its channel is lost opens nothing: no grant, no count and no slot held. After `end()` it is answered `not_admitted` at `["gate"]`; after a lost channel there is no one to answer.

    What stays refused: a request that arrives while another is open and not reported done, and the second of two that arrive together. Each is refused `budget_exhausted` at `["limits","model-requests"]` and stops the job, never queued.

## Consequences

- T105i calls `withEntries` on each collected job, then `lv10Reports` and `lv10Claims`, with the live mode, its own placeholders and `copyScan`.
- The fixture reading says nothing about what a paid run will read. T105g's real form allows 23 rows to pass at most.
- The case file adds about a minute and a half to each Node line.
- LV-02's and LV-05's reports and readings do not move. No past paid hold came from the race (LV-02/3 was held by a provider's HTTP 400, FIX.20).
- T105i's paid `c10b` job no longer loses a trial to it.
- D-T105-1 is met in part and stays OPEN for T105i.

## Alternatives considered

- **Binding by store id.** Rejected: LV-10's stores share one, so any cell would bind to any store.
- **Recording what a report lacks without holding on it.** Rejected: T105i could then claim a row from a job that skipped an entry.
- **Listing INJ-10o and INJ-10p as `not-run` cells.** Rejected: their rows already read `not-run` or `hold` on the table's own cells, and a second cell would hide which condition is missing.
- **Waiting for every open request in the gate.** Rejected: that queues a concurrent request, which ADR-432 refuses.
- **Leaving the gate and only running the jobs one at a time.** Rejected: a busy job process alone brings the race out.

## Revisit trigger

- T105h.1 or T105i needs a store that `collectLv10` does not return, or reads one the checker refuses.
- A later part gives each store its own scope, so an id would tell them apart.
- REC.2 lands a seam that a scope record waits on.
