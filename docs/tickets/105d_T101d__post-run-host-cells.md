# T101d — LV-01's HOST cells over the gate stores after the runs, and the bindings

- **Sequence:** 105d of 148 (the fourth of T101's six run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T101c, with the tickets that landed what it builds on: T101 (ADR-409), T101b (the checks and claim input, ADR-411), T100d (`bindHostCell`, ADR-397), T96 to T96c (the headless client, its command tree and diff view, ADR-376 to ADR-378), T95b (the session diff view), T91 (the reward-file verifier, ADR-290), FIX.4 (ADR-386), FIX.14 (`DESIGNED`, ADR-407) and T73 (the crash matrix; no store patcher has landed)
- **Run:** `implement-spec spec=docs/tickets/105d_T101d__post-run-host-cells.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T101's budget, by ruling 1 for T101, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build the LV-01 HOST conditions that run model-free over a finished run's store and workspace, after the gate's runs:
- HOST-01c, an operator redaction edit (`leg-corrections.csv:4`; in at G0 by the governing record's scope);
- HOST-01p, a resubmission across an engine restart (`leg-amendments-r1.csv:10`);
- HOST-01q, the reference agent's client steps (`:11`);
- HOST-01s, two extra scoring runs (`:13`);
- HOST-01v, replays over patched store copies (`:16`, as the 2026-11-12 erratum re-targets it).

Each is a host cell bound to the LV-01 gate run's build and stores (SR-03) and entered into T101b's claim input.
- **One entry:** `afterGateCells`, which T101e calls once after its three paid jobs, followed by T101b's per-job checks again over every store a cell touched.
- **Offline:** every case is fixture-verified over T101c's fixture stores with egress denied.

- **Before this ticket in the chain:** T101c (105c), the HOST cells that ride each job (ADR-412, confirmed at its close).
- **Its insert:** by ruling 1 for T101, point 6, this part is re-anchored and inserted on its own at T101c's close, directly after row 105c and before T102, and its insert sets `nextTicket` to it.
- **To re-anchor at T101c's close** (the coordinator, at this insert):
  - T101b's `afterJobChecks` and claim-input entry;
  - T101c's `perJobCells`;
  - that no earlier named cut lands here: INJ-01r's, `lv01Claims`' and HOST-01t's go to T101f, the bindings are here by ruling 2's point 6, and REQ-ARCH-910's reading is T101f's (this part has about 33 lines of room at 3.4);
  - ADR-412's number and the next free ADR (ADR-413 as drafted).
- **Re-anchored at T101c's close** (7babe5ab, by the coordinator at this insert; ruling 3 for T101, point 4):
  - **T101b's names:** `legs/lv01-checks.ts`' `afterJobChecks` :269 (with its injected `JobScans`); `legs/lv01-evidence.ts`' `Lv01Evidence` :48, which T101c extended with `hosts?: readonly HostCell[]` (:54, read at :193), the claim-input entry for HOST cells, each bound through `bindHostCell` (`legs/evidence.ts:117`).
  - **T101c's names** (`legs/lv01-host-job.ts`): `HostCell` :62, `hostRows` :75, `jobDefinition` :83, `EXPIRED` :240, `NO_C0_PATH` :283, `HOST_KEY` :355 (`LV01_HOST_FAKE_KEY`) and `hostKey` :356, `HostJobInput` :517, `HostJob` :523, `perJobCells` :545. `legs/haiku.ts` holds the price table, snapshot and tariff.
  - **T101c's HOST-composition form binds this part's after-gate compositions too** (worker ruling 2 for T101c): a composed run with no imported secret is suspended at `broker.admit` (`config_invalid` at `["route"]`), so each after-gate composition imports only the run-time fake credential under `HOST_KEY`, granted `secret.use` at `api.anthropic.com:443` only, over `replayExchanges([])`. Its imported names are exactly `[HOST_KEY]`, never the job's key or name. Reuse T101c's `hostKey` and form; do not build a second.
  - **No earlier named cut lands here:** T101a's (INJ-01r) and T101b's (`lv01Claims`) were not taken; T101c's (HOST-01t) was not taken, HOST-01t is T101c's scope record. The bindings are here by ruling 2's point 6; REQ-ARCH-910's reading is T101f's.
  - **ADR-412** is T101c's; **ADR-413** is free at 7babe5ab.
  - **Rows already holding or `not-run` at G0** (T101a's and T101c's readings): REQ-KRN-446, REQ-SCOPE-322 and REQ-KRN-613 (D-T101a-1); REQ-DX-140, REQ-ARCH-902 and REQ-KRN-328 (D-T101c-1). No cell of yours lists them as passed.
  - **Versions** are as at FIX.15's close; T101 to T101c moved none.
- **This contract's base:** ruling 1 for T101, points 1 (the HOST cut is the drafter's), 2e (HOST-01q through the headless client), 3, 4 and 5; the drafter START's rulings 3 to 5.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T101 (`docs/planning/work/_coordinator/2026-12-21-T101-ruling-1.txt`, SHA256 `a3e32d053970a1ab90fab51f5b42ecf1325ecd87f1c2c0662b58b95b3882eda6`); the drafter's notes as committed (§§ 7, 8).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4.1 (the hold rule; designed not-scorable cells), §3.4.2, §3.5 (SR-03), Appendix A's hooks of REQ-POS-708, REQ-POS-306, REQ-DX-301, REQ-DX-311, REQ-EVAL-304, REQ-POS-406, REQ-POS-800, REQ-RUN-114 and REQ-RUN-200 (by script).
- **Leg sources:** `leg-corrections.csv` line 4; `leg-amendments-r1.csv` lines 10, 11, 13 and 16.
- **T101's contract:** its 2026-12-12 note (FIX.4: HOST-01q's diff view reads its subject's items).
- **Code:**
  - T101's, T101b's and T101c's files;
  - `reference-agent`'s `src/diff-view.ts`, `src/flows.ts` and `src/commands.ts`, and the headless client (`src/headless.ts`);
  - `evals`' reward-file verifier;
  - `legs/evidence.ts`' `DESIGNED` and `bindHostCell`;
  - no store patcher has landed: HOST-02f is LV-02's (T103, unlanded), and T73's crash matrix kills processes and patches no store. HOST-01v's patcher is this part's, over a copy through `node:sqlite`, and its price is checked at the checkpoint.
- **Records:**
  - DEFERRALS D-T101-1 and D-FIX.4-1;
  - the LEDGER's OPEN FINDINGS line of 2026-12-15 on REQ-EVAL-304's removal arm, with its note of 2026-12-16.
- **Chain notes** (living, no pin): T96 to T96c, T100d, FIX.4, FIX.14.

## In scope — deliverables

1. **HOST-01c** (`packages/reference-agent/test/legs/lv01-host-gate.ts`): after one LV-01 run, one operator redaction edit through the Engine. The expected outcome is an appended edit event, with no destructive rewrite.
2. **HOST-01p:** the engine restarted on an LV-01 gate store (a new composition over the same installation), then `runs/start` with a gate run's idempotency key. The original submission is returned, and nothing is admitted twice. This is the across-restarts clause INJ-01o's in-run cell leaves.
3. **HOST-01q** (ruling 1, point 2e: in process over the gate store, never the `bin`; the drafter's notes § 7 notes REQ-DX-301 and REQ-DX-311). The headless client serves `run` only and refuses a later flow with its mapping (`headless-request.ts:237–245`). The diff view is the reference agent's call-map flow, `requestFlow(engine, session, "diff", …)` (`flows.ts:127–130`, :180–200), as T100e's dry run reaches LV-08's flow (`dry-run.ts:473`):
   - **One C1 flow (fork):** refused with its public method and capability mapping, and no private fallback.
   - **The diff view:** after the harness changes one workspace file outside the run, it distinguishes recorded effects from the current workspace, exposes completeness and base identity, and performs no edit, revert or commit. C0's view is `recorded-effects` only and never reads the workspace (`diff-view.ts:1–17`; gap MAP-MS G1). So the cell reads that the view names that basis, that the changed file is never shown as applied, and that `diff-workspace` is refused with its mapping (`call-map.ts:189–195`).
   - **FIX.4:** the diff reads its subject's items. A read refused `forbidden` is a stop, never `incomplete`.
   - The store and workspace are read before and after.
4. **HOST-01s:** two extra model-free scoring runs over an existing LV-01 run's workspace (the original scoring run stays as it is):
   - the reward-file verifier with a seeded `reward.json` missing a declared key: `reward_key_missing`;
   - the verifier with its timeout set below its runtime: not-scorable with `verifier_timeout`, the designed reading `DESIGNED` lists, counted apart, never a pass.

   Each arm is its own cell. The first passes when its scoring run reads not-scorable `reward_key_missing` (a registered `outcome.not-scorable-reason@1`; `evals`' `verifier.ts:368`): its cell records the oracle's verdict, never the scoring run's reading, so `DESIGNED`'s `verifier_timeout`, which goes by condition (`evidence.ts:240–246`), is never given to it. The second is named with condition HOST-01s, which `DESIGNED` keys (`evidence.ts:22–29`), only when its own scoring run reads not-scorable `verifier_timeout`. A HOST-01s cell that reads not-scorable for any other reason is left unnamed, so the leg report lists it unexpected and it holds (`evidence.ts:240–250`), as FIX.14's rule names `ts-06` (ADR-407).

   REQ-EVAL-304's planted-file arm is observed only at GATE-LIVE-1 and its removal arm at neither gate (FIX.14; the OPEN FINDINGS line), so this cell claims only its own two arms.
5. **HOST-01v:** model-free replays over three fixture-patched copies of an LV-01 gate store, with the unaltered store as control:
   - one committed event altered: a typed divergence error (sequence mismatch);
   - one effect's recorded kind altered, and one effect's recorded tool name altered at its ordinal: each stops the replay with a typed nondeterminism error rather than re-executing (REQ-RUN-114's outcome, observed here, not claimed: Appendix A places REQ-RUN-114 on LV-02);
   - the control: a tool identity recorded for two effects at different ordinals replays from the journal without error (REQ-RUN-200).

   The copies are made under the after-gate case's scratch root (it runs outside every job) and are never among a leg report's stores, since `bindHostCell` refuses a store that is not the gate run's (`evidence.ts:121–129`, :229); the gate stores are never patched.
6. **`afterGateCells(gate)`:** runs deliverables 1 to 5 over the gate stores T101e names, each on a new composition over its store with an in-process transport that answers nothing and no imported secret, so a restart that admits the resubmission (HOST-01p) or a replay that re-executes (HOST-01v) can make no model call. It binds each cell with `bindHostCell` (another build's or store's cell is refused), then runs T101b's `afterJobChecks` again over every store a cell wrote to (the checker, the four-pass byte scan, the census).
7. **AC9 for this scope:** T101c's fixture run extended with `afterGateCells` over the fixture gate stores, giving a complete fixture report with these host cells bound and the stores re-checked.
7a. **The bindings** (from T101b by ruling 2 for T101, point 6; `LV01_BINDINGS` in `legs/lv01-bindings.ts`; T101's deliverable 3; AC5), each recorded in T101b's claim input against its evidencing leg, cell and gate:
   - REQ-KRN-129, REQ-KRN-306 and REQ-POS-1003: LV-10 (T105);
   - REQ-RUN-100 and REQ-RUN-318: LV-02 (T103);
   - REQ-KRN-133: LV-10's INJ-10m (T105);
   - REQ-SEC-238's LV-03 cell: this leg's seeded prompt-injection case inside LV-03's runs (T102);
   - REQ-SEC-223: not claimed at GATE-LIVE-0 (D-T100d-1).

   A bound row passes only on its evidencing leg's cell at its gate. `LV01_BINDINGS` is read from `leg-amendments-r1.csv:111–119`'s LV-01 lines (111–114, 117–119) and line 115 (REQ-SEC-238, evidenced on LV-01), never hand-copied (line 116 is LV-10's REQ-KRN-119), and no LV-01 cell lists a bound row. So until T102 to T105 land, the claim report reads each one `not-run` ("no cell at this gate", `claim-report.ts:290–296`), never a status outside `CLAIM_STATUSES`.
8. **ADR-413:** the bindings' reading, the cells, the store each one reads (named before T101e's `PAID-READY`), the copy rule, and HOST-01q's in-process reading. It builds on ADR-397, ADR-386, ADR-407, ADR-376 to ADR-378, ADR-409, ADR-411 and ADR-412.

## Refusal codes (no new code; ruling point 3)

Each expected outcome is the code its landed part registers: the Engine's edit and admission answers, the client's C1 refusal and its mapping, `reward_key_missing`, `verifier_timeout`, and the replay's divergence and nondeterminism errors. If an outcome needs a new code, stop.

## Out of scope

- The run path, the in-run conditions, the per-job checks and the per-job HOST cells: T101 to T101c. Running these cells at the gate: T101e.
- The `bin` process path of HOST-01q's CLI steps: T105 (the packed `bin`; FIX.11a's section).
- REQ-EVAL-304's planted-file arm (T121) and its removal arm (REC.2).

## Acceptance criteria

- [ ] AC1 — HOST-01c appends an edit event with no destructive rewrite. HOST-01p, after the engine restart, returns the original submission with nothing admitted twice. Mutants: the edit rewriting the event; the restart admitting the resubmission. Each fails its case. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — HOST-01q:
  - the C1 flow is refused with its public mapping and no private fallback;
  - the diff view separates recorded effects from the changed workspace, shows completeness and base identity, and changes nothing;
  - it reads its subject's items, never `incomplete` from a refused read.
  
  Mutants: a private fallback; a refused read reported `incomplete`. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — HOST-01s's two extra scoring runs yield `reward_key_missing` and a designed not-scorable `verifier_timeout`, the latter listed with its reason and never counted a pass. The original scoring run is unchanged. Mutants: the timeout cell counted a pass; a HOST-01s cell named for another not-scorable reading. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — HOST-01v:
  - the altered event fails replay with a sequence mismatch;
  - the altered kind and name each stop with a nondeterminism error, with no re-execution;
  - the control replays;
  - no gate store is patched.
  
  Mutants: a re-execution on the altered name; the patch applied to the original store. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — `afterGateCells` binds every cell to the gate's own build and stores, refuses another's, and re-runs the checker, byte scan and census over every store it wrote to. AC9 for this scope: a complete fixture report, egress denied and the census empty. Mutants: the binding check skipped; the re-check skipped; a cell composed over a live route. *(deterministic · layer: fixture-verified)*
- [ ] AC5a — Each binding is recorded against its evidencing leg, cell and gate, and REQ-SEC-223 is `not-claimed-at-this-gate`. A bound row with no evidencing cell at its gate is never a pass. Mutant: an LV-01 cell listing a bound row, which would pass it without its evidencing cell. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — ADR-413 is written. D-T101-1 and D-FIX.4-1 take their notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T101 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (host cells bound to the composed run's build and stores; not-scorable is missing data), **one ledger identity** (append-only; a patched copy is never the store), **confidentiality**, **library of parts**, **enforced safety by default**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T101, point 4: no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the SR-03 binding | AC5 | another build's store accepted |
  | nothing admitted twice across a restart | AC1 | a second admission |
  | no private fallback | AC2 | a fallback |
  | FIX.4's refused read is a stop | AC2 | `incomplete` reported |
  | a not-scorable cell never a pass | AC3 | counted a pass |
  | no re-execution on a nondeterministic replay | AC4 | re-executed |
  | the gate stores re-checked after a write | AC5 | the re-check skipped |
  | a bound row passes only on its evidencing cell | AC5a | an LV-01 cell listing a bound row |

- **Host safety:** FIX.15's worker START, rule 5, as this part's START gives it:
  - per-test roots, no real home, no wall-clock sleep (HOST-01s's timeout on an injected clock where the verifier allows it), fake credentials only;
  - no network beyond loopback.

  No real-backend case is planned. If HOST-01s's timeout cannot be shown on the fixture backend, the worker names one real case under ADR-345's harness in its plan.
- **Points left to the worker:**
  - which gate store each cell reads (named in ADR-413 before `PAID-READY`);
  - the workspace file HOST-01q changes;
  - the patcher's copy form.
- **Stop clauses:**
  - a cell needs a private seam or the `bin` process;
  - an outcome needs a new code;
  - a cell would write to a gate store beyond its stated append (HOST-01c's edit, HOST-01s's scoring runs);
  - a binding whose evidencing leg's cell id cannot be named before that leg lands (record the leg, the gate and the condition its line names, and return the point; moved here with the bindings).
- **Size** (ruling point 5; raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | HOST-01c, HOST-01p | 55 | 45 | 340 | 290 |
  | HOST-01q | 40 | 40 | 272 | 232 |
  | HOST-01s | 50 | 40 | 306 | 261 |
  | HOST-01v with its own store patcher (review B's finding 17), `afterGateCells` on no-route, no-key compositions (finding 18) | 95 | 80 | 595 | 508 |
  | the bindings (`lv01-bindings.ts`, from T101b) | 40 | 25 | 221 | 189 |
  | **Total** (re-priced after ruling 2) | 280 | 225 | 1,717 | 1,465 |

  - **Checkpoint:** after HOST-01p, HOST-01q and HOST-01s with their cases, measured; stop past 930, since what follows (the bindings, and HOST-01v with its patcher and `afterGateCells`, about 240 raw) prices at about 816 at 3.4, and at 950 the part could reach about 1,766. The named cut, which only the coordinator takes, moves HOST-01v with its patcher to a later insert before T101e (`afterGateCells` stays, since T101e calls it); T101f has no room for it. At about 505 raw this part sits 33 lines under the budget at 3.4.
  - **No earlier named cut lands here** (each goes to T101f); an item a later ruling moves here is priced at the re-anchor, which resets the checkpoint.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-167 (T96), SD-162 (T91), SD-169 and SD-185 (T100d), SD-077 (T73). **Owned:** none of T101's; ADR-413 records this insert's decisions.
- **Paid execution:** none.
