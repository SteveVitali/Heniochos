# T38 — Projections, replay modes and inspect

- **Sequence:** 39 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T37
- **Run:** `implement-spec spec=docs/tickets/039_T38__projections-replay-modes-and-inspect.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1170 changed lines excl. generated/fixtures

## Goal

Build the read side of the run ledger for C0. It has four pieces. The first is the `Projection<Row>` contract and runner, with per-run cursors, idempotent upserts and a rebuild that equals the incremental result. The second is P-live and P-search. The third is the `heniochos/replay-mode@1` table: `inspect` and `resume` are served at C0, and every other mode refuses with a typed reason. The fourth is `inspect`, together with the rules that serve recorded model responses and never re-execute anything inside a recorded run. The ticket also publishes the public redelivery and reorder wrapper seam over projection feeds that INJ-01a uses.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§5.1](../2_canonical_spec.md#s5-1): [REQ-POS-902](../2_canonical_spec.md#req-req-pos-902), [REQ-POS-1007](../2_canonical_spec.md#req-req-pos-1007), [REQ-RUN-109](../2_canonical_spec.md#req-req-run-109), [REQ-RUN-240](../2_canonical_spec.md#req-req-run-240), [REQ-RUN-241](../2_canonical_spec.md#req-req-run-241), [REQ-RUN-242](../2_canonical_spec.md#req-req-run-242)
  - [§5.2](../2_canonical_spec.md#s5-2): [REQ-RUN-440](../2_canonical_spec.md#req-req-run-440), [REQ-RUN-441](../2_canonical_spec.md#req-req-run-441), [REQ-RUN-442](../2_canonical_spec.md#req-req-run-442), [REQ-RUN-446](../2_canonical_spec.md#req-req-run-446), [REQ-RUN-447](../2_canonical_spec.md#req-req-run-447)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-319](../2_canonical_spec.md#req-req-scope-319)
- **Spec sections:** [§5.1](../2_canonical_spec.md#s5-1) and [§5.2](../2_canonical_spec.md#s5-2) section text above their tables (projections, the replay-mode table and its C0 rows); [§2.6](../2_canonical_spec.md#s2-6) (derived projections with declared lag and loss).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A4:586 (`docs/research/A4_prior_program_lessons.md`)
  - P1r1:207 (`docs/research/P1r1_mastra_evented_persistence.md`)
  - P8:978 (`docs/research/P8_meta_harnesses.md`)
  - R1:848 (`docs/research/R1_ledger_prior_art.md`)
  - R2:997, :998, :999 (`docs/design/R2_ledger_design.md`)
  - R4:1134, :1135, :1136, :1140, :1141 (`docs/design/R4_recovery_fork_replay.md`)
  - R2:719–759, the `Projection` contract and the projection table (R2:741) (`docs/design/R2_ledger_design.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T2 (SD-151: streams with one terminal event); T3 (SD-024, SD-026); T37 (SD-068: the EffectGate fold and `EffectOutcome`); T28 (the delivery table the wrapper honours).

## In scope — deliverables

1. **`Projection<Row>` and its runner (SD-069).** Per-run durable cursors; idempotent upsert keyed by run (and step or trial) and applied position, ignoring older positions; each projection declaring its sources, dropped fields and maximum lag; `assertRebuildEqualsIncremental`; parts and participants never writing a projection directly. The C0 set is P-replay, P-transcript and P-search: this ticket ships the contract, P-search and P-live; the P-replay and P-transcript reducers are T78's and T52's on this contract (gap MAP-RUN G-11). (REQ-RUN-109, REQ-RUN-240, REQ-RUN-242)
2. **P-live.** In-process delivery on SQLite only after commit returns, ephemeral deltas tagged with the committed position they follow; turn state, pending approvals and steering inputs read as ledger events with positions, live views resuming from a position, and ephemeral progress never replayed. (REQ-RUN-241, REQ-POS-1007)
3. **`replay-mode@1` (SD-070).** The published table with every column REQ-RUN-440 lists; at C0 `inspect` and `resume` are served and `verify`, `fork`, `counterfactual` and `counterfactual-gated` refuse with typed reasons; restart-from-step and time travel likewise refuse at C0, and no mode modifies the source run's records. (REQ-RUN-440, REQ-POS-902)
4. **No re-execution inside a run.** No replay re-executes against the world except in-doubt recovery during resume; a recorded model response is served and never re-sent inside its lineage; reconstruction, not deterministic re-execution, is the durability promise. (REQ-RUN-441, REQ-RUN-447, REQ-SCOPE-319)
5. **`inspect`.** The projected state, transcript, handles, effects and budget at any position; the same result on every call through the same fold; chain verified; nothing appended; unavailable content rendered as typed placeholders. (REQ-RUN-442)
6. **The deterministic shell (property).** A fixture plus an API report showing that components inside the shell read only recorded inputs and that strategies reduce facts in position order. (REQ-RUN-446)
7. **The redelivery and reorder wrapper (SD-187).** A public wrapper over projection feeds that redelivers and reorders under RUN-7's delivery table, for INJ-01a (T100, T101). Ledger kit cases for T72's kit.

