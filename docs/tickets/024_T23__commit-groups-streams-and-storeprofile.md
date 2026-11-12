# T23 — Commit groups, streams and StoreProfile

- **Sequence:** 24 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T21, T22
- **Run:** `implement-spec spec=docs/tickets/024_T23__commit-groups-streams-and-storeprofile.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1200 changed lines excl. generated/fixtures

## Goal

Give `ledger` its write and read contract over a store adapter, independent of any database: atomic commit groups with a compare-and-set on (fence, expected head), dense gap-free positions, the writer fence on by default, intent uniqueness, the header group and its order, immutability and the closed run, the stream model with a one-transaction multi-stream commit inside one `StoreScope`, the `StoreProfile` refusal, the reader, an in-memory store, and the `ledgerConformance(adapter)` suite harness every store must pass. The SQLite store follows in T24.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-902](../2_canonical_spec.md#req-req-arch-902), [REQ-ARCH-903](../2_canonical_spec.md#req-req-arch-903)
  - [§5.1](../2_canonical_spec.md#s5-1): [REQ-POS-900](../2_canonical_spec.md#req-req-pos-900), [REQ-POS-903](../2_canonical_spec.md#req-req-pos-903), [REQ-RUN-100](../2_canonical_spec.md#req-req-run-100), [REQ-RUN-101](../2_canonical_spec.md#req-req-run-101), [REQ-RUN-103](../2_canonical_spec.md#req-req-run-103), [REQ-RUN-105](../2_canonical_spec.md#req-req-run-105), [REQ-RUN-201](../2_canonical_spec.md#req-req-run-201), [REQ-RUN-202](../2_canonical_spec.md#req-req-run-202), [REQ-RUN-203](../2_canonical_spec.md#req-req-run-203), [REQ-RUN-204](../2_canonical_spec.md#req-req-run-204)
  - [§5.2](../2_canonical_spec.md#s5-2): [REQ-POS-801](../2_canonical_spec.md#req-req-pos-801)
- **Spec sections:** [§5.1](../2_canonical_spec.md#s5-1) section text above its table; [§2.6](../2_canonical_spec.md#s2-6) (streams and transaction domains: D1 and D2); [§2.9](../2_canonical_spec.md#s2-9) (StoreProfile); [§2.5](../2_canonical_spec.md#s2-5) (separate facts; terminal subjects; durable before visible); [§5.2](../2_canonical_spec.md#s5-2), REQ-POS-801's row only.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - P1r1:205, :208 (`docs/research/P1r1_mastra_evented_persistence.md`)
  - P7:674 (`docs/research/P7_ts_durable_runtimes.md`)
  - R1:839, :840, :842, :844 (`docs/research/R1_ledger_prior_art.md`)
  - R2:959, :960, :961, :962 (`docs/design/R2_ledger_design.md`)
  - X3:1648, :1649 (`docs/design/X3_architecture_and_g2_readout.md`)
  - R2 §3 Part 1, the ledger core, R2:347–619 (`docs/design/R2_ledger_design.md`)
  - X3 §5.1 StoreProfile, X3:309–378 (`docs/design/X3_architecture_and_g2_readout.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T3 (SD-025 `canonicalize`/`digest`); T5 (SD-027 envelope, SD-177 kind table); T9 (SD-031 `RunWriter`, `LedgerReader`, `StoreCapabilities`/`StoreProfile`/`JournalLimits`); T12 (SD-040 the `plan.bound` payload, SD-192 `PlanBinding`); T16 (SD-015); T21 (SD-055 kind registry runtime, SD-056 `AppendError`); T22 (SD-050 plan identity in the header).

## In scope — deliverables

