# T8 — Package-graph and package-rule gate

- **Sequence:** 9 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T7
- **Run:** `implement-spec spec=docs/tickets/009_T8__package-graph-and-package-rule-gate.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1050 changed lines excl. generated/fixtures

## Goal

Make the normative package graph a CI gate from the first part package on. On top of T1's scanner, implement `checkIsolation` and the AdoptionGraph gate: U1's rules R0–R9 evaluated against `package-graph.csv` over the real workspace manifests, every public entry point's import graph, `devDependencies` and resolved installs; the package naming, satellite, `contracts`-only-shared, injected-seam, export-map, ESM, `engines`, `node:`-only, no-ambient-context, experimental-subpath, install-script and example-index rules; and the injected-violation, dependency and example mutants that prove each rule fires.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-112](../2_canonical_spec.md#req-req-arch-112), [REQ-ARCH-916](../2_canonical_spec.md#req-req-arch-916)
  - [§4.4](../2_canonical_spec.md#s4-4): [REQ-PLAT-410](../2_canonical_spec.md#req-req-plat-410)
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-100](../2_canonical_spec.md#req-req-dx-100), [REQ-DX-101](../2_canonical_spec.md#req-req-dx-101), [REQ-DX-102](../2_canonical_spec.md#req-req-dx-102), [REQ-DX-103](../2_canonical_spec.md#req-req-dx-103), [REQ-DX-104](../2_canonical_spec.md#req-req-dx-104), [REQ-DX-105](../2_canonical_spec.md#req-req-dx-105), [REQ-DX-106](../2_canonical_spec.md#req-req-dx-106), [REQ-DX-109](../2_canonical_spec.md#req-req-dx-109), [REQ-DX-120](../2_canonical_spec.md#req-req-dx-120), [REQ-DX-121](../2_canonical_spec.md#req-req-dx-121), [REQ-DX-150](../2_canonical_spec.md#req-req-dx-150), [REQ-DX-162](../2_canonical_spec.md#req-req-dx-162)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-302](../2_canonical_spec.md#req-req-scope-302)
- **Spec sections:** [§2.4](../2_canonical_spec.md#s2-4) (the package graph and AdoptionGraph invariants 1–8); [§2.2](../2_canonical_spec.md#s2-2) (parts and packages); [§12.6](../2_canonical_spec.md#s12-6) section text above its table; [§4.4](../2_canonical_spec.md#s4-4) section text.
- **Spec artifact:** `docs/2_canonical_spec_artifacts/package-graph.csv` (SHA256 `2213cb9f…474b`, Amendment 1) (all rows; the normative implementation graph).
- **Design artifacts** (reference data, not code to copy): `docs/design/U1_artifacts/adoption-index.csv` (the R9 example index format); `docs/design/U1_artifacts/check-graph.mjs` and `check-graph.out.txt` (the design-time check whose rules this ticket builds for real).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A3:758 (`docs/design/A3_ontology_seed.md`)
  - A4:569 (`docs/research/A4_prior_program_lessons.md`)
  - L7:804 (`docs/design/L7_test_strategy_ci.md`)
  - U1:1356, :1357, :1358, :1359, :1360, :1361, :1362, :1365, :1372, :1373, :1409, :1415 (`docs/design/U1_sdk_packages.md`)
  - X3:1662 (`docs/design/X3_architecture_and_g2_readout.md`)
  - U1:253–409, Part U1-A the package graph, with the R0–R9 table at U1:319–328 (`docs/design/U1_sdk_packages.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T1 (SD-001, SD-002 the LV-11 check registry, SD-003 the scanner, SD-004); T2 (SD-146, SD-147, SD-148, SD-149 the `contracts` major check); T3 (SD-024, SD-026); T7 (the `testkit` scaffold and its ADR on running `contracts` S0 from the testkit/CI side).

## In scope — deliverables

