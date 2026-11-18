REVIEW REVISE

**Round 3 against the contract (`:N` is a contract line; repository cites are at 7e2ee3d)**
- **F1 is met.** D4 :127 requires the README copy to change in step, byte for byte. Load :79 now names both files, and AC4's tail at :164 names docs.test.ts.
  - docs.test.ts:25 compares the first ```ts block of README.md (:80–103, so the content at :81–102) with frontmatter.ts, which is identical today.
  - :22 needs backticked surface names. Their prose is outside the block, and "No other README text changes" leaves it alone.
  - documents-yaml's bounds.test.ts:14 walks only its own `test/`, so a deadline below 30,000 in the example trips nothing. The suite stays green.
- **F2 to F10 are met:** :115 and :122–124 (nine mutations; schema-pipeline :47 holds only :57, :68 and :82), :106, :32, :51 and :101, :154, :164 and :126, :19, :130, and :85. :85 was adapted because the logs were deleted, and review-1:13,16 and review-2:25–27 carry the log lines.

**New findings**
1. **BLOCKING. The rename mutation contradicts "exactly the finding it targets".**
   - :120's renamed case keeps the bound and becomes unlisted. :113 makes that a second finding, next to the zero-match entry. The cited precedent asserts exactly one finding (bounds.test.ts:132, :138).
   - Change :115 "with exactly the finding it targets" to "with exactly the findings it targets".
   - Change :120 to "rename a listed case's title (two findings: the entry matches zero tests, and the renamed case, which keeps the bound, is an unlisted case using it);".
2. **BLOCKING. :67 misstates ADR-197, and D5 :135 builds on that.**
   - ADR-197:11 reads "The load came from work outside the build", not the harness's own.
   - Its trigger at :41 is "a package suite's slowest case approaches 120 s". Tooling is not a workspace package (pnpm-workspace.yaml:4–6), and ADR-197:19 leaves tooling's 120 s config as its own. So the trigger has not literally fired.
   - Change :67 from "It rejected … while load was the harness's own. Its revisit trigger, … has now fired." to "It rejected "Raising individual heavy tests' bounds" as the general fix ("the next heavy case fails the next gate"), under the same outside load (ADR-197:11). Its revisit trigger names "a package suite's slowest case approaches 120 s" (:41); tooling's own suite is past 120 s."
   - Change :135 to "an answer to ADR-197's rejected alternative: the closed list, its rule and the guard keep the next heavy case from failing the next gate; and whether its revisit trigger, which names package suites, covers tooling's cases;".
3. **BLOCKING (wrong cite).** :76 "bounds.test.ts (runs/T34a.md:42)" should read ":48". runs/T34a.md:42 describes `bounds.ts`'s TEST_BOUNDS; :48 is "The guard (D4). `bounds.test.ts` reads every `.ts` file…".

**Advisories**
- A1. :14 "Every other case and hook keeps its own bound" conflicts with D1's schemas.test.ts change. Change it to "Every other tooling case and hook".
- A2. :110 "any other form" should read "any other vitest test or hook call (`it.skip`, `test`, `describe.each`…), or a bound outside :108's three forms". Without that, `expect`, `vi` and the local `suite` helper (adoption-graph.test.mjs:181) could be read as findings. Today tooling/test uses only `it`, `it.each`, `describe` and `beforeAll`, and helpers.mjs:8 adds `afterAll`.
- A3. :126 "may force" should read "forces": 2 × 30,000 equals the 60,000 cap (example-run.mjs:84). AC4's "the ADR's margin" should say "a margin the test states and the ADR records".
- A4. :85's `docs/planning/reviews/2026-11-17_insert-T60a/` does not exist at 7e2ee3d. File the reviews there before dispatch, as the 2026-11-16_insert-T56a precedent does.
- A5. The 350-line budget at :10 is tight for this guard. T34a's simpler guard is 143 lines (bounds.test.ts), and this ticket adds the list, an ADR and the AC4 test on top.