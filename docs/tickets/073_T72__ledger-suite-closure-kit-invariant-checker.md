# T72 — Ledger suite closure, kit, invariant checker and byte scan

- **Sequence:** 73 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T20, T71
- **Run:** `implement-spec spec=docs/tickets/073_T72__ledger-suite-closure-kit-invariant-checker.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1100 changed lines excl. generated/fixtures

## Goal

Close the `ledger` conformance suite over the memory and SQLite adapters on both Node lines and ship it as a runner-independent kit a third-party backend can run; assemble the `ledger` kit (S0–S4, with S6 on LV-11) and its docs page; measure NFT-2's append and replay targets on macOS. Build the ledger invariant checker and the captured-content byte scan that T100's harness and every leg ticket run (SD-186).

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§5.1](../2_canonical_spec.md#s5-1): [REQ-POS-308](../2_canonical_spec.md#req-req-pos-308), [REQ-RUN-207](../2_canonical_spec.md#req-req-run-207), [REQ-RUN-249](../2_canonical_spec.md#req-req-run-249)
- **Spec sections:** [§5.1](../2_canonical_spec.md#s5-1) section text above its table (the `ledger` part, its kit and its C0 slice); [REQ-ARCH-909](../2_canonical_spec.md#req-req-arch-909) (a missed NFT target holds the performance claim; gap MAP-RUN G-9).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - P3:1014 (`docs/research/P3_pi_openclaw.md`)
  - R2:965, :1006 (`docs/design/R2_ledger_design.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T19 (SD-048: `StandaloneKit` and the stage runner); T20 (SD-049: fixture and oracle harnesses and the timing sample record); T23 (SD-060: `ledgerConformance(adapter)` and the case registry); T24 (SD-059: the chain format and verify report); T71 (SD-071: the system stream, erase and redact flow and the export profile).

## In scope — deliverables

1. **Suite closure.** T23's conformance suite completed over every case REQ-RUN-207 lists that C0 has (all but the server tier's idempotent retry), run on the memory and SQLite adapters on Node 24 and 26, and packaged so a third-party backend runs it without the Heniochos test runner. (REQ-RUN-207, REQ-POS-308)
2. **The `ledger` kit and docs page.** S0–S4 on T19's runner, S6 on LV-11 against the real SQLite backend (CI-11a), and the part's docs page, with T71's governance cases included. (REQ-RUN-207, REQ-POS-308)
3. **NFT-2 append and replay.** The regression benchmark the row names, run over its workload against the SQLite tier at full synchronous durability (commit-group latency percentiles and the 200-step replay time, each against the row's target), recorded with T20's timing sample record on the operator's Mac; a missed target holding the performance claim. (REQ-RUN-249)
4. **The ledger invariant checker and the byte scan (SD-186).** A checker over a store's records whose invariant set is taken row by row from cited spec rows and recorded in an ADR, built on T24's `verify` and T20's oracles, reporting each violation by invariant and location; a captured-content byte scan over a store's files that reports locations only. T100 and every leg ticket consume both. (no requirement id of this ticket; shared decision SD-186)

## Out of scope

- The suite harness and its first cases: T23; the SQLite store and chain: T24; lease, takeover and fence: T25; the governance primitives: T71.
- NFT-1 and the NFT aggregation across parts: T99. The LV-11 entry point and check registry: T1.
- The legs' use of the checker and scan: T100 to T107 and T115 to T121.
- Later slices: the Postgres adapter and its targets, and the server tier's idempotent retry (REQ-RUN-207 and REQ-RUN-249 C1 slices) (hand-off §5.1).
- The live closure: LV-11 (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — The suite runs every C0 case of REQ-RUN-207 green on memory and SQLite under Node 24 and 26 in the test matrix; a deliberately broken adapter fixture fails the matching case; the packed suite runs against a hand-rolled adapter from a tarball install with no Heniochos test runner. (REQ-RUN-207, REQ-POS-308) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The `ledger` kit passes S0–S4 on T19's runner with no kernel import, its S6 stage is registered for LV-11's CI-11a, and the docs page exists with snippets that run against the kit's fixtures. (REQ-RUN-207, REQ-POS-308) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The benchmark records commit-group p50 and p99 and the 200-step replay time on SQLite with `synchronous=FULL`, N ≥ 5 with warm-ups apart (T20's record), against the row's targets; a run that misses a target is reported as a held performance claim, never a pass. (REQ-RUN-249) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The checker reports 0 violations on clean memory and SQLite fixture stores and exactly one named violation for each seeded corruption, one per invariant in the ADR's set; each invariant names its source row. The byte scan finds a seeded plaintext canary in each store file kind and none in a clean store, printing locations only. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): the CI rows REQ-RUN-207 and REQ-POS-308 (CI-11a) and REQ-RUN-249 on LV-11 over the composed build's artifacts (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC6 — ADR: SD-186, recording the invariant set and its source rows (gap MAP-LEGS item 5). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-POS-308
REQ-RUN-207
REQ-RUN-249

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the kit rule; a third-party backend adopts the suite standalone), **one ledger identity**, **live-first acceptance** (kits alone never close a C0 row), **confidentiality** (the scan reports locations only), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-186 Ledger invariant checker (invariant set defined from cited rows) and the byte scan.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-048 (T19); SD-049 (T20); SD-060 (T23); SD-059 (T24); SD-071 (T71).
- **Anchors to re-confirm at build time:** R2:965, :1006 (the row anchors); P3:1014; the L7 regression benchmark the row names.
- **Kit:** the `ledger` kit (S0–S4, S6 on LV-11) and its docs page are this ticket's.
- **Open questions and gaps:**
  - Gap MAP-LEGS item 5 (class 2): the checker and scan live here (SD-186), built on T24's `verify` and T20's oracles, and stay out of LV-01's scope; the invariant set is an ADR (AC4, AC6).
  - Gap MAP-RUN G-9 (class 1): a missed NFT-2 target holds the performance claim (REQ-ARCH-909; AC3).
  - No Amendment 1 condition serves these rows, and no open question withholds an AC.