1. **The graph gate (SD-045).** `checkIsolation` and an AdoptionGraph CI gate that evaluates R0–R9 against `package-graph.csv` over built manifests, per-entry import graphs, `devDependencies` and resolved installs; acyclicity at every tier; no part depending on a composition; `sdk` adding no semantics beyond re-exports; standalone parts importing no composition; compositions using public exports only; satellites never imported by core parts; no deep or undeclared Heniochos import; an edge introduced at a tier targeting that tier or lower, and the C0 set building and passing its kits with every higher-tier package removed. (REQ-ARCH-112, REQ-ARCH-916, REQ-DX-102, REQ-DX-103, REQ-DX-104, REQ-DX-105, REQ-PLAT-410)
2. **Package and dependency rules.** One core package per part under one scope; a satellite only for one of the three isolation reasons REQ-DX-100 gives; built-in-only code behind a core subpath; `contracts` as the only package every part shares, with its own export and runtime-dependency limits; no third-party runtime dependency in a core part package beyond TypeBox in `contracts`, curated commodity dependencies in satellites, compositions and tooling packages; every other collaborator received as an injected seam typed in `contracts`. (REQ-DX-100, REQ-DX-101, REQ-DX-106, REQ-SCOPE-302)
3. **Module and export rules.** ESM-only packages with an explicit `exports` map of named subpaths carrying `types`, compiled JavaScript with declarations, no top-level await or import-time effects, and `engines.node` at the floor's minimum; core parts on `node:` built-ins and web globals without relying on `AsyncLocalStorage`, `async_hooks` or `diagnostics_channel` for correctness; experimental exports only under `./experimental`, none imported by the `sdk` defaults or the reference agent, and nothing internal exported. (REQ-DX-120, REQ-DX-121, REQ-DX-162)
4. **Install-script and native-helper manifest rule.** No published package declares an install script; native helpers are declared as per-platform optional dependencies. The digest check before first use is REQ-PLAT-109's (T108). (REQ-DX-109)
5. **Example index (R9).** A check over the example index that every non-composition part has an install-and-use example importing a package of its own part and no composition, compiled and run in CI against the bare loop; each part ticket supplies its own example. (REQ-DX-150)
6. **Mutants (SD-080).** One injected violation per rule, plus the required dependency and example mutants, each caught by the gate; effects and budget suites may use ledger stores as `devDependencies` without those becoming graph edges. (REQ-PLAT-410, REQ-ARCH-916)

## Out of scope

