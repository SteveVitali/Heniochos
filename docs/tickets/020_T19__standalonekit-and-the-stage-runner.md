# T19 — StandaloneKit and the stage runner

- **Sequence:** 20 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T17, T18
- **Run:** `implement-spec spec=docs/tickets/020_T19__standalonekit-and-the-stage-runner.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1200 changed lines excl. generated/fixtures

## Goal

Build the conformance-kit machinery every part ticket from here on plugs into: `StandaloneKit`, the JSON `ConformanceReport`, and `runStandalone` running stages S0–S4 over T18's bare loop with an S6 hook for parts with real backends, in which a not-run stage never counts as a pass, a flaky scenario is quarantined only by a dated record, S3 includes the absent-seam refusal and S4 proves that limits fire and knobs have effects; plus the standalone-set declaration, the digest-bound conformance plan, the testkit's own kit and the testkit docs page.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-110](../2_canonical_spec.md#req-req-arch-110)
  - [§4.2](../2_canonical_spec.md#s4-2): [REQ-ARCH-111](../2_canonical_spec.md#req-req-arch-111), [REQ-ARCH-901](../2_canonical_spec.md#req-req-arch-901), [REQ-KRN-201](../2_canonical_spec.md#req-req-krn-201), [REQ-KRN-221](../2_canonical_spec.md#req-req-krn-221), [REQ-KRN-222](../2_canonical_spec.md#req-req-krn-222), [REQ-KRN-225](../2_canonical_spec.md#req-req-krn-225), [REQ-KRN-226](../2_canonical_spec.md#req-req-krn-226), [REQ-KRN-227](../2_canonical_spec.md#req-req-krn-227)
  - [§4.4](../2_canonical_spec.md#s4-4): [REQ-PLAT-406](../2_canonical_spec.md#req-req-plat-406), [REQ-PLAT-407](../2_canonical_spec.md#req-req-plat-407)
- **Spec sections:** [§2.3](../2_canonical_spec.md#s2-3) (the standalone-required set and the kit rule); [§2.2](../2_canonical_spec.md#s2-2) (the 40-part map); [§4.4](../2_canonical_spec.md#s4-4) section text above its table (kits; standalone adoption of `testkit`; tiers).
- **Design artifact:** `docs/design/X1_artifacts/ownership-map.csv` (one standalone contract owner per part).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A3:756, :757 (`docs/design/A3_ontology_seed.md`)
  - K7:1124, :1289, :1321, :1322, :1325, :1326, :1327 (`docs/design/K7_composition_definitions.md`)
  - L7:800, :801 (`docs/design/L7_test_strategy_ci.md`)
  - X3:1647 (`docs/design/X3_architecture_and_g2_readout.md`)
  - K7 §7 per-part stage table, from K7:1124; Part K7-D, K7:934–1100 (`docs/design/K7_composition_definitions.md`)
  - L7-C standalone, composition and workspace conformance, L7:262–350 (`docs/design/L7_test_strategy_ci.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T1 (SD-002 the LV-11 entry point and check registry, where CI-11a runs every kit); T2 (SD-149 the `contracts` major check); T5 (SD-028 outcomes); T8 (SD-045 graph rules for S0); T16 (SD-015); T17 (SD-043 evidence vocabulary); T18 (SD-047 the bare loop and fakes).

## In scope — deliverables

1. **Kit types and report (SD-048).** `StandaloneKit` and the JSON `ConformanceReport` published per part version; a not-run stage records why and is never a pass, so no part ships on not-run where its tier needs the live leg; quarantine of a flaky scenario needs a dated record that the report shows. (REQ-KRN-227)
2. **The stage runner.** `runStandalone` running the five C0 stages REQ-KRN-221 defines (S0 isolation, S1 public API, S2 bare-loop adoption, S3 contract scenarios, S4 knobs and limits), with an S6 hook for parts with real backends (S5 is C1); K7's per-part stage table, and S0–S4 for `documents`, `strategies` and `keystore` (with S6 on LV-08 for `keystore`); each part's adoption example compiled and run. (REQ-KRN-221, REQ-ARCH-110)
3. **S3 and S4 obligations.** S3 cases every kit must include: a typed refusal at construction on a missing configuration or seam with no permissive default, every embedded policy able to be turned off with its attempts visible, the part's events in its own namespace and the envelope, teardown that reverts every registration, and for the `authority` kit the floor no runtime input lowers. S4: every configurable knob declares a falsifiable effect test, limits fire, an inert knob blocks publication, and a dormant or untested knob is marked ineligible as an experiment factor. (REQ-KRN-201, REQ-KRN-222, REQ-PLAT-407)
4. **Standalone-set declaration and conformance plan.** The declared standalone-required set of thirteen parts (with `budget`, `authority` and `hosting` among them, `hosting` from C1) and the next adoption tier (`context`, `tools`, `instructions`, `verify`) at their C0 slices; a check that each standalone-required C0 part has its kit and an installed smallest adopter free of kernel, composer and server; a digest-bound S0–S6 conformance plan per standalone part naming its kernel-free public adoption, its actual backend and its declared foreign-consumer stage. (REQ-ARCH-901, REQ-ARCH-111, REQ-KRN-226, REQ-PLAT-406)
5. **Ownership review.** Review evidence that each part of the 40-part map has exactly one standalone contract owner, as `ownership-map.csv` lists. (REQ-KRN-225)
6. **The testkit kit and docs page.** `testkit`'s own kit (its runner invoking `runStandalone` over a bounded fake part kit; the `checkCensus` half joins when T26 lands) and the testkit docs page, with the sections T17, T18 and T20 contribute.