1. **Store adapter and streams (SD-057).** The `StoreScope` and store-adapter interface; the stream model (run, control and recovery streams of a scope) with one transaction committing a group across several streams of one scope; `StoreCapabilities` declared by each backend and feature requests through `StoreProfile` admission, refused with a typed reason when a required capability is absent; a multi-worker configuration refused when no fence is available; the atomic one-domain commit that approval stages, receipt plus mutation, the unique effect-attempt-round marker and usage cursor plus account delta rely on. (REQ-ARCH-902, REQ-ARCH-903, REQ-POS-903)
2. **Commit groups.** `append` of a commit group as one atomic unit: positions allocated by compare-and-set on (fence, expected head) inside the transaction, blobs and events written in it, all or nothing; dense, gap-free per-run positions at commit, with a failed or refused group allocating none; every append carrying the writer fence, checked with allocation, a superseded writer refused with a typed `superseded` error that writes nothing, the fence on by default and fencing keys taken from ledger identity, never transport ids; intent kinds unique per (run, correlation id, kind) so replayed or concurrent intents collapse to one event; the producer-side rule that events preceding an external action are durable in a group before it starts, checked by a harness case. (REQ-RUN-203, REQ-RUN-100, REQ-RUN-101, REQ-POS-801, REQ-RUN-103, REQ-RUN-204, REQ-POS-900)
3. **Header group (SD-058).** The `RunHeader` shape and the first commit group in the order REQ-RUN-202 fixes, with any other first group refused `header_order`; a run as a line with no in-run branch, branching only by forking to a new run that records its source run and exclusive source position in its header. (REQ-RUN-202, REQ-RUN-201)
4. **Immutability and closure.** Committed events immutable, with corrections, redactions and context edits as new events referencing their target; a rewind as an append-only context edit; a closed (terminal) run refusing later appends; run state, including latest result per step, rebuildable from the ledger alone, with transport messages only ever wake-ups. (REQ-RUN-105, REQ-RUN-201, REQ-POS-900)
5. **Reader, memory store and suite harness (SD-060).** The `LedgerReader` over the adapter; an in-memory store; `ledgerConformance(adapter)` with its case registry, which T24's SQLite store and every later store must pass; an ADR recording that the ledger encodes large integers and non-finite numbers before hashing because `canonicalize` refuses them (gap MAP-RUN G-1).

## Out of scope

- The SQLite store, hash chain and verify report: T24. Run lease, takeover, maintenance fence and migration gate: T25.
- The producers that write through these groups: the kernel header (T51), approvals (T57, T58), the effect gate (T37), the budget journal (T36). The append-time generation guard: T83, which extends this writer.
- The content store and first-write encryption: T33. Projections and replay: T38. The ledger kit and invariant checker: T72.
- REQ-ARCH-903's C1 slice.
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1), LV-02 (T103; T121), LV-04 at GATE-LIVE-1 (T115, 1b).

## Acceptance criteria

