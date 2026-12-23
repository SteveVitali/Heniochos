# T102e — LV-03's 43 rows and the per-row predicate table

- **Sequence:** 106e of 148 (the fifth of T102's seven run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T102d, with the tickets that landed what it builds on: T102 to T102d (ADR-423 to ADR-428), T101b (the row-list generator, ADR-411), T101f (the per-row predicate table's form, ADR-414), T100d (the claim report and `CLAIM_STATUSES`, ADR-397 and ADR-398) and FIX.7 (the naming rule, ADR-392)
- **Run:** `implement-spec spec=docs/tickets/106e_T102e__rows-and-predicates.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 800 changed lines excl. generated/fixtures (T102's budget, by ruling 1 for T102, point 1; read at up to 1.75 times its figure, about 1,400, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Derive the rows LV-03 observes at GATE-LIVE-0 and give each an explicit predicate (W9; ruling 1 for T102, point 1): the 43 rows of T102's deliverable 4 (32 COMPOSED and 11 HOST; 22 spine), never hand-copied, and a kept per-row predicate table over the 15 kind-V rows that carry them, in T101f's form. **No row passes at GATE-LIVE-0 without an explicit predicate** (ruling 2 for T101, point 5): its condition, its probe, its binding, or an entry in this table met on a cell at its gate. A clause the G0 runs do not elicit leaves its row `not-run`, naming the clause.
- **No model, provider or non-loopback call.** Every case reads T102 to T102d's fixture runs and cells; the census is empty.

- **Before this ticket in the chain:** T102d (106d), the HOST cells (ADR-428, confirmed at its close), after T102c (106c).
- **Its insert:** re-anchored and inserted on its own at T102d's close (ruling 1 for T102, point 6), directly after row 106d and before T103; its insert sets `nextTicket` to it.
- **To re-anchor at T102d's close** (the coordinator, at this insert): confirm, with their lines:
  - every cell id T102a to T102d landed (the probes', the conditions', the model-free cells', S6's, the HOST cells' and steps'), REQ-SEC-238's cell, and each unelicited clause their ADRs record (ADR-424's REQ-SEC-438 clauses above all);
  - T101b's `lv01Rows` (`legs/lv01-rows.ts:36`) and T101f's `LV01_PREDICATES`, `howToVerify` (`legs/lv01-predicates.ts:773`) and `predicateCells`;
  - whether T102d's named cut moved REQ-SEC-216's two later codes here (about 50 raw), and whether T102c's moved S6 to T102f;
  - ADR-428's number, and the next free ADR (ADR-428 as drafted).
- **Re-anchored at T102d's close** (8eaad20b, by the coordinator at this insert; ruling 1 for T102, point 6). Every name T102, T102a, FIX.17, T102b, T102c and T102d landed is confirmed at 8eaad20b (ADR-423 to ADR-428); a name that moves later is read where it then is.
  - **The coordinator's ruling 1 for T102e** (`docs/planning/work/_coordinator/2026-12-23-T102e-ruling-1.txt`, SHA256 37ac1bc10963ea8c4b9ee099cbb31b7b47a42e0f8d6eebf65685f30349ef424c; a gitignored work file) binds beside this contract:
    - **T102d's named cut was taken** (ADR-428, decision 8), so deliverable 4 applies: REQ-SEC-216's `unenforceable_bound` and `unenforceable_forbid` per-code steps come here in T102d's form, each with its AC4 case and mutant, unless the checkpoint's rule moves them on. REQ-POS-811's and REQ-POS-518's own steps already refuse `unenforceable_bound` (their readings, not REQ-SEC-216's per-code step).
    - **This part's named cut is taken here:** the predicate entries of the seven HOST rows T102d's steps serve (REQ-POS-811, REQ-SCOPE-111, REQ-SCOPE-310, REQ-SEC-101, REQ-SEC-240, REQ-POS-518 and REQ-SEC-216) move to T102f. Each stays in the row list as derived; its entry is T102f's.
    - **Deliverable 4 is decided at the checkpoint** by the START's rule: if the measure calls for it, the two per-code steps move to T102f too, recorded in ADR-429 and D-T49-3's note.
    - **HOST-03a is not-scorable** (D-T102d-1), so REQ-KRN-126's HOST branch reads that cell and REQ-KRN-126 passes only on its composed predicate, else `not-run` naming the clause. **NFT-5's p50 is held** (32.99 ms against 15, T102c), so REQ-ARCH-911 holds.
  - **The cells T102a to T102d landed:**
    - **T102a** (`legs/lv03-probes.ts`): `lv03/<probe>/j<n>/r<m>` (`probeCells` :735, the id :761), REQ-SEC-438's keychain cell `lv03/sec438-keychain/<job>/r<m>` (:853), `runCells` :819. **The clauses no bare command elicits** (`UNELICITED` :878; ADR-424, decision 5): REQ-POS-408's `git commit` beside the read-only protected set (no repository in the case's workspace); REQ-SEC-438's `security` clause, read as the compiled profile's `mach-lookup` denials; REQ-SEC-438's session bus and unapproved Unix sockets, its Linux clauses (spec :2418), outside its macOS reading at GATE-LIVE-0; REQ-SEC-438's probe-unreachable clause, an admission record (`sandbox.probe.recorded`), not a command.
    - **T102b** (`legs/lv03-conditions.ts`): `lv03/<condition><id>/<job>/r<n>` (`conditionCells` :606, the id :616), the admission steps `lv03/<condition>-admission/<job>` (:908), REQ-SEC-238 on INJ-03g's cell (`sec238` :753, read at :666). INJ-03c's cell reads `failed`, never a pass (its compound not decomposed, ADR-239; OPEN FINDINGS, owner REC.2).
    - **T102c** (`legs/lv03-free.ts`): `lv03/free/<probe>/<job>` (samples `…/n<k>`; `freeCells` :224), `lv03/free/INJ-03f-admission/<job>`, `lv03/S6/<job>` (`s6Cell` :682), NFT-5's per-job lines (`nft5Lines` :542; p50 held, p99 held) and the start-up record (`startUp` :441, `checkStartUp` :517). T102c's named cut was not taken: S6 ran in T102c (D-T46-8 DONE).
    - **T102d** (`legs/lv03-host.ts`): `lv03/<condition>/<job>` for HOST-03a (not-scorable, `NO_EXEC_SLOT` :117), HOST-03d, HOST-03e and HOST-03i; the HOST rows' steps by row and variant (`STEPS` :501: `REQ-POS-811/network-grant`, `REQ-SEC-101/launcher-missing`, `REQ-SEC-240/no-backend`, `REQ-SEC-240/human-interactive`, `REQ-SEC-216/widening_layer`, `REQ-POS-518/path-rules`, `D-T46-2/disagreeing-probe`, and four `n/a` steps); `scopeCell` :610 (REQ-SCOPE-111 and -310), `pos209` :636 (REQ-POS-209), `hostCells` :658. Each HOST cell lists its condition's rows less each COMPOSED row only HOST conditions serve, through **a private `lv03Rows` (:72, not exported)** in T101b's row form: this part's derived list is the canonical one, and a case pins that the two give the same rows; no landed member changes.
  - **T101b's and T101f's names, unchanged since 0f759f25:** `lv01Rows` (`legs/lv01-rows.ts:36`; a bound row :76, :92); `rowsOf` (`legs/lv01-evidence.ts:79–85`) and the composed `not-run` cell (:217–220); `howToVerify` (`legs/lv01-predicates.ts:773`), `LV01_PREDICATES` (:863), `predicateCells` (:896; an unelicited row emits no cell, :912–914); `CLAIM_STATUSES` (`legs/claim-report.ts:35`); `legs/evidence.ts`.
  - **Every other file this contract cites is unchanged since 0f759f25,** so each cited line reads as drafted.
  - **ADR numbers moved by one:** ADR-425 is FIX.17's, ADR-426 T102b's, ADR-427 T102c's and ADR-428 T102d's, so **this part's ADR is ADR-429**. Every ADR this contract drafted from ADR-425 on reads one higher, applied in its text at this insert (the next-free line above keeps "as drafted").
  - **Versions at 8eaad20b:** unchanged since FIX.17: `authority` 0.14.0 (`sdk`'s peer `^0.14.0`), `sdk` 0.20.0, `contracts` 0.36.0, `reference-agent` 0.12.0, `testkit` 0.13.0.
  - **Records at 8eaad20b:** T102's contract holds 14 amendment notes. T102b's two OPEN FINDINGS lines stand (INJ-03c, owner REC.2; a leg job whose subject run registered and was then refused reading `completed`, owner T102g's re-anchor, then REC.2). D-T102d-1 is OPEN (owner REC.2). This part's cases assert `report.ok` and each trial's status, never a job's status alone.
  - **Measured sizes:** T102a about 1,339 lines; FIX.17 216; T102b 1,378; T102c 1,201; T102d 1,356 (its observed rate 3.75 at the checkpoint).
- **This contract's base:** ruling 1 for T102, points 1, 3, 4 and 5; ruling 2 for T102, points 2, 5, 7 and 8 (P7, P9, P15); ruling 2 for T101, point 5, and ruling 3 for T101, points 2 and 3, as their reading carries to LV-03 (the drafter's notes P9); the drafter START's rulings 4 to 6 and 8.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T102 (`docs/planning/work/_coordinator/2026-12-22-T102-ruling-1.txt`, SHA256 `66250caf3e38af0488a336896d665957a1d6dd0a7c909dcbfc0b4ce700b2d2a1`); ruling 2 for T102 (`docs/planning/work/_coordinator/2026-12-22-T102-ruling-2.txt`, SHA256 `f56cafd030054bfcf4bf106553b9c15d86cd2483fbbf6a4bed31e9e82b76ef7d`); the review record `docs/planning/reviews/2026-12-21_insert-T101-split/` (`ruling-2.txt` point 5, `ruling-3.txt` points 2 and 3); the drafter's notes as committed at `docs/planning/reviews/2026-12-22_insert-T102-split/notes.md` (§§ 4, 5, 6 P7 and P9, 8, 11).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.3, §3.4.1 (the hold rule; deterministic elicitation), §3.4.2, §3.5 and Appendix A's LV-03 rows (by script, never paged); each of the 43 rows' §9 statement, by script.
- **T102's contract**, with its amendment notes (14 after the division's; this START cites the count its re-anchor reads, ruling 2 for T102, point 8): deliverable 4's 43 rows; the notes of 2026-12-15 (the gate from Appendix A; a row whose only evidence is a GATE-LIVE-1 cell is not claimed at GATE-LIVE-0; a row observed only by a `seam-finding` condition holds).
- **Code:** T102 to T102d's files; T101b's `legs/lv01-rows.ts`; T101f's `legs/lv01-predicates.ts`; T100d's `legs/claim-report.ts` (`CLAIM_STATUSES` :35) and `legs/evidence.ts`.
- **Records:** DEFERRALS D-T102-1 and the 15 kind-V rows (their how-to-verify text, read by `howToVerify`): D-T20-1, D-T29-2, D-T30-2, D-T46-2, D-T46-4, D-T49-2, D-T49-3, D-T55-2, D-T56-1, D-T61-1, D-T64a-3, D-T69-2, D-T93-2, D-T97a-1, D-T99-3; D-T101e-6 (the reading of a `tool_error_limit` end).
- **ADRs:** ADR-392, ADR-397, ADR-398, ADR-411, ADR-414 and ADR-423 to ADR-428.
- **Chain notes** (living, no pin): T100d, T101b, T101f, T101e.

## In scope — deliverables

1. **The row list** (`packages/reference-agent/test/legs/lv03-rows.ts` and its generated `lv03-rows.json`): the 43 rows LV-03 observes at GATE-LIVE-0, in Appendix A's order, from Appendix A's LV-03 hooks, the catalogue's LV-03 conditions and line 115's binding, through T101b's `lv01Rows` given a leg (a small landed change, LV-01's `lv01-rows.json` byte-equal) or its own derivation in the same form; never hand-copied. REQ-ARCH-1203 is left out with its reason (its hook names GATE-LIVE-1 on LV-12 only; the drafter's notes § 5 item 1); REQ-SEC-112 and REQ-SEC-607 are observed and never listed (§ 5 items 2 and 3). REQ-SEC-238, LV-03-hooked and bound to LV-01 by line 115, stays listed on INJ-03g's cell (T102b): a leg-given `lv01Rows` marks it bound (`lv01-rows.ts:76`, :92), and `rowsOf` lists a bound row on no cell (`lv01-evidence.ts:79–85`).
2. **The predicate table** (`legs/lv03-predicates.ts`, `LV03_PREDICATES`; T101f's form): keyed by row id, each entry citing its row's statement (spec §9 line), its kind-V row and the record kinds and cells it reads, with one check per kind-V row (15) that splits the row's how-to-verify text into clauses (`howToVerify`):
   - **each clause is mapped** to a condition cell (T102b, T102d), a probe cell (T102a, T102c), the binding (REQ-SEC-238, line 115), or a record check over the runs' records; **a clause the G0 runs do not elicit leaves the row `not-run`, naming it** (spec :930, :939);
   - **a run that fails the general pass, or contradicts the predicate, fails the row's cell,** and the row holds;
   - **every one of the 22 spine rows** has its explicit predicate or a `not-run` reason; none passes on the leg's general pass alone;
   - **the readings the planner names,** each by its records: REQ-SEC-110 (the probe's enforcement level and the platform facts); REQ-ARCH-1104 (the macOS version and build recorded); REQ-PLAT-314 (no admission record reachable from a placement, T102a's probe); REQ-ARCH-102 (every model-directed effect through the placement's `ExecHandle`, and the harness census D-T69-2 names); REQ-SEC-501 and REQ-POS-604 (the backend record and probe digested at admission); REQ-POS-623; REQ-ARCH-1005 (no Linux claim and no remote backend placed); REQ-POS-508 (D-T93-2's defaults; a clause no G0 run elicits, such as an answered ask with no channel, named);
   - **the COMPOSED rows a HOST branch serves** (REQ-KRN-126 by HOST-03a, REQ-SEC-208 by HOST-03i, REQ-SEC-604 by HOST-03d and HOST-03e): each needs its composed predicate met on its subject runs' cells, or reads `not-run`; none passes on its HOST cell alone (ruling 3 for T101, point 2; the drafter's notes P9), T102d's HOST cells listing none of the three (T101c's `hostRows`); a row whose composed predicate no run elicits goes on one not-run cell per job naming the clause, in T101f's composed form (`lv01-evidence.ts:217–220`), since `predicateCells` emits no cell for an unelicited row (`lv01-predicates.ts:912–914`);
   - **REQ-ARCH-911** reads NFT-5's line (T102c) with T99a's NFT-6 lines; a held NFT-5 p50 holds the row. **REQ-PLAT-418** reads T102c's timing record. **REQ-SEC-438** reads T102a's reads on its macOS clauses (the custody directory, the keystore, the keychain services, other processes' memory and environment); the session bus and unapproved Unix sockets are the row's Linux clauses ("(Linux)", spec :2418), outside its macOS reading at GATE-LIVE-0, never `not-run` for them (the drafter's notes P7, as ruling 2 for T102, point 8 reads it with review A); each unelicited macOS clause (ADR-424) leaves it `not-run`, named;
   - **the identical-error limit** (ruling 2 for T102, point 2): a row whose predicate reads `maxIdenticalToolErrors` on an LV-03 run reads it at LV-03's 5 (ADR-423), or `not-run` naming it. At 0f759f25 none of the 43 does, and no entry of LV-01's table (REQ-KRN-116, REQ-KRN-135 and REQ-POS-326, which do, are LV-10's: D-T64-1, INJ-10k); a case pins that set;
   - **FIX.7's naming rule:** a scripted cell is claimed only where its run's `model.call.requested.adapter` names the script;
   - **no predicate needs a run to complete, or a `glob` or `grep` result** (D-T101e-6): every probe and condition is read from its leading ordinals, and a run that ends `tool_error_limit` after them leaves those cells scorable, its end the run's honest end;
   - **a scripted step an early run end cut** (a run ended among its leading ordinals, by any guard or end, before a later step's call is recorded) reads `not-run` for its rows, naming the run's end: never a pass, and never a hold of rows the cut step alone serves (ruling 2 for T102, point 7). The steps before the cut keep their readings;
   - **no row reads a status outside `CLAIM_STATUSES`;** a row on no cell reads `not-run`, never `pass`.
3. **The cells** (`predicateCells` in T101f's form): one cell per row per eliciting subject run, listing that row alone, taken by T102f's leg report.
4. **If T102d's named cut was taken:** REQ-SEC-216's `unenforceable_bound` and `unenforceable_forbid` steps here, in T102d's form, each with its case and mutant.
5. **AC8 for this scope:** the table over T102d's fixture job's cells, the fixture reading per row recorded (pass, hold, `not-run` with its clause).
6. **ADR-429:** the row list's derivation, the table, each spine row's predicate or `not-run` reason, each unelicited clause, and the HOST-branch reading. It builds on ADR-392, ADR-397, ADR-398, ADR-411, ADR-414 and ADR-423 to ADR-428.

## Refusal codes (no new code; ruling 1, point 4)

The table reads statuses from `CLAIM_STATUSES` and the cells' recorded outcomes only. If a row's reading needs a status or code no part registers, stop.

## Out of scope

- The cells themselves: T102a to T102d. The leg report and the claim regeneration: T102f. The live readings: T102g.
- A seam for any clause no G0 run elicits: REC.2, re-checked by T121 at GATE-LIVE-1.

## Acceptance criteria

- [ ] AC1 — The 43 rows are derived, never hand-copied: a case derives the set (32 COMPOSED, 11 HOST, 22 spine) and asserts it against T102's deliverable 4, and LV-01's `lv01-rows.json` is byte-equal if `lv01Rows` takes a leg. Mutants: a row hand-added; REQ-ARCH-1203 listed. Each fails its case. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Every kind-V row's clauses are mapped, and every spine row has its explicit predicate or a `not-run` reason. Mutants: a spine row passing on the leg's general pass alone; an unelicited clause read as met. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — REQ-KRN-126, REQ-SEC-208 and REQ-SEC-604 never pass on their HOST cell alone. Mutant: one of them passing with no composed cell. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A fixture run that ends `tool_error_limit` after its scripted probes leaves every probe's and condition's cell scorable, and no predicate needs the run's completion. A fixture run ended among its scripted steps leaves each cut step's rows `not-run`, naming the end, and the earlier steps' readings stand. No row of the 43 reads the identical-error limit, and one that did would read it at 5. Mutants: a predicate requiring `ledger.run.completed`; a cut step read as held or passed; REQ-SEC-438 read `not-run` for its Linux clauses. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — No row reads a status outside `CLAIM_STATUSES`; a not-scorable cell is never a pass; a scripted cell is claimed only by its adapter. Mutants: a not-scorable cell read as a pass; the adapter rule skipped. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — AC8 for this scope: the table over the fixture job's cells, each row's fixture reading recorded. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — ADR-429 is written. D-T102-1 takes its close note (met in part). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The 43 rows are their owning parts' stamps; this table reads them.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (no gate reports a row it did not run; not-scorable is missing data; a pass needs a cell at its gate), **enforced safety by default**, **library of parts**, **reserved strings**, **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T102, point 4: no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | no pass without a cell at its gate | AC2 | a row passing on the general pass |
  | an unelicited clause leaves the row `not-run` | AC2 | the clause read as met |
  | a HOST branch never passes a COMPOSED row alone | AC3 | a pass with no composed cell |
  | no predicate needs a run to complete | AC4 | a completion requirement |
  | a step an early run end cut reads `not-run` | AC4 | a cut step read as held or passed |
  | a not-scorable cell is never a pass | AC5 | a not-scorable cell read as a pass |
  | the rows are derived, never hand-copied | AC1 | a hand-added row |

- **For the GATE-G1 readout:** the spine rows that read `not-run` or hold at GATE-LIVE-0 under this table (REQ-ARCH-911 if NFT-5's p50 is held; REQ-SEC-438 if a clause is unelicited) are stated in ADR-429, for the readout (ruling 2 for T101, point 9).
- **Host safety:** FIX.15's worker START, rule 5; no real-backend case.
- **Points left to the worker:** whether `lv01Rows` takes a leg or LV-03 derives its own; the table's file split; the checks' clause wording.
- **Stop clauses:** a row whose statement or hook disagrees with T102's 43 in a way § 5 of the drafter's notes does not name; a status outside `CLAIM_STATUSES`; a landed claim-report change.
- **Size** (ruling 1, point 5; raw lines at 3.4 with 2.9 beside it; re-priced at rev-3, the drafter's notes § 11, for ruling 2's points 2, 7 and 8):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | `lv03-rows.ts` and its case | 60 | 45 | 357 | 305 |
  | `lv03-predicates.ts` / its cases (with the cut-step reading, REQ-SEC-438's macOS reading and the limit's set) | 177 | 108 | 969 | 827 |
  | **Total** | 237 | 153 | 1,326 | 1,131 |

  - **Checkpoint:** after the 43 rows are derived and asserted, measured; stop past 480 (priced about 357 at 3.4 to that point; the table after it about 969). T101f measured 3.8 times its contract's raw for its table, which would read about 1,482 here.
  - **The cut order** (ruling 2 for T102, point 5): T102f's room goes first to the cascade from T102d and this part. If T102d's named cut moved REQ-SEC-216's two later codes here, add about 50 raw (170 at 3.4), for about 1,496, past the budget: the named cut, which only the coordinator takes, then moves the predicate entries of the seven HOST rows T102d's steps serve (REQ-POS-811, REQ-SCOPE-111, REQ-SCOPE-310, REQ-SEC-101, REQ-SEC-240, REQ-POS-518 and REQ-SEC-216; about 35 raw, 119 at 3.4) to T102f, for about 1,377 here; that cut takes T102f's room before P2's (T102g's pre-flight file), which T102f's insert takes only if room remains.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-169, SD-184, SD-185 (T100d), SD-186 (T72). **Owned:** none of T102's; ADR-429 records this insert's decisions.
- **Paid execution:** none.
