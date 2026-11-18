# T20 — Fixtures, oracles and timing record

- **Sequence:** 21 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T17, T18
- **Run:** `implement-spec spec=docs/tickets/021_T20__fixtures-oracles-and-timing-record.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1100 changed lines excl. generated/fixtures

## Goal

Give `testkit` the deterministic fixture, comparison and oracle machinery the part kits and legs rely on: the `fixture@1` contract with fixture admission, golden comparison that allows only explicit reviewed differences, the crash and fault oracles with the mutant harness, the catalogue of the X2 walks' adverse branches at C0, the time basis that keeps fake-clock fixtures apart from observed elapsed waits, and the timing sample record (N ≥ 5 per condition, warm-ups apart, raw iterations kept).

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.4](../2_canonical_spec.md#s4-4): [REQ-ARCH-908](../2_canonical_spec.md#req-req-arch-908), [REQ-PLAT-403](../2_canonical_spec.md#req-req-plat-403), [REQ-PLAT-404](../2_canonical_spec.md#req-req-plat-404), [REQ-PLAT-405](../2_canonical_spec.md#req-req-plat-405), [REQ-PLAT-418](../2_canonical_spec.md#req-req-plat-418), [REQ-PLAT-419](../2_canonical_spec.md#req-req-plat-419)
- **Spec sections:** [§4.4](../2_canonical_spec.md#s4-4) section text above its table (ADR-34's rules: deterministic fixtures never stand in for stochastic quality, elapsed waits or stop evidence); [§14.1](../2_canonical_spec.md#s14-1) (the scenario walks and their C0 cells); [§3.8](../2_canonical_spec.md#s3-8) (pre-G0 provider fixtures are synthetic or from released legs); [§13.5](../2_canonical_spec.md#s13-5) (baselines: no comparison with an old figure).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - L7:797, :798, :799, :812, :813 (`docs/design/L7_test_strategy_ci.md`)
  - X3:1654 (`docs/design/X3_architecture_and_g2_readout.md`)
  - L7-B deterministic fixtures, replay and fault oracles, L7:154–261 (`docs/design/L7_test_strategy_ci.md`)
  - X2 scenario walks, the C0 walks' adverse branches (`docs/design/X2_scenario_walks.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T1, T2, T3 (layout, conventions, schemas and digests); T11 (SD-036 content and erasure types: encrypted first capture); T16 (SD-015); T17 (SD-043 evidence vocabulary); T18 (the bare loop and fakes the oracles run over).

## In scope — deliverables

1. **`fixture@1` and admission (SD-049).** The fixture contract and an admission check verifying source and provenance, fixed exogenous inputs, exact request and continuation identity, sanitation identity and encrypted first capture. (REQ-PLAT-403)
2. **Golden comparison.** A comparator that accepts only explicit, reviewed differences and keeps authority, order, usage, deadlines and digests in what it compares. (REQ-PLAT-404)
3. **Oracles and mutants.** Crash, mode, class and race oracles, and independent world and ledger oracles, with a mutant harness that each public core kit uses to kill its required mutants. (REQ-PLAT-405)
4. **Walk adverse-branch catalogue.** A catalogue of each C0 X2 walk's adverse branches bound to its §8 bindings, so a feature is claimed only after its walk's adverse branches have run; the run itself is on LV-02. (REQ-ARCH-908, C0 walks only)
5. **Time basis and timing record (SD-049).** A time basis that keeps fake-clock fixtures and actually observed elapsed waits as separate kinds, with timeout or lease expiry never accepted as target stop evidence; the timing sample record keeping N ≥ 5 per condition, separate warm-ups, raw iteration data and exact host, durability and workload qualifications. (REQ-PLAT-418, REQ-PLAT-419)
6. **Testkit docs-page section** for fixtures, oracles and timing.

## Out of scope

