# T25 — Run lease, takeover, maintenance fence and migration gate

- **Sequence:** 26 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T24
- **Run:** `implement-spec spec=docs/tickets/026_T25__run-lease-takeover-maintenance-fence-and.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures

## Goal

Make the ledger the single holder of a run's right to write: the run lease kept on the run row beside the writer fence, renewed by a timer independent of the loop and never recorded as events; the takeover rules that raise the fence by compare-and-set and record why on `ledger.run.resumed`; `RunWriter` as the only way effects and drivers reach the lease; and the maintenance fence with drain and the migration writer- and reader-version gate on SQLite, using the D.3 maintenance and migration spellings.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-814](../2_canonical_spec.md#req-req-arch-814), [REQ-ARCH-904](../2_canonical_spec.md#req-req-arch-904), [REQ-ARCH-920](../2_canonical_spec.md#req-req-arch-920)
  - [§5.1](../2_canonical_spec.md#s5-1): [REQ-DX-154](../2_canonical_spec.md#req-req-dx-154)
  - [§5.2](../2_canonical_spec.md#s5-2): [REQ-RUN-330](../2_canonical_spec.md#req-req-run-330), [REQ-RUN-331](../2_canonical_spec.md#req-req-run-331)
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-148](../2_canonical_spec.md#req-req-dx-148)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-307](../2_canonical_spec.md#req-req-scope-307)
- **Spec sections:** [§5.1](../2_canonical_spec.md#s5-1) and [§5.2](../2_canonical_spec.md#s5-2) section text above their tables; [§2.6](../2_canonical_spec.md#s2-6) (streams and transaction domains); [Appendix D.3](../2_canonical_spec.md#appx-d) (the maintenance-fence and migration spellings, and the writer fence kept distinct from the maintenance fence).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A4:574 (`docs/research/A4_prior_program_lessons.md`)
  - R3:1117, :1118 (`docs/design/R3_effect_transaction_model.md`)
  - U1:1397, :1402 (`docs/design/U1_sdk_packages.md`)
  - X2:906 (`docs/design/X2_scenario_walks.md`)
  - X3:1650, :1666 (`docs/design/X3_architecture_and_g2_readout.md`)
  - R2 §3 Part 1, fencing, R2:347–619 (`docs/design/R2_ledger_design.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the SR-11 record for REQ-SCOPE-307).
- **Earlier tickets:** T3 (SD-025); T9 (`RunWriter`, `RunLease`, `EventSink`, `ComputeFence` types); T16 (SD-015); T23 (commit groups, the writer fence check, the suite harness); T24 (the SQLite store; SD-059 the chain format and verify report).

## In scope — deliverables

