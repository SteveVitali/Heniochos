# T7 — testkit scaffold, contracts S0 and language policy

- **Sequence:** 8 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T3
- **Run:** `implement-spec spec=docs/tickets/008_T7__testkit-scaffold-contracts-s0-and-language.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 600 changed lines excl. generated/fixtures

## Goal

Create the `testkit` package and run the first conformance stage, `contracts` S0 (types only, no I/O), from the testkit and CI side so that no devDependency cycle forms; add the language and native-code admission check (TypeScript on the Node LTS reference runtime, native code only as ADR-admitted exec-boundary helpers, Python only at interop edges); and record the two architecture review rows against the C0 package set.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-114](../2_canonical_spec.md#req-req-arch-114), [REQ-ARCH-900](../2_canonical_spec.md#req-req-arch-900), [REQ-ARCH-913](../2_canonical_spec.md#req-req-arch-913)
- **Spec sections:** [§4.4](../2_canonical_spec.md#s4-4) section text (testkit responsibility and stages); [§2.2](../2_canonical_spec.md#s2-2) (the 40 parts and their packages); [§2.4](../2_canonical_spec.md#s2-4) invariants 1 and 6.
- **Spec artifact:** `docs/2_canonical_spec_artifacts/package-graph.csv` (SHA256 `2213cb9f…474b`, Amendment 1) (the C0 package rows and the `testkit` and `contracts` rows).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A3:760 (`docs/design/A3_ontology_seed.md`)
  - X3:1646, :1659 (`docs/design/X3_architecture_and_g2_readout.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T1 (SD-001 template, SD-004 matrix, the LV-11 check registry); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026, the `contracts` subpaths).

## In scope — deliverables

1. **`testkit` scaffold.** The `testkit` package from T1's template, with the dependency direction `package-graph.csv` gives it, ready for T17–T20's modules. (Supports REQ-ARCH-913.)
2. **`contracts` S0.** A static stage run from the testkit/CI side that proves `contracts` holds types, schemas and pure functions only, with no I/O import and no dependency beyond TypeBox, without `contracts` taking a devDependency on `testkit`. (Supports REQ-ARCH-913; the stage runner itself is T19's.)
3. **Language and native-code admission check.** A CI check that every part is TypeScript built for the Node LTS reference runtime; that native code appears only as an exec-boundary helper an ADR admits; and that Python appears only at an interop edge (none at C0). (REQ-ARCH-913)
4. **Architecture review records.** Review evidence for each clause of REQ-ARCH-114 (single repository, shared event model and docs site, separate backend and engine-adapter packages, no vendor SDK in a core part); and that the C0 packages match the C0 rows of the part map and package graph, with `keystore` its own package and no assumed part-to-package identity. (REQ-ARCH-114, REQ-ARCH-900)

## Out of scope

- The package-graph rules R0–R9, mutants and the AdoptionGraph CI gate: T8.
- The kit stage runner (`runStandalone` S0–S4), StandaloneKit and the testkit docs page: T19. Evidence vocabulary: T17. Bare loop and fakes: T18. Fixtures and oracles: T20.
- The Linux helper and its ADR admission: T108 (1b). Python interop (`pybridge`): round 2.
- REQ-ARCH-900's later slices (C1, C2, C3 parts and packages).
- The live closure of REQ-ARCH-913: LV-11 (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — `testkit` builds from the template; its dependency on `contracts` follows `package-graph.csv`; `contracts` has no dependency or devDependency on `testkit` (checked). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — `contracts` S0 passes on the tree and fails on each injected fixture: an I/O import (`node:fs`, `node:net`, `node:child_process`), a second runtime dependency, and a module with an import side effect. (REQ-ARCH-913) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The admission check fails on an injected native addon (a `.node` binary, a `binding.gyp`, a native-build dependency) not admitted by an ADR, on an injected Python source outside an interop edge, and on a non-TypeScript part source; it passes on the tree. (REQ-ARCH-913) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-913 on LV-11 over the composed build (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1), its Linux condition only by LV-12 (T120). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC5 — Review AC: the PR records a table of the C0 packages against the part map and `package-graph.csv`, listing Amendment 1's `deployment` package under the `platform` label as outside the 40-part map (one repository, one event model, one docs site; backends and engine adapters separate; no vendor SDK dependency in a core part; `keystore` its own package). REQ-ARCH-114 and REQ-ARCH-900 are listed as not live-verified and close at engineered review. *(agentic · layer: engineered)*
- [ ] AC6 — ADR: running `contracts` S0 from the testkit/CI side with no devDependency cycle (gap MAP-F R-1). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-114
REQ-ARCH-900
REQ-ARCH-913

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the kit rule; native helpers behind the exec boundary), **enforced safety by default** (Linux claimed only if LV-12 passes), **live-first acceptance**, **spikes are throwaway**, **precedence and the settled-wording table**; and the **public-API conventions** (T2).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none in `shared-decisions.csv`; the ADR in AC6 is this ticket's.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3).
- **Anchors to re-confirm at build time:** A3:760; X3:1646 and :1659.
- **Open questions and gaps:**
  - Gap MAP-F R-1 (class 2) names the graph gate for this ADR; `contracts` S0 now sits in this ticket (the plan's review revision 9 split), so the ADR is written here and T8 consumes it.
  - No open question touches this ticket.
