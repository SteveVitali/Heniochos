REVIEW REVISE

All ten findings are applied, and each one is applied correctly. I checked the new text against the tree at c1ca172. Two problems are new, and three wording points are optional.

**Applied correctly:**
- **1:** the Goal's counts are right and attributed to the coordinator, and AC3 now lists the six inlined types.
- **2 and 3:** the candidate rule, outermost-first naming against expanded prints, no root replacement, equal prints left inline, the flattened-union exception, and the fixture plus mutants in AC1.
- **4:** the method constraints, including ADR-023:34.
- **5:** AC2 now asks for identity over `schemaSources`, with `DEEP_READONLY` exported and the mutants.
- **6:** AC4 checks the (alias, path, name) set and gives the tests a 120 s timeout.
- **7:** the 0.2.0 bump and its four touch points. I re-grepped: there is no other `"0.1"` literal or `^0.1.0` pin outside `docs/` and the fixtures.
- **8:** AC6 amends ADR-023 at lines 18, 27 and 39.
- **9:** the Load additions; every line number cited there checks out.
- **10:** Requirement IDs now says "None" with no REQ token, deliverables and out-of-scope bullets name ids or owners, and Notes names SD-158.

**New problems:**

1. **BLOCKING: the rule would name unrelated string maps `AccountVector`.**
   - `AccountVector` prints as `{ readonly [x: string]: string; }` (types.ts:8368–8370).
   - Unrelated maps print the same way: ExperimentCell's `levels` (types.ts:1137–1139, from pairs.ts:15), and compute's `env` and `allowlist` (compute.ts:38, :52).
   - The rule as written makes `AccountVector` a candidate, and AC1(b) would then require `env: AccountVector` in the `./compute` report. That name would be false.
   - Fix, deliverable 1 "Candidates" first sentence: "A candidate is a `schemaSources` type whose fully expanded print contains an object type literal with at least one named property (an index signature alone does not count) and is shared by no other candidate."
   - Fix, AC1(a): add "a source that is only an index signature" to the fixture list.

2. **BLOCKING: AC1(b) as worded fails on every candidate's own root.**
   - "No node that is not a name has an expanded print equal to a candidate's" includes each candidate alias's own root. That root always equals the candidate's print.
   - Fix, AC1(b) second sentence: "No non-root node that is not a name has an expanded print equal to a candidate's."

**Optional:**

3. AC1(a) does not test the flattened-union case that deliverable 1 defines. Add "a union source that also appears flattened inside a larger union" to the fixture list.
4. AC6 says "T10's measurements", but the Goal says the coordinator counted them. Change it to "the measurements in the Goal".
5. AC1(b)'s byte-for-byte comparison prints parsed and re-substituted nodes. If the printer lays those out differently from the synthesized nodes, compare token for token instead, and record that in the ADR.

**Fit:** it still fits in 500 counted lines. I estimate about 120–150 for the method, 180–220 for the tests (the fixture registry counts as fixtures), about 60 for the ADR and about 10 for the bump. AC1(b), AC2 and AC4 each derive over the real `contracts`, so they should share one derivation in a `beforeAll` to stay inside the 120 s timeout.

**Conflicts and format:** nothing new. The header, sections, layers and the universal AC match the template.