1. **Run lease (SD-061).** The lease on the run row beside the fence, carrying the holder fields REQ-RUN-330 lists and an expiry on the store's clock; renewal by a timer at `leaseMs / 3` with the local-tier defaults, independent of loop iterations and not written as ledger events; a lost lease as a hard stop for its holder. (REQ-RUN-330, REQ-DX-154, REQ-SCOPE-307)
2. **Takeover.** Takeover allowed only on the four conditions REQ-RUN-331 names (expired, released, dead process on the same host, operator force); the fence raised by compare-and-set; `ledger.run.resumed` recorded with the reason. (REQ-RUN-331)
3. **`RunWriter` as the only access path.** `RunWriter` over the store extending the minimal `EventSink` with run id, fence and head, positions as numbers; effects consume the lease only through the `RunLease` seam and drivers only through `RunWriter`; `ComputeFence` left to `sandbox` and `hosting` to implement. (REQ-ARCH-904, REQ-DX-148, REQ-DX-154)
4. **Maintenance fence and migrations.** On SQLite, store migrations under a maintenance fence with drain (`ledger.maintenance.fence_taken`/`_released`, `ledger.migration.step_applied`), each step declaring minimum writer and reader versions; a writer below the minimum refused; a step either fences live writers or is restricted to changes every admitted older writer tolerates; runs keep their spec version. (REQ-ARCH-814, REQ-ARCH-920)
5. **REQ-SCOPE-307 clause map.** For each clause of the A-AC row, its implementation and evidence: the fenced single writer and token check (T23), the lease timer and lost-lease hard stop (here), intent durable before a side effect (T23's group rule; T37), cancellation and pause re-read at every step boundary (T51, T65; T37 re-checks lease and cancel at dispatch); the key-derivation clause is superseded by REQ-RUN-320/-321 (T28) under SR-11, and the wave boundary is the C1 slice. (REQ-SCOPE-307)
6. **Ledger kit cases** for the above, for T72's kit.

## Out of scope

- Commit groups, the fence check at append and the suite harness: T23. The SQLite store, hash chain and verify: T24.
- Effect claims and the EffectGate: T37. Delivery primitives: T28. The idempotency-key derivation: T9 (SD-032). Recovery and resume: T39–T41. Kernel cancellation checks: T65.
- `ComputeFence` implementations: the local process-group `ComputeFence` is T61's (SD-097), and T46 keeps only the seam or fake; hosting is round 2.
- Postgres expand-only migrations (REQ-ARCH-920's C1 slice); waves (REQ-SCOPE-307's C1 slice).
- The live closures: LV-02 (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-09 (T118, 1b), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — A lease holds every REQ-RUN-330 field; with a fake timer the renewal fires every `leaseMs / 3` whatever the loop is doing (a blocked-loop fixture still renews); no renewal appears in the ledger; on renewal failure past expiry the holder stops and its next append is refused. (REQ-RUN-330, REQ-SCOPE-307) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Takeover succeeds on each of the four conditions and is refused against a live holder; a successful takeover raises the fence by compare-and-set, the old holder's next append is refused, and `ledger.run.resumed` carries the reason. (REQ-RUN-331) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — `RunWriter` exposes run id, fence and head and numeric positions over a minimal `EventSink`; a graph check fails if `effects` or a driver reaches the lease other than through `RunLease`/`RunWriter`. (REQ-ARCH-904, REQ-DX-148, REQ-DX-154) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — On a SQLite fixture store, a migration takes the maintenance fence, drains live writers, records the D.3 events, declares minimum versions, and refuses a writer below the minimum; a non-tolerated step without the fence is refused; runs created before the migration keep their spec version. (REQ-ARCH-814, REQ-ARCH-920) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The maintenance fence and the writer fence never share a record (schema and store test). *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The PR records the REQ-SCOPE-307 clause map of deliverable 5, with the SR-11 superseded clause and both ids; clauses implemented elsewhere are verified on LV-02 against their implementing tickets. (REQ-SCOPE-307) *(agentic · layer: engineered)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-904, REQ-DX-154, REQ-RUN-330, -331 and REQ-SCOPE-307 on LV-02 (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-DX-148 on LV-09 (T118, 1b); the CI rows REQ-ARCH-814 and -920 on LV-11 (T106; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — Amendment 1 leg condition ([§3.4.2](../2_canonical_spec.md#s3-4-2); `leg-amendments-r1.csv`), for the cells first written as unscorable: REQ-RUN-331 by INJ-02l on LV-02 (COMPOSED, +0 model runs, GATE-LIVE-0 and GATE-LIVE-1; T103, T121): inside the leg's two-writer-processes injection, a second engine process on the same home appends model-free records and requests resume of the live run, and a third writes on an independent home, expecting SQLite to serialize both processes' writes (whole commit groups, a verifying chain, zero checker violations), resume of the live run refused as held (takeover only on expiry, release, a dead holder or operator force), and the independent home on its own store. AC2 covers the takeover branches at fixture layer. The live condition itself is owed to T103 and T121 and recorded by this contract's leg-closure record AC. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — ADR: SD-061. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-814
REQ-ARCH-904
REQ-ARCH-920
REQ-DX-148
REQ-DX-154
REQ-RUN-330
REQ-RUN-331
REQ-SCOPE-307

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (one fenced writer; state durable before visible), **reserved strings** (the D.3 spellings, admitted by T5's generation), **live-first acceptance**, **library of parts** (effects reach the lease only through a seam), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (recorded in an ADR): SD-061 the run row and `RunLease`, the takeover rules and the reason on `ledger.run.resumed`.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-025, SD-026 (T3); SD-015 (T16); SD-059 (T24).
- **Anchors to re-confirm at build time:** R3:1117–1118; X3:1650 and :1666; X2:906; U1:1397 and :1402; A4:574; the D.3 spellings in the generated registry.
- **Open questions and gaps:**
  - OQ-02 (answered, Mixed; Amendment 1, §3.4.2): INJ-02l defines REQ-RUN-331's LV-02 cells first written as unscorable (AC8); none stays undefined.
  - SR-11 (design governs): REQ-SCOPE-307's key-from-call-id clause is superseded by REQ-RUN-320/-321; record it with both ids. The row moved here with its twin REQ-RUN-330 (plan review revision 10).
  - Gap MAP-F R-2 (class 2): REQ-ARCH-920 and -814 sit here after the RUN-3 split.
