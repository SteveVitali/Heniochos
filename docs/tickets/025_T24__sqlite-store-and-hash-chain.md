# T24 — SQLite store and hash chain

- **Sequence:** 25 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T23
- **Run:** `implement-spec spec=docs/tickets/025_T24__sqlite-store-and-hash-chain.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1200 changed lines excl. generated/fixtures

## Goal

Add the `ledger/sqlite` store behind T23's store-adapter interface: `node:sqlite` opened with the durable settings and recording them on every run, normalized physical rows with a producer table, tenant and StoreId qualifiers with enforced foreign keys, several local writer processes serialized by SQLite with a bounded busy timeout, and the per-run hash chain with its `verify` report. Memory and SQLite share one logical schema and pass one conformance suite. Under Amendment 1 (A-02), REQ-PLAT-302's C0 slice is SQLite-serialized writes from several local processes plus independent homes; the serving daemon is C1.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, Amendment 1 with its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§5.1](../2_canonical_spec.md#s5-1): [REQ-RUN-205](../2_canonical_spec.md#req-req-run-205), [REQ-RUN-209](../2_canonical_spec.md#req-req-run-209), [REQ-RUN-230](../2_canonical_spec.md#req-req-run-230), [REQ-RUN-245](../2_canonical_spec.md#req-req-run-245), [REQ-RUN-246](../2_canonical_spec.md#req-req-run-246)
  - [§8.5](../2_canonical_spec.md#s8-5): [REQ-PLAT-501](../2_canonical_spec.md#req-req-plat-501)
  - [§13.1](../2_canonical_spec.md#s13-1): [REQ-PLAT-102](../2_canonical_spec.md#req-req-plat-102)
  - [§13.4](../2_canonical_spec.md#s13-4): [REQ-PLAT-302](../2_canonical_spec.md#req-req-plat-302), [REQ-PLAT-303](../2_canonical_spec.md#req-req-plat-303)
- **Spec sections:** [§5.1](../2_canonical_spec.md#s5-1) section text above its table (the ledger part, its C0 slice); [§2.6](../2_canonical_spec.md#s2-6) (stores and streams; the keystore is a separate database); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `leg-amendments-r1.csv` condition INJ-02l.
- **Amendment 1:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R01b/R01a (REQ-PLAT-302), item A-02 (OQ-15 item 1).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - R2:963, :967, :992, :1002, :1003 (`docs/design/R2_ledger_design.md`)
  - L1:427 (`docs/research/L1_ts_runtime_toolchain.md`)
  - L5:480, :481 (`docs/design/L5_deployment_topologies.md`)
  - L6:647 (`docs/design/L6_identity_auth.md`)
  - R2 Part 1's normative list (R2:347–612); tiers R2:683–717; tamper evidence R2:761–802
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T1 (SD-001, SD-004); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026, `canonicalize` for JCS); T9 (SD-031 `StoreProfile` and `ClosureProfile`); T16 (SD-015); T21 (SD-055 kind registry runtime, SD-056 `AppendError`); T23 (SD-057 the store-adapter interface, streams and one-transaction commit; SD-060 the `ledgerConformance` suite harness).

## In scope — deliverables

1. **Open settings recorded and enforced.** The SQLite store opened with WAL and `synchronous=FULL` by default and `fullfsync` on macOS; `sqlite_version()` and the opened settings recorded in every run's metadata; `durability: 'process'` with `synchronous=NORMAL` only where the deployment configures it, recorded on the run; durable profiles reading the settings back and enforcing them before an effect-capable run is admitted. (REQ-PLAT-102, REQ-RUN-205, REQ-PLAT-303)
2. **Normalized physical rows.** Per-event fields only on the event row; run-constant fields on the run row; durability and retention from T21's kind registry; producer identity in a producer table; readers presenting the full logical envelope. (REQ-RUN-209)
3. **Tenant and StoreId qualifiers.** Every ledger table qualified by tenant and current StoreId, with foreign keys enforced. (REQ-PLAT-501)
4. **Several local writers and independent homes.** Several local processes writing one store, serialized by SQLite under a bounded busy timeout, with the single-writer limit and its measured tail latency documented; independent standalone homes, each on its own store; the C0 slice of Amendment 1 (A-02), with no serving daemon. (REQ-RUN-246, REQ-PLAT-302)
5. **Hash chain and `verify` (SD-059).** Each event storing the chain value over its spec version's envelope fields and metadata body, artifact references included and content bytes excluded; `verify` from the start or a recorded anchor reporting the first bad position; the run-end verification call the live legs use. (REQ-RUN-230)
6. **C0 tiers and parity.** Memory and embedded SQLite sharing one logical schema and passing T23's one conformance suite on both Node lines; the keystore stays its own database. Ledger kit cases for this store are added to T23's harness. (REQ-RUN-245)

## Out of scope

- Commit groups, streams, `StoreProfile` refusals and the suite harness: T23. Run lease, takeover, maintenance fence and migration gate: T25.
- The content store and first-write encryption: T33. The keystore database: T32. Projections, replay and `inspect`: T38.
- The ledger suite closure, the kit, the invariant checker and the byte scan: T72 (consumes SD-059).
- Later slices: the serving daemon (REQ-PLAT-302's C1 slice); Postgres 16 with an object store and the self-host server (C1) and columnar export and archive (C2) of REQ-RUN-245; REQ-PLAT-303's Postgres branch (C1).
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases), LV-02 (T103; T121), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — A store opened on macOS reads back WAL, `synchronous=FULL` and `fullfsync` on; every run's metadata carries `sqlite_version()` and those settings; `durability: 'process'` without the deployment setting is refused, and with it `synchronous=NORMAL` is recorded on the run. (REQ-PLAT-102, REQ-RUN-205) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A durable profile whose read-back settings differ from the required ones refuses to admit an effect-capable run with a typed `StoreProfile` refusal; a model-only run is unaffected. (REQ-PLAT-303) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A schema test shows event rows carry only per-event columns, run-constant fields sit on the run row and producer identity is a producer-table reference; reading back gives the same logical envelopes as the memory store for the same appends. (REQ-RUN-209) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Schema introspection finds the tenant and StoreId qualifiers on every ledger table and foreign-key enforcement on; an insert under another StoreId is rejected. (REQ-PLAT-501) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Two child processes append to one store at once: every commit group lands whole, the chain verifies and a wait past the busy bound returns a typed error rather than hanging; the test records the measured tail latency as the documented limit. A third process on an independent home writes its own store, unaffected. No serving daemon exists. (REQ-RUN-246, REQ-PLAT-302) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Chain: `verify` passes from the start and from a recorded anchor; a changed byte in any covered field reports the first bad position; changing stored content bytes does not move the chain, and changing an artifact reference does. (REQ-RUN-230) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — T23's `ledgerConformance` suite passes on memory and on SQLite under Node 24 and Node 26. (REQ-RUN-245) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-PLAT-102, -303 and -501 and REQ-RUN-205, -230 and -245 on LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases); REQ-PLAT-302 and REQ-RUN-246 on LV-02 (T103; T121); REQ-RUN-209 on LV-11 (T106; T121). REQ-PLAT-302 and -303 are spine rows. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — Amendment 1 condition ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-PLAT-302 on LV-02 by INJ-02l, under the A-02 C0 slice (a second engine process on the same home appends model-free records while the live run writes and asks to resume it, which is refused as held; a third process writes its own home). AC5 covers the same branches at fixture layer, and the multi-process seam is the public composition. The live condition itself is owed to T103 and T121 and recorded by this contract's leg-closure record AC. (REQ-PLAT-302) *(deterministic · layer: fixture-verified)*
- [ ] AC10 — ADRs: SD-059. The PR re-confirms gap MAP-HAR R-POS206: the WAL and `synchronous=FULL` settings with macOS `fullfsync` meet fsync per batch. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-PLAT-102
REQ-PLAT-302
REQ-PLAT-303
REQ-PLAT-501
REQ-RUN-205
REQ-RUN-209
REQ-RUN-230
REQ-RUN-245
REQ-RUN-246

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (one stream of one StoreScope; the keystore a separate database; state durable before visible), **library of parts** (`ledger` standalone, builtins only on its SQLite subpath), **live-first acceptance**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-059 Chain format `sha256(prev || JCS(record))` and the verify report (consumers T25, T71, T72, T100).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-031 (T9); SD-015 (T16); SD-055, SD-056 (T21); SD-057, SD-060 (T23).
- **Anchors to re-confirm at build time:** R2:963–1003 (the row anchors); R2 Part 1, tiers and tamper evidence; L1:427; L5:480–481; L6:647.
- **Open questions and gaps:**
  - Gap MAP-PLAT G12 (class 3): answered by OQ-15 item 1 and written as Amendment 1 item A-02 (R01). Build to the stated C0 slice; nothing is withheld.
  - OQ-02 (answered, Mixed): the LV-02 residual cell of REQ-PLAT-302 is now defined by INJ-02l (AC9); it is no longer unscorable.
  - Gap MAP-RUN G-14 (class 2): the chain and `verify` sit here, in the store that stores them; REQ-RUN-309 and -335 are T40's.
  - Gap MAP-HAR R-POS206 (class 1): no conflict; re-confirm in the PR (AC10).
  - Gap MAP-LEGS 5 (class 2): T72 builds the ledger invariant checker on this ticket's `verify`.
