REVIEW REVISE

1. **BLOCKING. `kit.ts` also parses under the 1,000 ms default, and the contract misses it.**
   - `adopt()` (kit.ts:17) builds `createYamlParser(YAML_DEFAULTS)` and is run in S2's bare loop and S3's teardown (testkit src/kit.ts:184-189, 293-298). A missed deadline there is reported `adoption-threw`.
   - The three `cap()` tests (kit.ts:28) make 9 parses at 1,000 ms in S4 (src/kit.ts:256-257). A miss at or above the boundary is reported `limit-fires-early`.
   - krn-221 runs the same file under `pnpm test` (tooling/test/standalone.test.mjs:38-46).
   - `kit.config` and `construct` (kit.ts:52-54) never parse (src/kit.ts:162, 288), and S4 reads its key list from `kit.config` (:238). Leave both as they are.
   - Change D1 to: "Every parser built in `cases.ts` or `kit.ts` whose subject is not the deadline (the shared `parser`, the caps helper `at`, the `maxDepth: 2` checker, the kit's `adopt()` and its three `cap()` tests) uses one named test bound set with `deadlineMs` 30,000 (the knob's maximum is 60,000, `src/index.ts:34`). `kit.config` stays `YAML_DEFAULTS`: it builds no parser."
   - In AC1, change "in `cases.ts`" to "in `cases.ts` and `kit.ts`". In Load, change the `kit.ts` item to "`kit.ts`, all of it" and add "`packages/testkit/src/kit.ts:151-300` (S2–S4)".

2. **BLOCKING. D1 and D2 contradict each other; the unit should be a parser, not a case.**
   - `bounds-untrusted-work-in-a-terminable-worker` (cases.ts:55-76) holds the deadline parsers `quick` (1 ms), `short` (250 ms) and `ample` (30,000 ms) at :58-60.
   - The same case also holds non-deadline parsers: the shared `parser` (:69-73) and `{ ...YAML_DEFAULTS, maxDepth: 2 }` (:73).
   - D2 freezes "the short-deadline case", but D1 has to change that same case.
   - Change D2 to: "The four deadline construction sites keep their bounds, inputs and assertions: `quick`, `short` and `ample` in `bounds-untrusted-work-in-a-terminable-worker`, and the S4 `deadlineMs` case (`kit.ts:32-38`, values `[1, 30_000]`). Every other parser in that case moves to the test bounds."
   - Change AC2 to: "…those four sites are unchanged; record their diff."

3. **BLOCKING. The D4 guard, as worded, either misses spreads or flags S4.**
   - cases.ts:44 and :73 build `{ ...YAML_DEFAULTS, … }`, which is not "straight from `YAML_DEFAULTS`".
   - kit.ts:36 builds a parser at `value` 1, so a plain "deadline under the minimum" rule would flag the S4 knob-effect case.
   - Change D4 to: "A guard test, in its own `*.test.ts` outside the kit's import closure, reads `cases.ts`, `kit.ts` and any test helper with the TypeScript AST. It fails when a `createYamlParser` call's `deadlineMs` is not the test bound, except at the four named deadline sites, and when the test bound is outside 30,000–60,000. Reads of `YAML_DEFAULTS` that build no parser (`registers-its-knobs`, `REGISTERED`, `kit.config`) pass. Mutation-check it both ways: the shared parser back to `YAML_DEFAULTS`, and `at` back to `{ ...YAML_DEFAULTS, ...over }`."
   - A shared helper must stay under `test/` and use public imports only (CI-11a S1, tooling/kits/standalone.mjs:88).

