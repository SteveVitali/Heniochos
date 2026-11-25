# T5 — Envelope, outcomes, registry and glossary lint

- **Sequence:** 6 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T3
- **Run:** `implement-spec spec=docs/tickets/006_T5__envelope-outcomes-registry-and-glossary-lint.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1100 changed lines excl. generated/fixtures

## Goal

Declare in `contracts` the shapes every recorded fact and every scored result depends on, and generate the registries that admit writes: the ledger-event envelope with its reserved attributes and `unknown`-never-zero rule, the typed outcome vocabulary with `not-scorable` distinct from failure and the typed run outcomes, `outcome@1`, the contract registry generated from the adopted registry CSVs with exact-entry admission, the `KindSpec` shape and generated kind table, the event-kind naming rule, and the glossary data with its banned-forms lint.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-107](../2_canonical_spec.md#req-req-arch-107), [REQ-ARCH-109](../2_canonical_spec.md#req-req-arch-109), [REQ-ARCH-117](../2_canonical_spec.md#req-req-arch-117), [REQ-ARCH-121](../2_canonical_spec.md#req-req-arch-121), [REQ-ARCH-122](../2_canonical_spec.md#req-req-arch-122)
  - [§4.2](../2_canonical_spec.md#s4-2): [REQ-POS-521](../2_canonical_spec.md#req-req-pos-521)
- **Spec sections:** [§4.1](../2_canonical_spec.md#s4-1) (data, events and vocabulary paragraph); [§2.5](../2_canonical_spec.md#s2-5) (typed refusal; unknown is typed); [Appendix D.2](../2_canonical_spec.md#appx-d) and D.3 (reserved registries and the five proposed ledger spellings, admitted when round 1 generates the schemas).
- **Registry artifacts** (adopted by reference; read headers and the rows the generator needs): `docs/design/X1_artifacts/event-registry.csv`, `docs/design/X1r1_artifacts/canonical-event-registry.csv`, `docs/design/X1_artifacts/reserved-values.csv`, `docs/2_canonical_spec_artifacts/reserved-values-amendment-1.csv` (Amendment 1's `outcome.not-scorable-reason@1` domain, 18 source-qualified values), `docs/design/X1_artifacts/vocabulary-migrations.csv`; the lint baseline `docs/2_canonical_spec_artifacts/o4r1-lint-baseline.csv`.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A3:753, :755, :763, :767, :768 (`docs/design/A3_ontology_seed.md`)
  - P5:724 (`docs/research/P5_batteries_harness_libraries.md`)
  - X1:747 (`docs/design/X1_ontology_convergence.md`)
  - A3 §7.2 and §7.4, the banned and must-be-qualified terms, A3:598–680 (`docs/design/A3_ontology_seed.md`)
- **Hand-off:** [§4.8](../decomposition-prompt.md#reserved-strings) (reserved strings; only exact registered entries admit writes).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` for the OQ-07 answer.
- **Earlier tickets:** T1 (SD-001, SD-004); T2 (SD-146, SD-147, SD-148, SD-152, SD-153); T3 (SD-024 schema pattern, SD-026 identity types).

## In scope — deliverables

1. **Ledger-event envelope (SD-027).** The envelope schema with the reserved `resource`, `provenance` and `profile` attributes, and absence recorded as `unknown`, never zero. (REQ-ARCH-107)
2. **Outcomes (SD-028).** One outcome vocabulary for in-loop validators and offline scorers that keeps `not-scorable` (missing data) apart from failure; typed run outcomes from the closed set REQ-ARCH-122 lists, never a generic error; `outcome@1` with its not-scorable value, the reason domains themselves being T86's. (REQ-ARCH-117, REQ-ARCH-122)
3. **Contract registry and kind table (SD-029, SD-177).** Registries for events, reasons, actions, features and methods generated from the adopted CSVs, with admission only by an exact registered entry (never a namespace, wildcard or pattern); the `KindSpec` shape and the generated kind table that T21 loads; the event-kind naming rule (`<prefix>.<noun>.<verb>`, prefix the owning part or a registered domain prefix, `_` reserved for extensions); the D.3 proposed ledger spellings admitted by this generation. (REQ-ARCH-121)
4. **Glossary and lint (SD-030).** The A3/X1 glossary as data, with the distinction between model-facing modes and authority profiles, and a lint over the target set that fails on the banned forms of A3 §7.2 and §7.4 against the committed baseline. (REQ-ARCH-109, REQ-POS-521)

## Out of scope