- [ ] AC1 — `ledgerConformance` runs against the memory store and passes; each case below is registered in it so T24 inherits it. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A group of N events either commits all N with consecutive positions or, on an injected failure at any point, commits none, allocates no position and leaves the head unchanged; a stale expected head is refused. (REQ-RUN-203, REQ-RUN-100, REQ-POS-900) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — An append with a superseded fence is refused with a typed `superseded` error and writes nothing; the fence is on with default config; a fixture deriving a fence key from a transport message id fails; a multi-worker configuration on a store without a fence capability is refused at start. (REQ-RUN-101, REQ-POS-801, REQ-POS-903) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Two concurrent appends of the same intent (run, correlation id, kind) yield one event, and a replayed one yields the same event. (REQ-RUN-103) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A group spanning the run, control and recovery streams of one scope commits in one transaction; a group spanning two scopes is refused; a feature request whose required capability the store lacks gets a typed `StoreProfile` refusal. (REQ-ARCH-902, REQ-ARCH-903) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The header: a first group in the REQ-RUN-202 order commits (with and without a plan, with and without a strategy binding, and with a terminal refusal in place of `ledger.run.started`); any other first group is refused `header_order`; a fork header records source run and exclusive position; no in-run branch exists in the API. (REQ-RUN-202, REQ-RUN-201) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — An attempt to update or delete a committed event fails; a correction is a new event referencing its target; a closed run refuses a further append; a projection rebuilt from the ledger alone equals the live state fixture. (REQ-RUN-105, REQ-POS-900) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — A harness case fails a producer fixture that starts an external action before the preceding events are durable, and one that splits events between two external actions across groups. (REQ-RUN-204) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-902, REQ-POS-900, REQ-RUN-100, -105, -201 and -202 on LV-01 (T101, three cases; T121, all cases); REQ-POS-801, -903, REQ-RUN-101, -103, -203 and -204 on LV-02 (T103; T121), with REQ-RUN-204's composed row closing as its producers emit through these groups (gap MAP-RUN G-10); REQ-ARCH-903 on LV-04 at GATE-LIVE-1 (T115, 1b). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC10 — Amendment 1 leg conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2); `leg-amendments-r1.csv`), for the cells first written as unscorable: REQ-ARCH-902's absent-capability branch by HOST-01i on LV-01 (HOST, +0 model runs, GATE-LIVE-0 and GATE-LIVE-1; T101, T121): an admission attempt by a part requesting a `StoreProfile` feature the SQLite `StoreCapabilities` lack, expecting a typed refusal naming the absent store capability; REQ-POS-903's no-fence branch by HOST-02r on LV-02 (HOST, +0 model runs, GATE-LIVE-0 and GATE-LIVE-1; T103, T121): a model-free engine start with more than one worker and no compute fence bound, expecting the engine to refuse to start rather than run unfenced. And the binding for REQ-RUN-100: its failed-append clause is evidenced on LV-02 by the failed-append-group injection (GATE-LIVE-0 and GATE-LIVE-1; T103, T121). AC2, AC3 and AC5 cover the same branches at fixture layer. The live condition itself is owed to T101, T103 and T121 and recorded by this contract's leg-closure record AC. *(deterministic · layer: fixture-verified)*
- [ ] AC11 — ADRs: one per owned shared decision below; the encode-before-hash layering (gap MAP-RUN G-1). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-902
REQ-ARCH-903
REQ-POS-801
REQ-POS-900
REQ-POS-903
REQ-RUN-100
REQ-RUN-101
REQ-RUN-103
REQ-RUN-105
REQ-RUN-201
REQ-RUN-202
REQ-RUN-203
REQ-RUN-204

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (every record in one stream of one `StoreScope`; D1 one transactional store; separate facts; terminal subjects get no later facts; durable before visible), **live-first acceptance**, **library of parts**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-057 `StoreScope`, the store-adapter interface, the stream model, the one-transaction multi-stream commit and the `StoreProfile` refusal; SD-058 the header group order and the `RunHeader` shape; SD-060 the suite harness `ledgerConformance(adapter)` and its case registry.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-025, SD-026 (T3); SD-027, SD-177 (T5); SD-031 (T9); SD-040, SD-192 (T12); SD-015 (T16); SD-055, SD-056 (T21); SD-050 (T22).
- **Anchors to re-confirm at build time:** R2:958–962 and Part 1; R1:839–844; X3:1648–1649; P7:674; P1r1:205 and :208; X3 §5.1.
- **Open questions and gaps:**
  - OQ-02 (answered, Mixed; Amendment 1, §3.4.2): HOST-01i and HOST-02r define the cells first written as unscorable, and a binding places REQ-RUN-100's failed-append clause on LV-02 (AC10); none stays undefined.
  - Gap MAP-F R-2 (class 2): REQ-ARCH-902 sits here; REQ-ARCH-920 and -814 in T25; REQ-ARCH-928 in T71.
  - Gap MAP-F R-7 (class 2): header order here, payload in T12, emission in T26, the kernel writing the header group in T51.
  - Gap MAP-RUN G-13 (settled by ADR-06 and the adopted approval contract): approval stage C commits in the marker transaction; T58 re-confirms the API this ticket exposes.
  - Gaps MAP-AUTH R7 and MAP-HAR KRN-130 (class 2): T83 extends this writer with the generation guard, and T51 re-confirms the run-writer API.
  - A-AC co-location: REQ-POS-801 rides REQ-RUN-101; REQ-POS-900 rides REQ-RUN-203 and -100; REQ-POS-903 rides REQ-RUN-101 and the `StoreProfile` refusal. No conflicting clause was found.
