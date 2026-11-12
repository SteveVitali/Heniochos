REVIEW REVISE

I read the contract (sha 4f2b…acaf), T10's contract and run ledger, pipeline.mjs, report.mjs, semver.mjs, census.mjs and their tests, schemas.ts, sources/accounting.ts and model.ts, ADR-023/040/041/052, the three spec rows, the manifest sections, the template and layout.md. The counts below come from read-only text scans of types.ts at c1ca172.

1. **BLOCKING: the Goal and AC3 name the wrong inlined types.**
   - UsageRecord (types.ts:9991–19612) has no `readonly dimension:` line, which is Quantity's first member (types.ts:1144). So it holds no Quantity. It holds 84 copies of RecordRef's 108-line body (types.ts:348–455).
   - CostRecord (types.ts:19613–28681) holds 77 RecordRef copies and 4 Quantity copies. It does not inline UsageRecord: its `usage` is `Type.Array(p.recordRef())` (model.ts:130).
   - T10.md:186 records only the 1.1 MB and the roughly 21,000 lines. The per-alias figures are not in it.
   - As a result, AC3's "no longer contain an inlined Quantity or UsageRecord" is already true of UsageRecord and cannot fail.
   - Fix, Goal bullets: "`UsageRecord` is 9,622 lines, about 84 inlined copies of `RecordRef` (108 lines each); `CostRecord` is 9,069 lines, 77 `RecordRef` and 4 `Quantity` copies (459 lines each) — the coordinator's count at c1ca172; T10's ledger records the totals."
   - Fix, AC3 bullet 2: "`UsageRecord` and `CostRecord` contain no inlined `RecordRef`, `StreamRef`, `EventRef`, `RunRef`, `StoreScope` or `Quantity`; the ledger gives their line counts before (9,622; 9,069) and after."

2. **BLOCKING: "a subtree equal to another registered type" has no defined meaning.**
   - `Instant`, `UInt` and `WorkspacePath` all print as `string` (UInt is `Type.String`, accounting.ts:19,40).
   - Ten aliases are literal unions (MutationOutcome, RunOutcome, EffectState, ResourceDimension, UsagePurpose and others). `Digest` and `ContentDigest` are template literals.
   - So AC1 as written would rename every `string` member as one of three names. That cannot be done deterministically, and it would be false: `Refusal.reason` is not a `UInt`.
   - Naming at the root also allows `type UInt = Instant; type Instant = UInt`, which is a circular alias.
   - Fix: replace deliverable 1's first sentence and AC1's first line with this rule. "A candidate is a `schemaSources` type whose fully expanded print contains an object type literal and is shared by no other candidate. In each alias, every outermost non-root subtree whose expanded print equals a candidate's expanded print is printed as that candidate's name. An alias's own root is never replaced. Equal candidates both stay inline. A candidate union flattened into a larger union stays inline, and the ledger counts those cases."

3. **BLOCKING: substitution order and the AC1 test oracle.**
   - The types nest: RecordRef ⊃ StreamRef (types.ts:244–345) ⊃ EventRef (the recovery `terminal`) ⊃ RunRef ⊃ StoreScope.
   - If a pass names the inner types first and then compares against expanded prints, it never matches RecordRef. The 84 copies would stay. AC1 does not say whether "equal" compares expanded or generated forms, so it cannot catch this.
   - Fix, AC1 bullets:
     - "(a) A fixture registry in a temp tree, built the way schema-pipeline.test.mjs:47–55 builds one, prints to an expected text. It has three nested sources, a union source, a `string` source, two equal object sources and an optional nested source."
     - "(b) On the real tree, re-expanding every name reproduces the expanded derivation byte for byte, and no non-reference node's expanded print equals a candidate's."
     - "Removing the naming step, or naming innermost-first, fails (a) or (b)."

4. **ADVISORY: method 2 does not work as stated.**
   - The output names no alias at all (0 `DeepReadonly`, and no alias names inside bodies). Nested instantiations therefore carry no per-source alias. The probe aliases (pipeline.mjs:54) do not change that.
   - Composing would need a type-level lookup. That is structural matching again: first match in registry order, distributive over unions unless written `[T] extends [X]`.
   - The printer gets an undefined enclosing declaration (pipeline.mjs:70), so references need a check that they print unqualified.
   - Fix: replace "Two possible methods: …" with "Either method meets AC1's rule, does not depend on registry order (AC4) and prints names unqualified. The checker stays the printer: a schema-walking emitter is ADR-023's rejected alternative (ADR-023:34)."

