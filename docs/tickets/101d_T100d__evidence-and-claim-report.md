# T100d — Evidence assembly, the SR-03 binding and the claim report

- **Sequence:** 101d of 148 (the fourth of T100's five run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T100c, with the tickets that landed what it builds on: T17 (the evidence vocabulary, coverage join and `RoundOneExit`; SD-043, SD-044, SD-183), T72 (the checker and byte scan, SD-186, ADR-244), T94n.6a (the three-pass composed scan, ADR-356), T96c (the reference agent's test byte scan), T1 (the check-result record, SD-002), T100 (ADR-393), T100b (ADR-395) and T100c (ADR-396)
- **Run:** `implement-spec spec=docs/tickets/101d_T100d__evidence-and-claim-report.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 950 changed lines excl. generated/fixtures (the coordinator's drafter START for the T100 split; read at up to 1.75 times its figure, about 1,662, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build T100's deliverables 4 and 5:
- **the leg report:** per-leg evidence assembly (SD-169), bound to the composed build's artifact digest and the run's stores, with T72's checker and byte-scan results attached;
- **SR-03 (SD-185):** HOST and CI cells bound to the LV-01 gate run's build and stores;
- **the claim report (SD-184):** the GATE-LIVE-0 per-requirement report, over T17's coverage join, taking each row's leg, kind and gate from the amended spec, with Appendix A governing, and each condition's cells through T100's catalogue bindings.

The composed byte scan gains its record and blob passes in the reference agent's own test support (direction 8). It makes no model call and answers no gate.

- **Before this ticket in the chain:** T100c (101c), the leg job and its journal (ADR-396, confirmed at its close, 412b3152; see the re-anchor below); T100's catalogue (ADR-393); T100b's record and NFT reader (ADR-395).
- **This contract's base:** ruling 1 for T100, the D4/D5 row, and the drafter START's ruling 4, directions 7 and 8; the coordinator's ruling 2 for T100 (`docs/planning/work/_coordinator/2026-12-14-T100-ruling-2.txt`, SHA256 `88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42`), points 2, 3, 5 and 8.
- **Its insert:** by ruling 2's point 15, this part is re-anchored and inserted on its own at T100c's close, directly after row 101c and before HUMAN-H2, and its insert sets `nextTicket` to it.
- **Re-anchored at T100c's close** (412b3152, by the coordinator at this insert):
  - **T100c's journal,** confirmed at `packages/reference-agent/test/legs/job-journal.ts`: `LegEvent` (:18), `LegJournal` (:51) and `openLegJournal` (:90). The file is `{ journal: "reference-agent.leg-job-journal", schemaVersion: 1, cap, book, events }`, and an admission event records the stamp and cases of the record it admitted over (ADR-396). The leg job is in `legs/jobs.ts` (`LEG_LIMITS` :44, `admitLegJob` :283), and `testkit` is 0.13.0 with `JobJournal` exported.
  - **T100b's record and reader:** `RECORD` (`legs/preregistration.ts:26`), `preregistration` (:153) and `checkPreregistration` (:263); `latestMeasured` (`legs/nft-read.ts:29`).
    - The conditional rows' G0 scope comes from the latest committed record, found by T100c's rule: `preregistrationRecords()` (`legs/jobs.ts:189`), newest accepted stamp.
    - The record brings REQ-POS-708 (HOST-01c) into G0 scope, and leaves the other six conditional rows out (ADR-395).
  - **T17's evidence vocabulary at the head:** `packages/testkit/src/evidence.ts` (`EvidenceCell` :97, `EvidenceReport` :115, `NOT_SCORABLE` :137, `validateReport` :376), unchanged by T100c.
  - **The OPEN FINDINGS this report cites** (`docs/build/LEDGER.md § OPEN FINDINGS`):
    - T100's line of 2026-12-14 (INJ-02h and INJ-04r, two `seam-finding` conditions without a composed seam);
    - FIX.7's seam lines;
    - T100b's line of 2026-12-15 (REQ-EVAL-304's removal arm has no live evidence on the composed eval path).
  - **The record's unobserved arms.** T100b's record names REQ-ARCH-820's zero-assertion arm as observed live only at GATE-LIVE-1, and REQ-EVAL-304's removal arm as held at fixture level and observed live at neither gate.
    - The claim report carries both statements beside their rows, citing the record and, for REQ-EVAL-304, T100b's OPEN FINDINGS line.
    - Neither arm counts as observed live. A row's status still comes from its cells, as § Deliverable 5 gives.
    - A case holds this, and its mutant drops a statement.
  - **No host path in a report.**
    - Run records hold absolute host paths: a run's `cwd`, and the host's grant paths in plain form in every run's `authority.grants.bound` (FIX.8's review; on a real host, Node's bin directory among them).
    - A `LegReport` and the claim report copy no such path. Where a reported field would hold one, it is written as a placeholder (`<eval root>`, `<node bin>`) or left out.
    - A case assembles a report over fixture records that hold an absolute path, and finds none in its output. Its mutant copies the path.
  - **ADR numbers:** ADR-397 and ADR-398 are the next free (ADR-396 is T100c's). `legs/public-import.test.ts` checks its source list with `arrayContaining` (ADR-394), so this ticket's new files under `test/legs/` need no edit there.

## Load (read these — do not re-read others)

- **Rulings:**
  - ruling 1 for T100 (`docs/planning/work/_coordinator/2026-12-13-T100-ruling-1.txt`, SHA256 `9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3`);
  - the drafter START (`docs/planning/work/_coordinator/2026-12-14-T100-split-drafter-2-start.txt`, SHA256 `99e76b8273d82af413160a34a52606da17df04503640681f9670c3179e22f1ed`);
  - the coordinator's ruling 2 for T100 (`docs/planning/work/_coordinator/2026-12-14-T100-ruling-2.txt`, SHA256 `88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42`);
  - the drafter's notes as committed (§6 C7, C8, C9; §7; §8 P3, P5; §11).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`):
  - §3.3 (the 118 spine rows; the spine's 178);
  - §3.4.1 (the hold rule);
  - §3.4.2 (the ten rows decided at exit; REQ-SEC-435 at T115);
  - §3.5 (SR-03);
  - Appendix A (queried by script, never paged);
  - REQ-ARCH-1300, REQ-ARCH-1202, REQ-ARCH-1212.
- **Leg sources:** `leg-amendments-r1.csv` lines 109–119 (the bindings); `CONVENTIONS.md` §9.2.
- **Code:**
  - `packages/testkit/src/evidence.ts` (`EvidenceCell` :97, `EvidenceReport` :115, `NOT_SCORABLE` :137, `validateReport` :376);
  - `packages/testkit/src/coverage.ts` (`parseRequirementIndex` :47, `LiveBinding` :93, `parseHook` :159, `joinCoverage` :193);
  - `packages/ledger/src/invariants.ts:108` (`checkLedger`);
  - `packages/ledger/src/scan.ts:46`, :53 (`storeFiles`, `scanStoreFiles`, through `@heniochos/sdk`'s `ledgerSqlite`);
  - `packages/sdk/test/scan-support.ts` (T94n.6a's three passes, read for form only, never imported);
  - `packages/reference-agent/test/byte-scan.ts` (T96c's two passes);
  - the registered `outcome.not-scorable-reason@1` values.
- **Records:**
  - DEFERRALS D-T70-1, D-T89a-2, D-T91-2, D-T95a-1, D-T95b-1, D-T99-1 and D-T100-1;
  - `00_MANIFEST.md § Milestone gates` (GATE-G1's conditions), `§ Cross-cutting invariants`.
- **Chain notes** (living, no pin): sections T17, T72, T99a, Records.

## In scope — deliverables

1. **The leg report** (`packages/reference-agent/test/legs/evidence.ts`, `assembleLegReport`; SD-169), one `LegReport` per leg, a harness envelope that holds T17's `EvidenceReport` unchanged (it must pass `validateReport`, whose closed keys, `evidence.ts:138`, admit no binding) beside:
   - bound to the composed build's artifact digest and the run's stores;
   - T72's `checkLedger` result and the byte-scan result attached for every store the leg touches;
   - the job's journal entry (T100c) attached by reference;
   - the LV-12 binding fields (`sourceSha` and the helper digest) present and validated, for T120.
   
   Cells designed to be not-scorable are counted separately, never tagged in T17's cells, whose attempt keeps the reason `not-scorable` (a not-run `unavailable`, `evidence.ts:284`): the envelope lists each by condition id with the registered `outcome.not-scorable-reason@1` value its catalogue entry names as expected. They are: the case whose tests cannot start, INJ-01g when the model issues no parallel calls (its seeded case is T100a's variant, outside the three gate cases), and HOST-01s's timed-out instrument. Any other not-scorable cell holds its row. A not-scorable cell is never counted as a pass.
2. **The SR-03 binding** (`bindHostCell`; SD-185). HOST and CI cells bind to the LV-01 gate run's build and stores at the same gate. A cell bound to a different build or store is refused. HOST-01q's cells (D-T95a-1, D-T95b-1) and the SR-03 rows of D-T70-1, D-T89a-2 and D-T91-2 bind through it.
3. **The composed byte scan (direction 8).** `test/byte-scan.ts` gains T94n.6a's other two passes, each with its positive control, beside its path and store-file passes:
   - every TEXT column of every committed record, through `node:sqlite`;
   - every stored blob whole.
   
   The caller supplies each canary in every encoding searched (ADR-244). `sdk`'s test support is never imported (T100's public-import check), and `sdk` exports nothing new.
4. **The claim report** (`legs/claim-report.ts`, `claimReport`; SD-184), over T17's coverage join.
   - **Each row's leg, kind and gate** come from the amended spec's part tables and Appendix A. Appendix A governs (gap MAP-LEGS 10), and `requirement-map-proposals.md` is never read.
   - **Each row has one status:** `pass`, `hold`, `expected-not-scorable`, `not-run` or `not-claimed-at-this-gate`, with its cells.
   - **Each condition's cells** are read through T100's catalogue entries and the bindings at `leg-amendments-r1.csv:109–119`.
   - **The seven conditional rows** take their G0 scope from T100b's record, never from `parseHook` alone.
   - **The spine** is derived from the part tables' hook cell (C9). The derived count must equal 178, and at most 118 are claimed at GATE-LIVE-0.
   - **The ten rows of §3.4.2** are reported unscorable, decided at round-1 exit, never passed: REQ-ARCH-802, REQ-ARCH-908, REQ-SEC-714, REQ-POS-102, REQ-POS-412, REQ-SEC-218, REQ-ARCH-215, REQ-KRN-553, REQ-ARCH-810, and REQ-KRN-213, even with HOST-05f's export-branch cell present.
   - **A row whose only evidence is bound to a GATE-LIVE-1 cell** is handled as T100's AC5 states:
     - if Appendix A puts it at G1 only, it is `not-claimed-at-this-gate`;
     - if Appendix A puts it at G0 but its binding names a GATE-LIVE-1 cell only, it is also `not-claimed-at-this-gate`, its entry citing the hook and the binding. Today these are REQ-SEC-223 (Appendix A :7108; `leg-amendments-r1.csv:119`) and REQ-SEC-620 (:7273; :109). Neither is a spine row, so the 118 is unaffected.
   - **A condition whose catalogue entry is `seam-finding`** (FIX.7 left it no slot; ruling 2, point 2) is never run, and nothing stands in for it:
     - a GATE-LIVE-0 row it alone would observe is `hold` at GATE-LIVE-0, its entry citing the finding that T100's close entered in the LEDGER's OPEN FINDINGS;
     - a conditional row the record leaves out of scope, such as INJ-01a's, is `not-claimed-at-this-gate`.
   - **An injection's naming** (ruling 1 for FIX.7, points 2 and 3). A cell over scripted content is claimed only when the run's record names the script, by its adapter identity in `model.call.requested`. A cell over a hold, re-issue or timing wrapper (INJ-02i, INJ-05k, INJ-10n, INJ-10w; HOST-10v's timing wrapper, ruling 2 for FIX.7, point 2) is claimed with the wrapper's use named in the `LegReport`, since its content is the provider's. A cell that meets neither is `hold`.
   - **A pass is refused for a row with no cell at this gate.**
   - **An NFT verdict** is read through T100b's `latestMeasured`.
5. **The regeneration command** (`legs/regenerate-claims.ts`). It is the kept command each of T101 to T107 runs over the evidence so far. The regeneration after T107 is GATE-G1's readout input.
6. **The records:**
   - ADR-397 (SD-169, SD-185) and ADR-398 (SD-184, recording REQ-SEC-223's and REQ-SEC-620's hook and binding mismatch);
   - notes on D-T70-1, D-T89a-2, D-T91-2, D-T95a-1, D-T95b-1, D-T99-1 and D-T100-1, and one kind-D row for REC.2 on that mismatch.

## Out of scope

- The checker, its invariant set and T72's scan: T72, unchanged.
- The evidence vocabulary and coverage join: T17, unchanged, with no new key on `EvidenceReport`.
- The record and reader: T100b. The catalogue: T100. The dry runs: T100e.
- The GATE-G1 readout and any gate answer: the operator's.

## Acceptance criteria

- [ ] AC1 — T100's AC4:
  - a fixture leg report is bound to the build's artifact digest and its stores, and carries T72's checker and byte-scan results;
  - a seeded checker violation and a seeded plaintext canary each make the report hold, including a canary split across an overflow page, caught only by the blob pass;
  - HOST and CI cells bound to a different build or store than the LV-01 gate run are refused;
  - the LV-12 binding fields validate;
  - an expected not-scorable cell is counted separately and holds nothing, and an unexpected one holds its row.
  
  Each of the four passes has a positive control. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — T100's AC5:
  - the claim report over a synthetic evidence set derives each row's leg, kind and gate from the amended spec and reports every row with exactly one status and its cells;
  - it refuses a pass for a row with no cell at this gate, and counts at most 118 spine rows out of a derived 178;
  - it reports the ten rows unscorable, decided at exit, never passed (REQ-KRN-213 so even with HOST-05f's cell);
  - it reports a row whose evidence is bound only to a GATE-LIVE-1 cell `not-claimed-at-this-gate`, REQ-SEC-223 and REQ-SEC-620 among them (Appendix A at G0, binding at G1 only), each entry citing its hook and binding;
  - it reports a GATE-LIVE-0 row observed only by a `seam-finding` condition `hold`, citing the finding;
  - it holds a cell over scripted content whose run record does not name the script, and claims a wrapper's cell only with its use named in the `LegReport`;
  - it takes the seven conditional rows' scope from T100b's record. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The regeneration command run twice over the same evidence gives byte-equal output, and a hand-edited report is detected. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — ADR-397 and ADR-398 are written. The rows above take their notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T100 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (no gate reports a row it did not run; a not-scorable cell is missing data; HOST and CI rows bind to a composed run; no blanket waiver), **confidentiality** (the byte scan reports locations only), **secrets**, **one ledger identity**, **library of parts**, **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (the drafter START's ruling 6):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the report binds build and stores | AC1 | binding dropped |
  | checker and scan attached | AC1 | a violation or canary ignored |
  | the blob pass | AC1 | the overflow-page canary missed |
  | the SR-03 binding | AC1 | a HOST cell from another store accepted |
  | not-scorable never a pass | AC1, AC2 | an unexpected not-scorable counted as a pass |
  | a pass refused without a cell at its gate | AC2 | a pass with no G0 cell |
  | spine at most 118 | AC2 | 119 claimed |
  | the ten rows | AC2 | REQ-KRN-213 passed on HOST-05f |
  | Appendix A governs, not the proposals file; G1-only evidence never claimed at G0 | AC2 | a row's gate read from `requirement-map-proposals.md`; REQ-SEC-223 reported `pass` or `hold` at G0 |
  | conditional scope | AC2 | `parseHook` alone used |
  | a `seam-finding` row holds | AC2 | the row reported `pass` or `not-run` |
  | an unnamed injection is never claimed | AC2 | a scripted cell claimed with no adapter identity naming it |
  | regeneration | AC3 | hand edit |

- **Stop clauses:**
  - a designed not-scorable cell whose expected outcome is no registered `outcome.not-scorable-reason@1` value (P5): a `contracts` change, the operator's. No "designed" value is needed;
  - `EvidenceReport` needs a new key;
  - the spine derives to other than 178;
  - a binding at `leg-amendments-r1.csv:109–119` names a condition T100's catalogue lacks.
- **Host safety:** T99b's worker START rule 5 (`docs/planning/work/_coordinator/2026-12-13-T99b-worker-start.txt`, SHA256 `c76d46b023de3897e799a4566ec5c6ef59bf58c8b315fbffd329f35c14b03383`):
  - per-test stores under the case's root;
  - canaries synthetic;
  - no real home, no network.
  
  No real-backend case.
- **Size** (ruling 5; raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | `evidence.ts` with SR-03 / `evidence.test.ts` | 130 | 70 | 680 | 580 |
  | `byte-scan.ts` record and blob passes / cases | 40 | 25 | 221 | 189 |
  | `claim-report.ts` with regeneration / `claim-report.test.ts` | 135 | 100 | 799 | 682 |
  | **Total** | 305 | 195 | 1,700 | 1,450 |

  - **Re-priced by ruling 2** (point 2 adds the `seam-finding` hold rule and its case): the total rises from 485 raw (1,649 at 3.4, 1,407 at 2.9) to 500 raw.
  - **Over the budget at 3.4.** At 3.4 the figure passes about 1,662 by about 40; at 2.9 it fits. The named cut (the regeneration command, about 40 raw with AC3's cases) would bring it to about 1,564 at 3.4. The coordinator decides it at the checkpoint.

  - **Checkpoint:** after deliverables 1 to 3 (T100's D4) and AC1's cases, measured; stop past 820. The named cut, which only the coordinator takes, moves the regeneration command (about 25 of D5's lines and AC3) to T100e.
  - **A measured count is never multiplied by a factor**, as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions:**
  - **owned:** SD-169, SD-185 (ADR-397); SD-184 (ADR-398);
  - **consumed:** SD-043, SD-044, SD-183 (T17), SD-186 (T72), SD-002 (T1), SD-171 (T100), SD-170 (T100b), ADR-356 (T94n.6a), ADR-244 (T72).
- **Paid execution:** none.