- The evidence vocabulary: T17. The bare loop and fakes: T18. The stage runner: T19.
- The ledger invariant checker and byte scan: T72 (built on these oracles). Live-job control: T98. NFT benchmarks: T99. Leg harness: T100.
- Running the walks live: LV-02 (T103; T121). Each part's mutants: that part's kit.
- The later slices: C1/C2 walks (REQ-ARCH-908); REQ-PLAT-418's later tiers; REQ-PLAT-419's C1 and C2 slices.
- The live closures: LV-02 (T103 at GATE-LIVE-0; T121), LV-03 HOST (T102; T121), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — Admission refuses a fixture missing any element REQ-PLAT-403 lists (one case each: provenance, exogenous inputs, request or continuation identity, sanitation identity, encrypted first capture) and admits a complete one; a plaintext captured fixture is refused. (REQ-PLAT-403) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The comparator fails on an unreviewed difference, passes on a difference listed in an explicit reviewed record, and fails when authority, order, usage, a deadline or a digest differs even if the rest matches. (REQ-PLAT-404) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Each oracle detects its seeded fault in a fake part (a crash point, a mode or class violation, a race), the world and ledger oracles disagree on a seeded divergence, and the mutant harness reports a surviving required mutant as a kit failure. (REQ-PLAT-405) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The catalogue lists each C0 walk's adverse branches with their §8 bindings; a claim check fails for a feature whose walk branches have no run result. (REQ-ARCH-908) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A fake-clock observation does not type-check where an observed elapsed wait is required, and a timeout or lease-expiry record is refused as stop evidence. This is REQ-PLAT-419's C0 slice (a refusal), closing at fixture-verified in round 1 and live in the round that exercises it. (REQ-PLAT-419) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — A timing claim with fewer than five samples in any condition, with warm-ups mixed into samples, without raw iterations, or without its host, durability and workload qualification is refused. (REQ-PLAT-418) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-PLAT-418 on LV-03 HOST, bound to the composed run's build and stores (T102; T121); the CI rows REQ-PLAT-403, -404 and -405 on LV-11, REQ-PLAT-405 in CI-11a (T106; T121). REQ-ARCH-908 owes no LV-02 closure: it is decided at round-1 exit and recorded unscorable on LV-02 (AC8), while its walk still runs on LV-02 (T103; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — Recall residual (OQ-02, Mixed; [§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-ARCH-908 is one of the ten rows §3.4.2 leaves undefined on their legs and decides at round-1 exit, beside REQ-SEC-435's OQ-10 cell (Amendment 1 with its 2026-11-12 erratum; class c, not definable without added runs). Its LV-02 conditions (reconciliation after a subject is terminal; the S-g migration-with-live-runs cell §14.1 assigns to LV-02) stay unscorable on LV-02 and are never reported passed; round-1 exit decides the row by a per-leg REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)), and it is no funded cell. The PR and `BUILD_INDEX.md` row say so. *(deterministic · layer: engineered)*
- [ ] AC9 — The testkit docs-page section is written. ADR: SD-049. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-908
REQ-PLAT-403
REQ-PLAT-404
REQ-PLAT-405
REQ-PLAT-418
REQ-PLAT-419

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (fixtures never stand in for live evidence; no false passes), **enforced safety by default** (encryption from the first write for captured fixtures), **confidentiality** (fixtures are synthetic, never from withheld material), **secrets**, **one ledger identity**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (recorded in an ADR): SD-049 the fixture and oracle harnesses, including the timing sample record.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-036 (T11); SD-015 (T16); SD-043 (T17).
- **Anchors to re-confirm at build time:** L7:797–813 and L7-B; X3:1654; the X2 walk list in §14.1.
- **Open questions and gaps:**
  - OQ-02 (answered, Mixed; Amendment 1, §3.4.2): REQ-ARCH-908 stays undefined on LV-02 (not definable without added runs) and is decided at round-1 exit (AC8); the fixture ACs proceed.
  - Gap MAP-F R-4 (class 2, ordering): T98 lands late, after its real parts; REQ-ARCH-908's walk runs on LV-02 (T103).
  - Gap MAP-F R-9 (settled by §3.8): pre-G0 provider fixtures are synthetic or come from released legs.
  - Gap MAP-LEGS item 5 (class 2): T72 builds the ledger invariant checker and byte scan on this ticket's oracles.