## Out of scope

- The P-replay fold (KernelState) and the P-transcript reducer: T78 and T52.
- The Resumer and its refusals: T41. In-doubt recovery: T39. Erasure, redaction and export: T71.
- The reference-agent and sdk surfaces that call `inspect`: T94, T95.
- Later slices: P-audit, P-eval wide rows and P-span (C1); cross-process P-live and the Postgres wake-up (C1); the `verify`, `fork` and counterfactual modes (C1, C2); REQ-POS-902's and REQ-SCOPE-319's later slices as their source notes state (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-02 (T103; T121), LV-04 (T115, 1b), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — A projector fed a run's events under redelivery and reordering produces the same rows as one in-order pass; an update with an older position is ignored; `assertRebuildEqualsIncremental` passes for P-search and fails on a mutant that drops an idempotency key; a direct write to a projection by a part is refused (graph or API test). (REQ-RUN-109, REQ-RUN-240, REQ-RUN-242) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Each C0 projection declares its sources, dropped fields and maximum lag in a machine-readable record checked by a test. (REQ-RUN-242) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — P-live never delivers an event before its commit returns (a fixture holds the commit open); every ephemeral delta carries the committed position it follows; a live view resumed from a position replays committed events only. (REQ-RUN-241, REQ-POS-1007) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The published `replay-mode@1` table carries every REQ-RUN-440 column for all six modes; requesting any mode other than `inspect` or `resume`, or a restart-from-step, returns its typed refusal; after every mode the source run's records are byte-identical. (REQ-RUN-440, REQ-POS-902) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — In a resumed recorded run, a fake world counts zero re-executions except the recovery path's own; a recorded model response is served and the fake provider sees no call for that step. (REQ-RUN-441, REQ-RUN-447, REQ-SCOPE-319) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — `inspect` at several positions returns identical results across calls, verifies the chain, leaves the store head unchanged, and renders erased or unavailable content as typed placeholders. (REQ-RUN-442) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Property row: a lint or API-report check fails when a shell component reads the wall clock, unseeded randomness, an unrecorded file or the network, and a fixture shows strategies reducing in position order; reported over the composed build on LV-11 where the check runs (T106). (REQ-RUN-446) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The SD-187 wrapper redelivers and reorders a feed as a test asks, and honours the delivery table (a class that must not be redelivered is not). *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-RUN-109, -240, -241 and -242 on LV-01 (T101 at GATE-LIVE-0, REQ-RUN-109 and -240 only when their case is among the three gate cases; T121 at GATE-LIVE-1), with INJ-01a for REQ-RUN-109 and -240; REQ-RUN-440, -441, -442, -447 and REQ-SCOPE-319 on LV-02 (T103; T121); REQ-POS-1007 on LV-04 (T115, 1b). REQ-POS-902 is a NONE (later) row closing at fixture-verified, listed as not live-verified. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC10 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-RUN-442 is observed on LV-02 by HOST-02q (inspect at several positions, twice each, over the leg's stores) and REQ-POS-1007 on LV-04 by INJ-04i (a steer mid-turn, a follow-up and a duplicate prompt item). AC3 and AC6 cover the same observables at fixture layer. The live condition itself is owed to T103, T115 and T121 and recorded by this contract's leg-closure record AC. (REQ-RUN-442, REQ-POS-1007) *(deterministic · layer: fixture-verified)*
- [ ] AC11 — ADRs: SD-069, SD-070 and SD-187. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-POS-902
REQ-POS-1007
REQ-RUN-109
REQ-RUN-240
REQ-RUN-241
REQ-RUN-242
REQ-RUN-440
REQ-RUN-441
REQ-RUN-442
REQ-RUN-446
REQ-RUN-447
REQ-SCOPE-319

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (projections are derived with declared lag and loss, never a second source of truth), **live-first acceptance**, **reserved strings** (`heniochos/replay-mode@1` exactly), **library of parts**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-069 Projection<Row>, cursors, assertRebuildEqualsIncremental, P-live semantics; SD-070 replay-mode@1 table and inspect semantics; SD-187 Public redelivery/reorder wrapper seam over projection feeds (INJ-01a; honours RUN-7's delivery table).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148, SD-151 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-068 (T37).
- **Anchors to re-confirm at build time:** R1:848; R2:997–999 and the R2:741 projection table; R4:1135–1141; P1r1:207; P8:978; A4:586.
- **Open questions and gaps:**
  - Gap MAP-RUN G-11 (class 1): the P-replay and P-transcript reducers are HAR's (T52, T78) on this ticket's contract.
  - OQ-02 (answered, Mixed): Amendment 1 defines HOST-02q (REQ-RUN-442) and INJ-04i (REQ-POS-1007) (AC10); nothing in this ticket is withheld.
