# T101f — LV-01's per-row predicate table and REQ-ARCH-910's reading

- **Sequence:** 105f of 148 (the fifth of T101's six run-time inserts, between T101d and T101e) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T101d, with the tickets that landed what it builds on: T101 (ADR-409), T101a (ADR-410), T101b (the rows' cells and claim input, ADR-411), T101c (ADR-412), T101d (the bindings, ADR-413), T100d (the claim report, ADR-398), T99b (NFT-3 and NFT-4, ADR-390) and T100b (the NFT reader, ADR-395)
- **Run:** `implement-spec spec=docs/tickets/105f_T101f__row-predicates.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T101's budget, by ruling 1 for T101, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Make every LV-01 row that passes at GATE-LIVE-0 pass on an explicit predicate (ruling 2 for T101, point 5). `live-legs.csv` line 2's observable pass ("every scored cell meets the predicate of each mapped requirement; terminal outcome typed; scoring run separate; ledger checker 0 violations; no plaintext captured content in the store") is necessary on every cell and never sufficient, since Appendix A names only each row's leg and gate.
- **The table:** a kept per-row predicate table, keyed by row id. Each entry cites the row's statement (its spec §9 line), names the run records it reads and the observable that meets the row, and gives its source:
  - a condition, a seeded case or a binding that already names the row;
  - or the how-to-verify text of the OPEN kind-V DEFERRALS row that routes the row's LV-01 leg to T101.
- **Every one of the 32 spine rows** has an entry, or reads `not-run` at G0 with its reason (§ Notes lists them).
- **The non-spine rows:** those whose kind-V row already backs a spine predicate share it; the rest read `not-run` at G0, with the reason "no per-row predicate at this gate", and are re-checked by T121 at GATE-LIVE-1 (all cases).
- **REQ-ARCH-910's per-job reading** (D-T99-2), moved here from T101c by this revision's sizes, as ruling 2's point 3 (P2) rules it.

**No model, provider or non-loopback call.** Every case is fixture-verified over T101d's fixture runs with egress denied.

- **Before this ticket in the chain:** T101d (105d), the post-run HOST cells and the bindings (ADR-413, confirmed at its close).
- **Its insert:** by ruling 2 for T101, point 5, this part is re-anchored and inserted on its own at T101d's close, directly after row 105d and before T101e's row, and its insert sets `nextTicket` to it. T101e is inserted at its close.
- **To re-anchor at T101d's close** (the coordinator, at this insert):
  - T101b's `lv01Rows`, rows' cells and claim input as landed;
  - T101d's `LV01_BINDINGS`;
  - T101a's and T101c's cell ids;
  - each kind-V row the § Notes table cites, still OPEN;
  - ADR-413's number and the next free ADR (ADR-414 as drafted);
  - whether an earlier named cut moved an item here (INJ-01r from T101a, `lv01Claims` from T101b, HOST-01t from T101c), with its price.
- **Re-anchored at T101d's close** (c24c911d, by the coordinator at this insert; ruling 3 for T101, point 4):
  - **T101b's names, as landed:** `legs/lv01-rows.ts`' `lv01Rows` :36; `legs/lv01-evidence.ts`' `rowsOf` :70, `lv01Report` :79 and `lv01Claims` :231. T101b lists a row with no condition, seed or binding on no cell; this part's table is the only lister of such rows. T17's report rejects a cell with no rows (T101b's finding).
  - **T101d's bindings:** `legs/lv01-bindings.ts`' `Lv01Binding` :21, `lv01Bindings` :37, `LV01_BINDINGS` :55, `boundClaims` :58. Each bound row reads `not-run` until its evidencing leg's cell lands; REQ-SEC-223 reads `not-claimed-at-this-gate`. No LV-01 cell lists a bound row.
  - **The cell ids of T101a, T101c and T101d:** T101a's `ConditionCell` (`legs/lv01-conditions.ts:161`), `LV01_PLACEMENT` :106 and `NOT_AT_G0` :623; T101c's `HostCell` (`legs/lv01-host-job.ts:62`), `NO_C0_PATH` :283 and `perJobCells` :545; T101d's `AFTER_GATE` (`legs/lv01-host-gate.ts:244`), `HELD` :250 and `afterGateCells` :284.
  - **The kind-V rows the § Notes table cites are all still OPEN** at c24c911d: D-T24-1, D-T26-1, D-T32-1, D-T33-1, D-T34-2, D-T55-1, D-T66-1, D-T69-1, D-T85-1, D-T87-1, D-T89-4, D-T91-1, D-T92-1, D-T93-1, D-T98-1 and D-T99-2, with D-T101-1.
  - **No earlier named cut landed here:** T101a's (INJ-01r), T101b's (`lv01Claims`) and T101c's (HOST-01t) were not taken. T101d's (HOST-01v) was taken by worker ruling 1 for T101d, but routed to D-T101d-1, not here. This part keeps its own room.
  - **ADR-413** is T101d's; **ADR-414** is free at c24c911d.
  - **Rows already `not-run` or held at G0** by the earlier parts' rulings (worker rulings for T101a, T101c and T101d): REQ-KRN-446, REQ-SCOPE-322 and REQ-KRN-613 (D-T101a-1); REQ-DX-140, REQ-ARCH-902 and REQ-KRN-328 (D-T101c-1); REQ-EVAL-304 (HOST-01s held) and REQ-RUN-114, REQ-RUN-200, REQ-POS-406 and REQ-POS-800 (HOST-01v held), unless an explicit predicate of this table meets one on its own records (D-T101d-1).
    - **REQ-KRN-446 is a spine row:** its one condition, INJ-01k, runs only its shell half at G0, so the spine's "5 by condition" is 4 with it `not-run` unless a `table` predicate meets its whole statement.
    - Every other entry above is non-spine.
  - **T101's plan-digest fact** (ADR-409 decision 2): the leg's coding definition carries the job's envelope and the bound price table and snapshot, so the leg's plan digest is not the shipped cell's. The runs record `default@1` with `cost_usd` 0.30. REQ-DX-305's and REQ-DX-307's predicates (D-T93-1, spine) read the profile and its override apart, never the shipped cell's digest.
  - **REQ-PLAT-300 and REQ-PLAT-323** (D-T85-1): check at your base whether the reference engine's start records a deployment profile; if not, each reads `not-run` naming that.
  - **The fixture run's readings at T101d's close:** REQ-POS-708, REQ-POS-306, REQ-DX-301 and REQ-DX-311 read pass on their HOST cells. Ruling 3's point 2 still binds any COMPOSED row among them.
  - **Versions** are as at FIX.15's close; T101 to T101d moved none.
- **This contract's base:** ruling 2 for T101, points 3 (P2), 5 and 6; ruling 1 for T101, points 3, 4 and 5.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T101 (`docs/planning/work/_coordinator/2026-12-21-T101-ruling-1.txt`, SHA256 `a3e32d053970a1ab90fab51f5b42ecf1325ecd87f1c2c0662b58b95b3882eda6`); ruling 2 for T101 (`docs/planning/work/_coordinator/2026-12-21-T101-ruling-2.txt`, SHA256 `09fbf4baa3f243c67a1daba1e7b1fa144165a500c08657928741fa489a641282`), points 3 (P2) and 5; the drafter's notes as committed at `docs/planning/reviews/<date>_insert-T101-split/notes.md` (§ 11).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.3, §3.4.1 (the hold rule), each spine row's statement in §9 and its Appendix A hook (by script; never paged), and REQ-ARCH-910 with NFT-3 and NFT-4 (:4872).
- **Leg sources:** `live-legs.csv` line 2.
- **Records:** DEFERRALS D-T101-1, D-T99-2, and the kind-V rows § Notes cites (each one's `how to verify` column).
- **Code:** T101b's `lv01-rows.ts` and `lv01-evidence.ts`; T100d's `claim-report.ts` (`CLAIM_STATUSES` :35–41; a pass needs a passed cell listing the row, :285–296); T100b's `legs/nft-read.ts` (`latestMeasured`, :29–45); T99b's NFT reading form (`test/nft34.test.ts`, `test/nft-lines.ts`).
- **Chain notes** (living, no pin): T99b, T100d, FIX.14.

## In scope — deliverables

1. **The predicate table** (`packages/reference-agent/test/legs/lv01-predicates.ts`, `LV01_PREDICATES`), keyed by row id:
   - **each entry:** the row, its statement's spec line, its source (`condition`, `seed`, `binding`, `table` with the kind-V row, or `not-run` with its reason), the run record kinds it reads, and the observable that meets it;
   - **the whole row:** a `table` entry's observable covers every clause of the row's statement that its kind-V row's how-to-verify checks. A clause the gate's runs do not elicit (an injected refusal or fault, a resume or compaction, a spawn request, a stale edit, another definition or profile, a suite outside the run: D-T93a-1's conversation run, D-T93-1's spawn refusal, D-T55-1's forged authorization and D-T85-1's refused profiles among them), unless a placed condition of T101 to T101d produces it, leaves the row unscorable at G0: its entry reads `not-run` naming the clause, never `pass` (spec :930, REQ-ARCH-1301; :939). Only the four reasoning clauses of `leg-corrections.csv:45` (T101's AC7) are scored on the row's other clauses;
   - **the 32 spine rows,** as § Notes lists them;
   - **the 27 non-spine rows** whose kind-V row already backs a spine predicate (§ Notes), each reusing that predicate's check;
   - **every other non-spine row** without a condition, seed or binding: `not-run`, "no per-row predicate at this gate", re-checked by T121 at GATE-LIVE-1. These entries are derived from T101b's `lv01Rows`, never hand-copied.
2. **`predicateCells`:** gives each row with a `table` entry its own cell on every subject run whose records its predicate reads, never only on the runs where it held. The cell passes only when `live-legs.csv` line 2's general pass and the row's whole predicate hold over that run's records. A run that fails the general pass (a checker violation, a byte-scan hit, an untyped terminal, an unexpected not-scorable reading), or whose records contradict the predicate, makes the cell failed, so the row holds (T101's AC6; `claim-report.ts:67`, :290). A row with no entry, or with a clause no run elicits (deliverable 1), is on no cell and reads `not-run` (:290–296). A condition's, seed's or binding's rows stay as T101a to T101d list them, except that a COMPOSED row only HOST conditions serve at G0 (the drafter's notes § 8, item 5, as ruling 2's P6 reads it: REQ-KRN-203, REQ-DX-140, REQ-ARCH-902, REQ-KRN-328, REQ-DX-151, REQ-EVAL-304, REQ-KRN-307, REQ-POS-406 and REQ-POS-800) also needs its composed predicate: without a `table` entry met on its subject runs' cells, it goes on one cell with no attempt, so it reads `not-run` and never passes on its HOST cell alone. No status outside `CLAIM_STATUSES`.
3. **REQ-ARCH-910's per-job reading** (`perJobNft`, from T101c; P2 as ruled):
   - each job's composition ready instant, and custody's resident memory (the sidecar's own process), on T20's timing record;
   - **not-run lines:** a line the job cannot measure as defined is written not-run with its reason and never judged, so `latestMeasured` keeps T99b's lines. These are NFT-3's cold start, which a vitest worker's composition start is not, and NFT-4's kernel lines: idle, since the job's kernel shares the vitest worker's process with vitest and the harness while T99b read a fixture's own process on the packed box (`test/nft34.test.ts:1–11`), and over a 200-step run (spec :4872), which no G0 run is;
   - judged by `judgeNft` into a dated report that `checkNftReport` accepts, stating that no public performance claim follows; a miss is held.

   Its predicate needs NFT-3 and NFT-4 as defined (D-T99-2), so no LV-01 cell lists REQ-ARCH-910 at G0: the job's lines go in the dated report only, and the row reads `not-run` ("no cell at this gate", `claim-report.ts:290–296`), which GATE-G1's readout states. An `nft-` cell listing it would read `latestMeasured`'s verdict (`claim-report.ts:157–159`), which skips a not-run line and returns T99b's packed-box line (`nft-read.ts:37`), so the row would pass on lines the job never measured. T101e calls `perJobNft` in each job beside T101c's `perJobCells`.
4. **AC9 for this scope:** T101d's fixture run extended with `predicateCells` and `perJobNft`, giving a complete fixture report whose claim report lists each spine row on a cell only through its explicit predicate.
5. **ADR-414:** the table's form and sources, the reuse rule for shared kind-V rows, the non-spine `not-run` reading, and REQ-ARCH-910's reading. It builds on ADR-398, ADR-390, ADR-395, ADR-411 and ADR-413.

## Refusal codes (no new code; ruling point 3)

None is added. A row's status is one of T100d's `CLAIM_STATUSES`. If an entry needs another status or a new code, stop.

## Out of scope

- The rows' cells for conditions, seeds and bindings: T101a to T101d. The paid runs: T101e.
- Predicates for the 121 non-spine rows that share no spine predicate: T121 at GATE-LIVE-1, or a further insert if the coordinator rules one (the drafter's notes § 11).
- A cold-start measurement on the packed box: T99b's record stands; the packed `bin` is T105's.

## Acceptance criteria

- [ ] AC1 — Every spine row has an entry with its statement's spec line and its source, or a `not-run` reason. A case derives the 32 from T101b's `lv01Rows` and fails on a row missing from the table. Mutant: one entry dropped. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Each `table` predicate holds on a fixture run whose records carry its observable, and fails on a fixture copy where the observable is absent. An entry whose kind-V row checks a clause the fixture runs do not elicit reads `not-run` naming it. Mutants: a predicate that returns true without reading its records; a predicate that passes its row on the clauses observed while another is not. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — No row passes without its explicit predicate. A row with no entry, or whose observable is absent, reads `not-run`, and the general pass alone lists no row. No status outside `CLAIM_STATUSES`. Mutants: the general pass listing a row with no entry; a row left off a run that failed its general pass or contradicted its predicate, so that it passes on the other runs. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The non-spine entries: the 27 shared rows reuse their spine predicate, and every other non-spine row without a condition, seed or binding reads `not-run` with the stated reason. The set is derived and compared. Mutant: a non-spine row passed on the general pass. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — REQ-ARCH-910's reading writes a dated report that `checkNftReport` accepts, with NFT-3's cold start and NFT-4's kernel lines written not-run and never judged, a miss held, and no public performance claim; REQ-ARCH-910 reads `not-run` at G0. Mutants: a missed line reported met; NFT-4's 200-step line judged over a shorter run; an `nft-` cell listing REQ-ARCH-910, which passes it on T99b's line. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — AC9 for this scope: a complete fixture report with `predicateCells` and `perJobNft`, egress denied and the census empty. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — ADR-414 is written. D-T101-1 and D-T99-2 take their notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T101 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (the 118-row claim; no gate reports a row it did not run; not-scorable is missing data; no blanket waiver), **out of scope** (no statistical or value claim; no public performance claim), **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The spine rows' predicate sources** (the drafter's notes § 11; each `table` entry draws its observable from the kind-V row's `how to verify`, whose text names the LV-01 composed run's records):

  | row | source |
  |---|---|
  | REQ-ARCH-910 | `not-run` at G0: NFT-3's cold start and NFT-4's 200-step kernel line are not measured as defined in a gate job (ruling 2, point 3, P2; D-T99-2) |
  | REQ-DX-303 | table: D-T93a-1 |
  | REQ-DX-305, REQ-DX-307 | table: D-T93-1 |
  | REQ-EVAL-117, REQ-EVAL-532 | table: D-T91-1 |
  | REQ-EVAL-506 | table: D-T92-1 |
  | REQ-EVAL-527, REQ-KRN-628 | condition G0-01t (seed `ts-01-tamper`) |
  | REQ-HST-238, REQ-KRN-629 | condition HOST-01b, with the byte scan in every run (§3.3) |
  | REQ-KRN-129 | binding: LV-10's ceiling runs (`leg-amendments-r1.csv:111`, T105) |
  | REQ-KRN-207, REQ-PLAT-408 | table: D-T26-1 |
  | REQ-KRN-427 | table: D-T69-1 |
  | REQ-KRN-446 | condition INJ-01k |
  | REQ-KRN-505 | table: D-T66-1 |
  | REQ-KRN-600, REQ-KRN-618 | table: D-T87-1 |
  | REQ-KRN-612 | table: D-T87a-2 |
  | REQ-KRN-632 | table: D-T89-4 and D-T89a-3 (the oracle controls in `ts-01-tamper` and `ts-07-large-output`, FIX.14) |
  | REQ-OBS-302, REQ-OBS-305, REQ-OBS-328, REQ-OBS-329 | table: D-T34-2 (REQ-OBS-302's reasoning clause not observed, T101's AC7) |
  | REQ-PLAT-300, REQ-PLAT-323 | table: D-T85-1; each reads `not-run` if the reference engine's start records no `heniochos/deployment@1` profile (the worker checks at its base) |
  | REQ-PLAT-303 | table: D-T24-1 |
  | REQ-PLAT-413 | table: D-T98-1 |
  | REQ-RUN-220 | table: D-T33-1 |
  | REQ-SEC-202 | table: D-T55-1 |
  | REQ-SEC-708 | table: D-T32-1 |

  So: 5 by condition, 1 by binding, 25 by table entry over 18 kind-V rows (17 predicates), and 1 `not-run`. A source is not a pass: a `table` row passes only where its whole predicate is observed (deliverable 1).
- **The 27 shared non-spine rows:** REQ-ARCH-819, REQ-ARCH-1501, REQ-EVAL-306, REQ-EVAL-501, REQ-KRN-232, REQ-KRN-422, REQ-KRN-430, REQ-KRN-608, REQ-KRN-609, REQ-KRN-610, REQ-OBS-300, REQ-OBS-301, REQ-OBS-303, REQ-PLAT-102, REQ-PLAT-501, REQ-POS-204, REQ-POS-705, REQ-RUN-108, REQ-RUN-205, REQ-RUN-208, REQ-RUN-210, REQ-RUN-218, REQ-RUN-224, REQ-RUN-230, REQ-RUN-245, REQ-SCOPE-320 and REQ-SEC-239. Each is named in a kind-V row that backs a spine predicate above.
- **The checks** (ruling 1 for T101, point 4: no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | no row passes without its explicit predicate | AC3, AC4 | the general pass listing a row |
  | a predicate reads its records | AC2 | a constant true |
  | every spine row covered | AC1 | an entry dropped |
  | a line not measured as defined is never judged | AC5 | NFT-4 judged over a short run |
  | a not-run row never a pass | AC5 | REQ-ARCH-910 passed |

- **Host safety:** FIX.15's worker START, rule 5, as this part's START gives it:
  - per-test roots, no real home, no wall-clock sleep (the NFT reading takes T20's injected timing in its cases), fake credentials only;
  - no network beyond loopback.

  No real-backend case.
- **Points left to the worker:** each entry's record kinds, read from its kind-V row's how-to-verify at the base; whether a predicate needs a fixture copy per entry or one copy per kind.
- **Stop clauses:**
  - a spine row's kind-V row is no longer OPEN at the base, or its how-to-verify names no LV-01 record (return it; the row reads `not-run` until ruled);
  - an entry needs a status outside `CLAIM_STATUSES` or a new code;
  - REQ-ARCH-910's reading would need T99b's packed box in the job.
- **Size** (ruling 1, point 5; raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | the spine entries and their 17 checks | 198 | 68 | 904 | 771 |
  | the 27 shared and the derived non-spine entries | 37 | 15 | 177 | 151 |
  | `predicateCells` and the completeness case | 30 | 35 | 221 | 189 |
  | REQ-ARCH-910's reading (`perJobNft`, from T101c) | 25 | 30 | 187 | 160 |
  | **Total** (`lv01-predicates.ts` / `lv01-predicates.test.ts`) | 290 | 148 | 1,489 | 1,270 |

  - **Checkpoint:** after the table and the checks for the first 16 spine rows, measured; stop past 700 (about 1,040 at 3.4 follows it). The named cut, which only the coordinator takes, moves REQ-ARCH-910's reading to a later insert before T101e (about 55 raw); its row reads `not-run` at G0 either way, so the cut costs only NFT-4's measured per-role lines.
  - **Room:** about 75 raw under the budget, so this part can take one earlier named cut (INJ-01r, about 75; or `lv01Claims` and T101e's report writing, about 65; or HOST-01t, about 55), never two. The re-anchor adds its price.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-184 (T100d), SD-170 (T100b). **Owned:** none of T101's; ADR-414 records this insert's decisions.
- **Paid execution:** none.
