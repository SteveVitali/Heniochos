REVIEW REVISE

**Rounds 1 and 2 against the contract (`:N` is a contract line; repository cites are at 7e2ee3d)**
- **R1:** all met.
  - R1-1: D4 :122–126, AC4 :158, runners :54–58. R1-2: :53, :42, :44, :100. R1-3: :92–96, :106, :118. R1-4: :131, :133–141. R1-5: :82, :132.
  - R1-6: :91, :157 (schemas.test.ts:24 and :31 confirmed). R1-7: :59–65, every cite matches. R1-8: :75, :103–121. R1-9: :19, :24–32, :41, :46, :84. R1-10: :148, :10.
- **R2-1:** met (:104–109, :121). Checked against vitest 5.1.0 `run.CjdgFZiW.js`:
  - `beforeAll(fn, timeout = getDefaultHookTimeout())` at :1939; afterAll and afterEach use `timeout ?? getDefaultHookTimeout()` (:1969, :2021).
  - A test merges `currentSuite.options` (:2643–2647); an object in the third argument throws (:2607); `.each` passes `options.timeout` (:2880–2886).
  - tooling/test uses only `it`, `describe`, `it.each` and `beforeAll`, all with string-literal titles, so "any other form" trips nothing today.
- **R2-2:** met (:133–137, :141, :150, :160). Gates record each command's start and end 1-minute loads (runs/T60.md:92–100 "6.88 → 17.10"; T59.md:65–66). They name only failing or watched cases and no hook time, so the :141 chain-note line carries the clause.
- **R2-3 to R2-7:** met (:47–50; :14; :21, :32–38, :41, :46, :53, :55; :114 and :10; :125 and :91).

**New findings**
1. **BLOCKING. D4 breaks documents-yaml's suite, and the fix is outside the scope edges.**
   - `packages/documents-yaml/test/docs.test.ts:25` requires README.md's first ```ts block (:80–103) to equal `frontmatter.ts` byte for byte. T34a kept the example out of scope for this reason (035a_T34a…:67).
   - Editing frontmatter.ts:15 fails AC6's matrix unless the README changes too. Load (:78) omits the README, and :151 ("Other tickets' files") bars it.
   - Add to D4: "`packages/documents-yaml/README.md`'s embedded copy (:81–102) changes in step, byte for byte (`test/docs.test.ts:25`); no other README text changes."
   - Add both files to Load. AC4 tail: "R9's index case, standalone.test.mjs:98 and documents-yaml's docs.test.ts pass."
2. **ADVISORY. Mutation 7 can pass for the wrong reason.**
   - schema-naming's :252 describe holds unlisted :265, and its :294 describe holds unlisted :300 and :315. There the guard fails on "an unlisted case uses the bound" even if hooks wrongly inherited.
   - The precedent asserts the exact finding (bounds.test.ts:132–133, :138). No mutation covers "more than one" or "any other form".
   - :114 → "Run these nine; each must fail the guard with exactly the finding it targets". :121 append ", in a describe whose cases are all listed (schema-pipeline.test.mjs:47)".
   - Add: "duplicate a listed case's title; give an unlisted case an unresolvable bound (`2 * HEAVY`)".
3. **ADVISORY. :105 misses inheritance:** a describe merges its parents' options (run.CjdgFZiW.js:2815–2817). → "the option of the nearest enclosing describe that sets one; a describe inherits its parents' options".
4. **ADVISORY. "AC1(b)" titles two cases, :300 and :305.**
   - The records give only the prefix (runs/T56a.md:68, :78; T57.md:100). Both cases work in memory on the derivation, the ground :91 uses to exclude the contracts case.
   - :32 → "AC1(b) (:300 or :305; the worker settles which from the logs; reason: scans the real tree's derivation)".
5. **ADVISORY. One unseeded case, and no measure for hooks.**
   - The real-tree standalone-set run (standalone.test.mjs:98) took 41,948 ms at T57 (runs/T57.md:101). Add it to :47–50.
   - Vitest prints no hook time. :100 append: "A hook's measure is its file's duration over its cases' sum."
6. **ADVISORY. The :148 residual misses a cap.** contracts S0's probe has its own 30 s child cap (kits/contracts-s0.mjs:178). It sits on krn-221's path (kits/standalone.mjs:31) and the adoption-graph tree path (graph/gate.mjs:196); a kill reads `probe-error`. → add "and contracts S0's 30 s probe (kits/contracts-s0.mjs:178)".
7. **ADVISORY. AC4's test has no home, and D4's margin is unchecked.**
   - AC5 (:159) bars a new case in a listed file such as examples.test.mjs.
   - 2 × 30,000 equals the 60,000 cap (example-run.mjs:84), so a margin forces a deadline below T34a's 30,000 floor (bounds.test.ts:17).
   - AC4 → "A new tooling test, not in a listed file, … fails if deadlineMs is dropped, equals YAML_DEFAULTS.deadlineMs, or two parses leave less than the ADR's margin under example-run.mjs:84's cap".
   - :123 add "below T34a's 30,000 ms test floor, and the ADR says why".
8. **ADVISORY. :19's "8–40 s at a load below 15" omits T60's final gate.** The regeneration case took 95,841 ms there, at load 6.88 → 17.10 (runs/T60.md:98). Append "; 95,841 ms at T60's final gate (6.88 → 17.10)" so the 120 s tripwire at :134 is set knowing it.
9. **ADVISORY. D-T34a-1 goes stale.** DEFERRALS.md:170 names the example as parsing at the default. :126 → "D-T34a-1 stays OPEN; the run ledger drafts a dated note for the coordinator that the example now declares its deadline".
10. **ADVISORY. :84 makes T60's logs optional.** The seeded :311, :356 and :361 and the candidates at :48–50 rest on those logs alone. :84 → "T60's gate logs, which the coordinator passes at START".

**Template:** the header fields, sections and universal AC match `ticket.md` and T37a; Tag is optional. No other mismatch.