- The scanner and the LV-11 entry point: T1 (consumed). The `contracts` S0 stage and the language and native-code admission check: T7.
- The `contracts` major and peer-range check: T2. The declaration census and API reports: T6.
- The composition census and missing-binder mutant (invariant 8): T26.
- The Linux helper's digest check before first use (REQ-PLAT-109): T108 (1b). Each part's example: that part's ticket.
- The live closures: LV-11 over the composed build (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-DX-150 at GATE-LIVE-1 only (T121).

## Acceptance criteria

- [ ] AC1 — The gate reads `package-graph.csv` and passes on the tree; for each rule R0–R9 an injected-violation mutant (fixture packages, not product code) makes it fail with the rule id and the offending edge by location. (REQ-PLAT-410, REQ-ARCH-916, REQ-DX-103) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Injected fixtures each fail the gate: a dependency cycle; a part depending on each composition REQ-ARCH-112 lists; `sdk` exporting a symbol that is not a re-export; a standalone part importing a composition; a composition reaching a non-public export; a core part importing a satellite. (REQ-ARCH-112, REQ-ARCH-916) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The rules run on built manifests, per-entry import graphs, `devDependencies` and a resolved install; a deep import, an undeclared Heniochos import and an edge absent from `package-graph.csv` each fail; a ledger store used as a `devDependency` by an effects or budget suite does not count as a graph edge. (REQ-DX-104, REQ-DX-102) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — An edge from a C0 package to a higher-tier package fails; with every higher-tier package removed the C0 set builds and its kits run. (REQ-DX-105) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Naming and dependency fixtures fail as expected: a second core package for one part, a satellite with no third-party, native or vendor reason, a core part with a third-party runtime dependency, `contracts` with a runtime dependency beyond TypeBox and `node:` built-ins, a package other than `contracts` shared by every part. A composition or tooling package with a curated dependency passes. (REQ-DX-100, REQ-DX-101, REQ-DX-106, REQ-SCOPE-302) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — REQ-SCOPE-302's property evidence: a fixture and an API report over the composed build show core packages free of third-party runtime dependencies and the commodity dependencies in satellites; listed as not live-verified, re-read on LV-11 where one exists. (REQ-SCOPE-302) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Module fixtures fail as expected: a CommonJS entry, an `exports` subpath without `types`, a top-level await, an import-time effect, a missing or wrong `engines.node`, a core part using `AsyncLocalStorage` for correctness, an experimental export outside `./experimental`, an `sdk` default importing an experimental subpath, an exported internal symbol. (REQ-DX-120, REQ-DX-121, REQ-DX-162) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — A fixture package with an install script fails; a native helper declared other than as a per-platform optional dependency fails. REQ-DX-109 closes only after T108's digest check lands, so its live closure is GATE-LIVE-1 (gap MAP-MS R6). (REQ-DX-109) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The R9 check fails on an index with a non-composition part lacking an example, an example importing a composition, and an example that imports no package of its own part; the check runs each indexed example against the bare loop once T18 lands, and reports not-run, never pass, for a part whose example has not landed. (REQ-DX-150) *(deterministic · layer: fixture-verified)*
- [ ] AC10 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): the CI rows (REQ-ARCH-112, REQ-ARCH-916, REQ-DX-100, REQ-DX-101, REQ-DX-102, REQ-DX-103, REQ-DX-104, REQ-DX-105, REQ-DX-106, REQ-DX-109, REQ-DX-120, REQ-DX-121, REQ-DX-150, REQ-DX-162, REQ-PLAT-410) on LV-11 over the composed build: at GATE-LIVE-0 (T106) and GATE-LIVE-1 (T121), with REQ-DX-150 and REQ-DX-109 at GATE-LIVE-1 only (T121); REQ-SCOPE-302's property evidence is re-read there. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC11 — ADRs: one per owned shared decision below, including the devDependency store-adapter exclusion (gap MAP-RUN G-7). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-112
REQ-ARCH-916
REQ-DX-100
REQ-DX-101
REQ-DX-102
REQ-DX-103
REQ-DX-104
REQ-DX-105
REQ-DX-106
REQ-DX-109
REQ-DX-120
REQ-DX-121
REQ-DX-150
REQ-DX-162
REQ-PLAT-410
REQ-SCOPE-302

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the normative graph and invariants 1–8), **live-first acceptance**, **spikes are throwaway**, **out of scope**, **precedence and the settled-wording table**; and the **public-API conventions** (T2). These rules themselves become the manifest's graph-rules item, binding every later part ticket.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-045 isolation and graph rules R0–R9 against `package-graph.csv`, with the mutants and the R9 example index; SD-080 effects and budget suites use ledger stores as `devDependencies`, not graph edges.
- **Shared decisions consumed:** SD-001, SD-002, SD-003, SD-004 (T1); SD-146, SD-147, SD-148, SD-149 (T2); SD-024, SD-026 (T3); T7's ADR on `contracts` S0.
- **Anchors to re-confirm at build time:** U1:1356–1415 and U1:319–328; A3:758; X3:1662; L7:804; A4:569; the `package-graph.csv` row set: 58 packages after Amendment 1, which added the kernel-free C0 `deployment` package (A-12, OQ-05; T85's), so the gate covers it like any other C0 package.
- **Open questions and gaps:**
  - Gap MAP-F R-1 (class 2): `contracts` S0 runs from the testkit/CI side with no devDependency cycle; T7 writes that ADR, and this gate respects it.
  - Gap MAP-F R-6 (settled): `compose` cannot import `budget`; the envelope reaches it through an injected seam (REQ-DX-102).
  - Gap MAP-RUN G-7 (class 2): store adapters used as `devDependencies` are excluded from graph edges; ADR.
  - Gap MAP-AUTH R5 (settled): with no authority satellite in the graph, the exec parser is pure TypeScript (REQ-DX-106).
  - Gap MAP-MS R6 (class 2): REQ-DX-109 closes when this ticket and T108 have both landed, so its live closure falls in 1b.
  - OQ-21 (answered, A) touches REQ-DX-106 only through the compositions reading policy files; nothing here changes.