## Out of scope

- Each part's own kit, smallest adopter, docs page and example: that part's ticket, through this runner.
- The evidence vocabulary: T17. The bare loop and fakes: T18. Fixtures, oracles and timing: T20. The composition census and `checkCensus`: T26. The knob registry and validator: T27.
- S5 (one foreign loop, from C1) and S6's live legs themselves (LV-08 in T107; LV-09 in T118). The later slices of REQ-ARCH-901, -111, REQ-KRN-221, -226, -227 and REQ-PLAT-406.
- The live closures: LV-09 (T118, 1b), LV-11 CI-11a (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-13 CI-13a (T119, 1b).

## Acceptance criteria

- [ ] AC1 — `runStandalone` over a bounded fake part kit runs S0–S4 and writes a `ConformanceReport` that validates against its schema and T17's evidence vocabulary; an S6 stage on a part with no real backend is not applicable, and on one with a backend but no live run is not-run with a reason. (REQ-KRN-221, REQ-KRN-227) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A report with any not-run stage required by the part's tier is never summarised as passing, and the shipping check refuses it; a quarantined scenario without a dated record fails the report. (REQ-KRN-227) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — S2 fails a fake part that loads a kernel or composition module (module-load probe); S1 fails one whose test reaches a non-public export; S0 fails an injected graph violation (through T8's rules). (REQ-KRN-221, REQ-ARCH-110) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — S3 fails a fake part that substitutes a permissive default for a missing seam or config, one whose embedded policy cannot be switched off, one that emits outside its namespace or envelope, and one whose teardown leaves a registration; S3 passes a conforming fake that refuses with a typed `Refusal`. (REQ-KRN-201, REQ-KRN-222) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — S4 fails a fake knob with no effect test, a knob whose test passes with the knob inert, and a limit that never fires; such a knob is marked ineligible as an experiment factor in the report. (REQ-PLAT-407) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The standalone-set declaration lists the thirteen §2.3 parts with `hosting` at C1 and the next adoption tier; the check fails when a C0 standalone-required part lacks a kit or an installed smallest adopter, or when that adopter loads a kernel, composer or server (fixture parts). (REQ-ARCH-901, REQ-ARCH-111, REQ-KRN-226) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — A conformance plan fixture binds its digest and names kernel-free public adoption, the actual backend and the foreign-consumer stage; a plan missing any of them, or whose digest does not match, fails. (REQ-PLAT-406) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Review AC: the PR records that each of the 40 parts has exactly one standalone contract owner per `ownership-map.csv`; REQ-KRN-225 closes at engineered review and is listed as not live-verified. *(agentic · layer: engineered)*
- [ ] AC9 — The testkit kit passes through its own runner, and the testkit docs page exists with a compiled example importing only public `testkit` exports and the neutral confidentiality phrase only. *(deterministic · layer: fixture-verified)*
- [ ] AC10 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-110, -111, -901, REQ-KRN-226 and REQ-PLAT-406 on LV-09 at GATE-LIVE-1 (T118, 1b); REQ-KRN-221, -222, -227 and REQ-PLAT-407 on LV-11 CI-11a over the composed build (T106; T121), where every part's kit runs; REQ-KRN-201 on LV-13 CI-13a (T119, 1b). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC11 — ADR: SD-048. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-110
REQ-ARCH-111
REQ-ARCH-901
REQ-KRN-201
REQ-KRN-221
REQ-KRN-222
REQ-KRN-225
REQ-KRN-226
REQ-KRN-227
REQ-PLAT-406
REQ-PLAT-407

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the kit rule; the standalone-required set; kit stages S0–S4, S5 from C1, S6 for real backends), **live-first acceptance** (kits alone never close a C0 row; not-run is never a pass), **enforced safety by default** (the `authority` kit's floor), **confidentiality** (published docs), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (recorded in an ADR): SD-048 `StandaloneKit`, `ConformanceReport`, the stage runner and the standalone-set declaration.
- **Shared decisions consumed:** SD-001, SD-002, SD-004 (T1); SD-146, SD-147, SD-148, SD-149 (T2); SD-024, SD-026 (T3); SD-028 (T5); SD-045 (T8); SD-015 (T16); SD-043 (T17); SD-047 (T18).
- **Anchors to re-confirm at build time:** K7:1124 and :1289–1327; A3:756–757; X3:1647; L7:800–801; `ownership-map.csv`.
- **Open questions and gaps:** none touch this ticket.
