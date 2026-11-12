# T10a — Generated types name the registered sources they contain

- **Sequence:** 11a of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T10
- **Run:** `implement-spec spec=docs/tickets/011a_T10a__generated-types-name-registered-sources.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 500 changed lines excl. generated/fixtures

## Goal

Make the schema pipeline's generated TypeScript types (T3, ADR-023) name the registered sources they contain, instead of inlining the structure of each one. Then `src/generated/types.ts` and the API reports printed from it (T6, ADR-040) grow with the number of types, not with how deeply the types nest. The types stay identical; only their printed form changes.

This ticket was inserted at run time after T10. The coordinator counted these at c1ca172 (T10's ledger records only the totals):
- the generated `UsageRecord` is 9,622 lines, about 84 inlined copies of `RecordRef` (108 lines each);
- `CostRecord` is 9,069 lines: 77 copies of `RecordRef` and 4 of `Quantity` (459 lines each);
- `types.ts` grew about 21,000 lines, and `api/model.api.json` reached 1.1 MB.

Every later type that embeds a reference or a usage record would multiply that.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): [REQ-DX-122](../2_canonical_spec.md#req-req-dx-122) (one TypeBox definition per shape, the TypeScript type derived from it), [REQ-DX-123](../2_canonical_spec.md#req-req-dx-123) (one declaration site, the census) and [REQ-DX-113](../2_canonical_spec.md#req-req-dx-113) (per-plane subpaths, each with its API report). These are T3's and T6's rows; see Notes.
- **ADRs:**
  - ADR-023, the schema pipeline and the drift gate. This ticket amends its lines 18 and 27; its revisit trigger at line 39 has fired.
  - ADR-040, the API reports, the version-bump rule and the classifier.
  - ADR-041, the declaration census and the `contracts` entry rule.
  - ADR-052, the 0.x compatibility unit.
- **Code** (re-confirm at build time):
  - `tooling/schema/pipeline.mjs`, `deriveTypes` (about lines 43–76). The checker prints each registered type with `typeToTypeNode`, fully expanded. `DEEP_READONLY` (line 43) exists only as a string in the probe. The printer is given no enclosing declaration (line 70).
  - `tooling/test/schema-pipeline.test.mjs`. Lines 47–55 show how it builds a fixture registry in a temp tree.
  - `tooling/api/report.mjs` (about lines 80–113). Each report prints the declaration text and lists unexported declarations it reaches under `internal`.
  - `tooling/api/semver.mjs` (about lines 107–117). A changed signature of an export, or any difference in `internal`, classifies as major.
  - `packages/contracts/src/schemas.ts`, the only registry; `declaredSchemaSources` (line 81) has no alias.
  - `packages/contracts/src/sources/model.ts` (lines 45–73, 115, 130 and 154–156). The records are `Type.Unsafe` over inline builders, which is why their subtrees are registered types.
  - `tsconfig.base.json:12` (`exactOptionalPropertyTypes`).
  - The version touch points: `packages/contracts/package.json:3`, `CONTRACTS_MAJOR` at `packages/contracts/src/factory.ts:76` (and its doc comment near line 91), `packages/contracts/test/fixtures/reference-part.ts:78` and `packages/testkit/package.json:29`.
- **Earlier record:** `docs/build/runs/T10.md`, the size totals at line 186 and the parallel-run timeouts at line 109.
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.

## In scope — deliverables

1. **Named references in the derivation** (no requirement id; related to REQ-DX-122). The naming rule:
   - **Candidates.** A candidate is a `schemaSources` type whose fully expanded print contains an object type literal with at least one named property (an index signature alone does not count) and is shared by no other candidate. Two sources with equal expanded prints are not candidates, and both stay inline. Types that print as `string`, a template literal or a literal union are never candidates.
   - **Naming.** In each alias, every outermost non-root subtree whose expanded print equals a candidate's expanded print is printed as that candidate's name. The comparison is always against expanded prints, so an outer type such as `RecordRef` is matched before the types it contains. An alias's own root is never replaced. A candidate union flattened into a larger union stays inline, and the run ledger counts those cases.
   - **Method.** The method is the worker's to choose, and an ADR records it. It must meet the rule above, give the same result in any registry order (AC4) and print names unqualified. The checker stays the printer: a schema-walking emitter is the alternative ADR-023 rejected (ADR-023:34). The TypeScript type stays derived from its TypeBox source (REQ-DX-122).
2. **Regenerate** `packages/contracts/src/generated/types.ts` (`pnpm schemas`) and the API reports (`pnpm api`). Record the before and after counts in the run ledger: lines for `types.ts` and for `UsageRecord` and `CostRecord`, bytes for each report.
3. **Version** (no requirement id; related to REQ-DX-113).
   - Every reprinted export is `signature-changed`, and the subpath reports gain `internal` entries, so the classifier sizes the change as major (semver.mjs:112, :117). In 0.x that is a minor-position bump (ADR-040:30), so `contracts` goes from 0.1.0 to 0.2.0.
   - This needs no new ruling (ADR-052:39). Move `CONTRACTS_MAJOR` and its doc comment to `"0.2"`, the reference-part fixture to `"0.2"` and the testkit peer range to `^0.2.0`.
   - Do not change the classifier.

## Out of scope

- **The JSON Schema files.** Every `schemas/*.json` file stays byte-identical. Their `$defs` layout belongs to T3 and T10, as landed.
- **The TypeBox sources and the registry.** They are unchanged, and no type's structure changes.
- **T6's tooling.** The classifier's rule, the API report format and the census stay as they are. A structural-identity exemption in the classifier is out of scope; no ticket owns it.
- **Local `$defs`.** Giving local `$defs` that are not registered sources new exported names would add public exports and admission records. No ticket owns this.
- **Cross-package references.** Do not give one package's generated types an import from another package's generated types; no ticket owns this either. Today only `contracts` has a registry.

## Acceptance criteria

- [ ] AC1 — The naming rule of deliverable 1 holds.
  - **(a) A fixture.** A fixture registry, built in a temp tree the way `schema-pipeline.test.mjs:47–55` builds one, prints to an expected text. It has three nested object sources, a union source, a union source that also appears flattened inside a larger union, a source that prints as `string`, a source that is only an index signature, two sources with equal prints, and an optional nested source.
  - **(b) The real tree.** Re-expanding every name in `types.ts` reproduces the fully expanded derivation byte for byte. If the printer lays out re-substituted nodes differently from synthesized ones, compare token for token instead, and record that in the ADR. No non-root node that is not a name has an expanded print equal to a candidate's.
  - **One derivation.** AC1(b), AC2 and AC4 each derive over the real `contracts`. They share one derivation, made once in a `beforeAll`, so they stay inside the 120 s timeout.
  - **Mutants.** Removing the naming step, or naming innermost-first, fails (a) or (b).

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Identity. For every `schemaSources` entry, the generated alias and `DeepReadonly<Static<source>>` are identical types: the `toEqualTypeOf` relation, not only mutual assignability.
  - A tooling test builds a probe the way `deriveTypes` does, with `DEEP_READONLY` exported, and fails on any diagnostic.
  - A temp-copy mutant that drops a member or a `readonly` fails the test.
  - The drift gate passes.

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Size, recorded in the run ledger.
  - The ledger gives these counts before and after: the line count of `types.ts`, the line counts of `UsageRecord` and `CostRecord` (9,622 and 9,069 before), and each `api/*.api.json` byte count.
  - `UsageRecord` and `CostRecord` contain no inlined `RecordRef`, `StreamRef`, `EventRef`, `RunRef`, `StoreScope` or `Quantity`.
  - `git diff --stat` shows no change to any `schemas/*.json` file.

  *(deterministic · layer: engineered)*
- [ ] AC4 — Order independence and determinism.
  - Permuting the `names` map passed to `deriveTypes` gives the same set of (alias, path, name) references. The run ledger records whether the order of union members changes.
  - Two consecutive regenerations give byte-identical files.
  - These tests run with a 120 s timeout; T10 hit timeouts under the parallel run.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Version and the rest of the build.
  - `contracts` is at 0.2.0 with the touch points of deliverable 3 moved, and the run ledger records the classifier's verdict.
  - `pnpm lv11` is green except the expected `scope-104.overlap-scan corpus-not-supplied`.
  - The tests pass on both Node lines, and the pack harness passes.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — One ADR amends ADR-023 (lines 18 and 27; its trigger at line 39). It records:
  - the candidate rule and the method;
  - the measurements in the Goal;
  - the identity proof;
  - the assumption that `exactOptionalPropertyTypes` keeps an optional candidate as one subtree;
  - that a change to a named type now appears on that type's own export, and as `internal` in other reports, at the same classified size.

  *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. This is a run-time insert, and no requirement id is indexed to it.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (seams in `contracts`, no cross-part import), **reserved strings**, and **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Related requirement rows, not stamped.** This ticket changes how T3's derivation (REQ-DX-122) and T6's reports (REQ-DX-113) print, and touches neither row's ownership. The PR body cites both as related.
- **Decisions owned:** the naming rule and method in the generated types, recorded in the ADR that amends ADR-023. This ticket owns no shared decision from the plan.
- **Shared decisions consumed:**
  - SD-024, the schema source and generation pattern (T3, ADR-023);
  - SD-155, the API report format, the version-bump rule and the classifier (T6, ADR-040);
  - SD-158, the census and the `contracts` entry rule (T6, ADR-041);
  - the 0.x compatibility unit (T10, ADR-052).
- **Anchors to re-confirm at build time:** the line numbers under Load.
- **Why this is an insert.** The size grows with every type that embeds another. Fixing it before T11 keeps the printed reports and the committed history small for the rest of the chain. The insert is recorded under the manifest's `## Plan extensions`. A fresh-context review of this contract (decompose-spec Phase 4) asked for revisions, and they are applied here.