4. **ADVISORY. The diagnosis is right but incomplete.**
   - Thread creation (bounded.ts:30) happens before the deadline starts. The timer starts on the main thread at `online` (:47).
   - So the deadline covers the worker's own load: BOOT's dynamic import of `work.js` (:14-15), then the `contracts` barrel with `typebox`, and `yaml` (work.ts:8-9, parse.ts:15). T34 added 33 lines of exports to that barrel (a1d67ee).
   - Main-thread stalls count too. After a stall, Node runs the due timer before it reads the worker's message, so `work_deadline_exceeded` wins over a result already posted (:47-48).
   - So every parse under the default is exposed, serial or not. The `Promise.all` fan-out only makes a miss more likely.
   - T33's run ledger never recorded which case failed (runs/T33.md:68, 117).
   - Replace the Goal's third cause bullet with: "Each parse runs in a fresh worker (`src/bounded.ts`). Its deadline runs on the main thread from the worker's `online`, so it covers the worker's import of `work.js`, `contracts`, `typebox` and `yaml`, and any main-thread stall. Under load that can pass 1,000 ms for any parse; the case's 14-way `Promise.all` makes it likelier but is not needed."
   - Add: "At T33, which case failed was not recorded."

5. **BLOCKING. The hand-off to REC.2 has no row behind it.**
   - No `DEFERRALS.md` row covers the deadline, and the OPEN FINDINGS entry clears when T34a lands, so the production question would vanish.
   - ADR-125:49 claims a parse costs "tens of milliseconds"; ADR-125:62 makes worker start-up cost a revisit trigger.
   - A fix inside `test/` covers the package suite and krn-221, but not `examples/documents/frontmatter.ts:15`. That example makes two parses at the default and is run by R9 and arch-901 under `pnpm test` (tooling/test/examples.test.mjs:35-47; standalone.test.mjs:99-104).
   - The example cannot change: the README embeds it byte for byte (docs.test.ts:25).
   - Add D5: "Open a `DEFERRALS.md` row, owner REC.2: the 1,000 ms `deadlineMs` default counts worker module load and main-thread stalls (`bounded.ts:47`), so a production or example parse can be refused `work_deadline_exceeded` under host load (ADR-125's start-up revisit trigger; `examples/documents/frontmatter.ts`). Compensating control: T34a's guard, tests only."
   - Add to Out of scope: "`examples/documents/frontmatter.ts`, which is embedded in the README; the D5 row cites it."

6. **ADVISORY. No landed rule conflicts with the fix.**
   - Neither ADR-125 (:21-27, 39, 46) nor T19 (020_T19:36, 38) forbids a test from setting knob values, and cases.ts:44, 58-60 and kit.ts:28, 36 already do.
   - T20 has no flake rule. Change the Load citation to: "T19 (quarantine only by a dated record, and a `simulated` scenario never: `testkit/src/kit.ts:35`) and T17's evidence model (no acceptance by rerun)".
   - Drop ADR-126: it covers the `toPlan` credential refusal and is unrelated.

7. **ADVISORY. Pin the case ids.** D-T27-3 names three of them (DEFERRALS.md:134), and kit.test.ts:20 asserts them in S3. Add: "Case ids, check names and the fixture file are unchanged."

8. **ADVISORY (format).**
   - The Phase should be "1a · run". Rows 34 and 35 in the manifest are "run" (00_MANIFEST.md:101-102); "foundation" was copied from T10a.
   - Add to Load, as T10a does: "Earlier record: `docs/build/runs/T33.md:68,117`, `T34.md:78`".
   - The template asks each Out-of-scope item to name its owner (ticket.md:30). Change the second bullet to: "Other packages' load-dependent tests: no ticket owns them; T33 fixed contracts' two (runs/T33.md:68)."

9. **ADVISORY. 30,000 ms is right.**
   - It is within the knob's range of 1 to 60,000 (index.ts:33-34, validated at :57).
   - kit.test.ts's 60 s and 120 s timeouts (:13, :23) are set per test in the test file, not in the vitest config, so the contract's ban on raising the config timeout doesn't touch them.
   - Add to AC3: "The `pnpm test` runs include the tooling suite, which runs the kit via krn-221 and the example via R9; record both."