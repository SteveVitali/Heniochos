REVIEW REVISE

The premise holds. Low-load durations are steady: the regeneration case took 22.8–33.6 s at T56a–T59, and krn-221 19–23 s at T59 and in T60's logs (g2-matrix2.log), so the bound hides no regression. 600 s is 1.7× the 354,340 ms maximum (T56a.md:81). Nothing conflicts with live-first or the manifest's operating rules (00_MANIFEST.md:358-440). The form matches the template and T37a.

1. **BLOCKING: route the documents example by form (b), not (a).**
   - Form (a) has no channel. The runner calls `mod.adopt(f.seams)` (example-run.mjs:105) in a `node -e` child that gets no deadline (:84), and the example compiles without Node types (:24). `frontmatter.ts:14-15` builds its parser itself.
   - Two runners run the example. Besides R9 (examples.mjs:77-79), the standalone-set check does (standalone.mjs:260-261), and it failed `adopter-run-failed` at T57 (T57.md:101). LV-11's dx-150 and arch-901 run it too (T34a.md:123).
   - The example already sets `maxBytes`, so it never showed the production default.
   - Replace D4: "The example declares its deadline: `frontmatter.ts` builds its parser with an explicit `deadlineMs` inside the knob's range (documents-yaml src/index.ts:34), justified in the ADR. The runner and `adopt(seams)` stay unchanged. D-T34a-1 stays OPEN and unedited."
   - Replace AC4: "A tooling test reading `frontmatter.ts` fails if its `deadlineMs` is dropped or equals `YAML_DEFAULTS.deadlineMs`. R9's index case and standalone.test.mjs:98 pass."
2. **BLOCKING: the seed list is incomplete, and its candidates can be settled now.**
   - Missing: examples.test.mjs:124, "a landed example whose run fails…". It ran 64,404 ms against its 60 s bound (T59.md:60) and 28–46 s in T60's logs. At low load it will not pass the 30 s rule, so the worker cannot add it.
   - Confirmed: census.test.mjs:33 and :63 (T52.md:112 at 120,897 ms; T58.md:99; g2-matrix2.log:1133,1135 at 72,879 and 65,429 ms).
   - Not candidates: release-gates.test.mjs:51 (0.8–3.8 s, g2-matrix2.log:1173,2396) and versioning.test.mjs:70 (the whole file runs under 4 s, :1275).
   - Replace line 24 with: "release-gates.test.mjs:15, census.test.mjs:33 and :63."
   - Change the list rule to: "…measured over 30 s in this ticket's runs or in a recorded gate log; cite it." This lets schema-naming :311, :356 and :361 in (30–72 s, g2-matrix2.log:1143-1148).
3. **BLOCKING: hooks are not covered.**
   - Four `beforeAll` hooks do whole-tree work at 120_000: schema-pipeline.test.mjs:49-55 (the tsc build that :61 repeats), and schema-naming.test.mjs:252-263, :294-298 and :338-345. :294 runs `derive`; AC4 runs it three times and took 66–171 s in T60's logs.
   - A hook timeout fails its whole describe, and the guard reads only per-test bounds.
   - Add to D2 and D3: "An entry names a case or a hook by file, describe path and title or hook kind. The guard reads hook bounds too." Add a mutation: "give an unlisted hook the bound."
4. **BLOCKING: no tripwire is left once the watched finding closes.**
   - Closing it drops its "more than 60 s under the build's own load" trigger (LEDGER.md OPEN FINDINGS). AC6 records durations for this ticket's gate only.
   - With 600 s, a 10× slowdown at low load passes silently, and the tree keeps growing (krn-221 runs every part's kit).
   - Add to D5: "The ADR's reopen clause is numeric: a listed case over 120 s at a 1-minute load below 15, over 400 s at any load, or T106's hosted runner. The run ledger drafts a chain-note line for the coordinator: every final gate records each listed case's duration and the load."
   - The ADR must also answer ADR-197's rejected alternative, "Raising individual heavy tests' bounds", and cite its fired revisit trigger, "slowest case approaches 120 s".
5. **ADVISORY: T34a has no ADR.** It records "ADRs: none" (BUILD_INDEX.md:40; runs/T34a.md:91). Its rule is in the gitignored chain notes, "Load-independent tests (T34a)".
   - Load line 45: "T34a's test-bound rule (chain notes; T34a wrote no ADR)".
   - D5: "…amends ADR-197 and records how T34a's chain-note rule applies; any chain-note change is drafted for the coordinator."
6. **ADVISORY: keep contracts' case off the list.**
   - Under the contract's own rule it is not whole-tree work: schemas.test.ts:25-31 walks schema sources in memory. Its maximum is 43,703 ms (T56a.md:71).
   - ADR-183 shares vectors through testkit, and it rejects reading another package's files by path, so it is not this pattern.
   - D1 bullet 3 and AC3: "schemas.test.ts:31 moves 30_000 → 120_000 (precedent approval.test.ts:121), off the list."
7. **ADVISORY: the census of scattered bounds is incomplete.**
   - It misses standalone.test.mjs:25 (`HEAVY = 120_000`), schema-pipeline.test.mjs:55/66/80/87, and schema-naming :309–:363.
   - It also misses composition-census.test.mjs:26, `describe(…, { timeout: 60_000 })`, which the Load grep `"_000)"` cannot match.
   - third-party-notices:54 takes 1.4–2.5 s in T60's logs, so it is not a candidate.
8. **ADVISORY: name the guard's precedents and harden it.**
   - Instead of "existing census tests", name documents-yaml/test/bounds.test.ts (runs/T34a.md:42, D4) and the `ts.createSourceFile` call-site walks (tooling/kits/census.mjs:36,47; scan/imports.mjs:8).
   - The guard should resolve a numeric argument, a module const, the imported constant, `{ timeout }` in either argument position, and an inherited describe option. Anything else, or an entry matching zero or more than one test, is a finding.
   - Add two mutations: rename a listed title, and alias the constant on an unlisted case. Conditions 3 and 4 currently have none.
9. **ADVISORY: correct the record figures.**
   - Line 21 → 120–182 s across T52, T56a, T57 and T59 (T52.md:112; T59.md:61).
   - Line 22 → 128–235 s (T56a.md:79 at 232,551 ms; T52.md:112 at 234,322 ms).
   - Line 23 → 128–159 s.
   - Line 26 → 123–168 s, with T52, T56a and T59.
   - Line 20: add T57 (197,139 ms), T58 (332,758 ms, T58.md:103) and T59 (257,825 ms).
   - Line 19: T57 was never TICKET-BLOCKED (T57.md:97-118).
   - Load: add T52.md, T53.md and T58.md.
10. **ADVISORY: name the children's 60 s cap.** `runInChild`'s `timeout: 60_000` (example-run.mjs:84) caps every example and kit child on the listed paths. A kill reads as a failed run, not a timeout. Add it to Out of scope as an ADR residual.
    - Size: 300 lines fits only with form (b) and finding 6. T37a counted its ADR toward its budget (runs/T37a.md:145).