5. **ADVISORY: AC2 is feasible but weak.**
   - `DeepReadonly` exists only as a string inside the probe (pipeline.mjs:43).
   - A namespace of types cannot be indexed by key, so "every entry" needs a generated probe.
   - Mutual assignability ignores property `readonly`, so it does not prove "structurally identical".
   - `declaredSchemaSources` (schemas.ts:81) has no alias.
   - Fix: "For every `schemaSources` entry the alias and `DeepReadonly<Static<source>>` are identical types (the `toEqualTypeOf` relation). A tooling test builds a probe the way `deriveTypes` does, with `DEEP_READONLY` exported, and fails on any diagnostic. A temp-copy mutant that drops a member or a `readonly` fails it."

6. **ADVISORY: AC4 cannot fail.**
   - Permuting the order can change which name is picked, but never the structure.
   - Fix: "Permuting the `names` map passed to `deriveTypes` gives the same set of (alias, path, name) references; the ledger records whether union member order changes."
   - Give the test a 120 s timeout. T10 hit timeouts under the parallel run (T10.md:109).

7. **ADVISORY: the version deliverable is right but unstated, and it should be stated.**
   - Every reprinted export is `signature-changed`, which is major (semver.mjs:112).
   - Subpath reports gain `internal` entries (report.mjs:111–113), and any internal difference is also major (semver.mjs:117). `./model` exports only 8 names (model/index.ts:7).
   - In 0.x, major-sized means 0.(y+1) (ADR-040:30). ADR-052:23 and :38–39 carry that into `CONTRACTS_MAJOR` and every part's literal.
   - T10 stopped at Phase 0 over the first such bump (T10.md:21).
   - Fix, deliverable 3: "The classifier sizes this major, so `contracts` goes 0.1.0 → 0.2.0. No new ruling is needed (ADR-052:39). Touch points: package.json:3, `CONTRACTS_MAJOR` at src/factory.ts:76 (and its doc at :91), test/fixtures/reference-part.ts:78 to `"0.2"`, packages/testkit/package.json:29 to `^0.2.0`."
   - Add those files to Load.

8. **ADVISORY: no conflict with landed decisions, but the ADR must amend ADR-023.**
   - Nothing landed requires self-contained signatures:
     - ADR-040:16 lists reached unexported declarations under `internal`.
     - semver.mjs:107–117 compares every export and every internal, so detection keeps its size.
     - census.mjs:30–35 reads export names only.
     - schema-pipeline.test.mjs:39–40 and accounting.test.ts:261–263 check names only.
   - What this ticket changes is ADR-023:18 ("printed … from DeepReadonly<Static<source>>") and :27 ("expanded structurally"). Its revisit trigger at :39 has fired.
   - Fix, AC6: "The ADR amends ADR-023 (lines 18 and 27; trigger at 39). It records the candidate rule, the measurements and the identity proof. It also records that a change to a named type now appears on that type, and as `internal` elsewhere, at the same size."

9. **ADVISORY: Load gaps.**
   - Add tooling/test/schema-pipeline.test.mjs.
   - Add model.ts:45–73, 115 and 154–156. The records' types are `Type.Unsafe` over the inline builders, which is why their subtrees are the registered types.
   - Only packages/contracts has a `src/schemas.ts`.
   - The ADR should record the assumption that `exactOptionalPropertyTypes` (tsconfig.base.json:12) keeps an optional candidate as one subtree.

10. **ADVISORY: format.**
    - (a) `## Requirement IDs` names REQ-DX-122 and REQ-DX-113. With `req_index_literal_from: 1` (MANIFEST:15), the validator greps that section (check-build-memory.sh:1207–1210) and warns that it stamps ids indexed to T3 and T6 (MANIFEST:652, :655). Fix: "None: a run-time insert; no requirement id is indexed to it." Move the related-ids sentence to Notes.
    - (b) Deliverables should carry an id note (template:27): "(no requirement id; related REQ-DX-122)".
    - (c) The "Local `$defs`" and "Cross-package references" bullets name no owner (layout.md:253). Add "(no ticket owns it)".
    - (d) In Notes, name ADR-041's decision as SD-158 (ADR-041:6).
    - Everything else matches the template. The filename and id pass check-build-memory.sh:379–380. The chain row and the `## Plan extensions` line (MANIFEST:3106–3107) must land with the file.

**Fit:** with findings 2, 3 and 7 written into the contract, one fresh context can do this. My estimate is about 300–400 counted lines: the method about 100, tests about 150, the ADR about 50, the bump about 10.