- The identity and ref types, schema pipeline and digests: T3 (consumed).
- The runtime that loads the kind table and validates envelopes at append: T21.
- The use of the not-scorable reason domain (`outcome.not-scorable-reason@1`, registered by Amendment 1 in `reserved-values-amendment-1.csv`): T86. This ticket generates and admits the domain like any other.
- The `supply_chain.*` C0 records (committed audit files, OQ-07 #1): T14. Operator-layer settings records (OQ-07 #3): T31.
- Editing any adopted registry CSV or inventing a spelling not in it.
- The live closures: LV-01 (T101; T121), LV-10 (T105; T121), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — The envelope schema carries the three reserved attributes; a fixture event omitting one validates with `unknown`, and a test fails if any absent numeric attribute is written as zero. (REQ-ARCH-107) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A validator outcome and a scorer outcome share one type; `not-scorable` and failure are distinct values that no fold merges (property test over the vocabulary). (REQ-ARCH-117) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Run outcomes are exactly the closed set REQ-ARCH-122 lists; a generic error value does not type-check as a run outcome, and an unknown member is refused by `Check`. (REQ-ARCH-122) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Regenerating the registries from the adopted CSVs is byte-identical to the committed output (drift gate); every generated entry traces to a CSV row; the five D.3 spellings appear exactly once; the `outcome.not-scorable-reason@1` domain is generated from `reserved-values-amendment-1.csv` with all 18 values, each kept with its source qualification. (REQ-ARCH-121) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Admission accepts an exact registered entry and refuses, with a typed reason, an unregistered kind, a kind matching only a namespace, a wildcard and a pattern; a non-`_` kind that breaks the naming rule, or uses an unregistered prefix, is refused. (REQ-ARCH-121) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The glossary lint fails on each banned form planted in a target-set fixture, passes on the baseline entries, and fails when normative text presents a prompt mode as a permission mode. (REQ-ARCH-109, REQ-POS-521) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Registry cases are added to the `contracts` conformance fixtures (generation, admission and refusal cases above). *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-107, -117 and -121 on LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases); REQ-ARCH-122 on LV-10 (T105; T121); the CI rows REQ-ARCH-109 and REQ-POS-521 on LV-11 (T106; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — ADRs: the lint's target set (product docs and public identifiers; gap MAP-F G-3); and one per owned shared decision below. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-107
REQ-ARCH-109
REQ-ARCH-117
REQ-ARCH-121
REQ-ARCH-122
REQ-POS-521

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (unknown is typed, never zero), **reserved strings** (exact registered entries only), **live-first acceptance** (a not-scorable cell is missing data), **library of parts**, **precedence and the settled-wording table**; and the **public-API conventions** (T2).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-027 the ledger-event envelope; SD-028 typed outcomes, run outcomes and `outcome@1` (T13 consumes the REQ-ARCH-122 run-outcome set: its `run.terminal@1` is typed over it and does not redeclare it); SD-029 the contract registry and exact-entry admission; SD-030 the glossary and banned-forms lint; SD-177 the `KindSpec` shape and the generated kind table.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148, SD-152, SD-153 (T2); SD-024, SD-026 (T3).
- **Anchors to re-confirm at build time:** A3:753–768, A3 §7.2 and §7.4; X1:747; P5:724; the registry CSV row counts §4.8 of the hand-off states, with its Amendment 1 addendum's two added reserved strings.
- **Open questions and gaps:**
  - OQ-07 (answered): register #2 only. Amendment 1 (A-01) registered it as `outcome.not-scorable-reason@1` in `reserved-values-amendment-1.csv`, which this ticket's generator reads; #1 and #3 are refused or recorded through existing records at C0, so nothing else is registered.
  - Gap MAP-F G-3 (class 2): the lint target set is an ADR here; the baseline is `o4r1-lint-baseline.csv`.
  - A-AC co-location: REQ-POS-521 rides the glossary deliverable (twin REQ-ARCH-109); no conflicting clause was found.

> Amended 2026-11-21: spec Amendment 2 (item A2-02; operator, answer 1 of 2026-11-20) revises REQ-ARCH-109 (§4.1). Its banned and must-be-qualified forms bind the spec's normative text and every surface the glossary lint checks, with the exclusions its target-set ADRs record (the build's glossary-lint target-set ADR and any ADR that amends it). On the root README, the public documentation pages and the repository description, "agent" or "AI agent" may be used, qualified on first use, whether or not the lint checks them. Package READMEs and API identifiers keep the ban, and no other form's rule changes. This ticket's lint and its ADR-039 target set already meet the row, so its closure stands. DOC.3 and DOC.4 carry the public-prose notes.
