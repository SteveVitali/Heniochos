REVIEW REVISE

I checked the revised contract (SHA256 39453e8c…f296) against HEAD 165a0e9. All nine earlier findings are applied correctly, and the corrected diagnosis holds: the `contracts` barrel imports `validator.js`, which imports `typebox`. One new blocking problem remains, plus two small advisories.

1. **BLOCKING. The D4 guard would fail on the fixed tree.** Two `createYamlParser` calls are neither in D1's list nor among the four deadline sites, and neither one ever parses:
   - `cases.ts:51`, `createYamlParser({ ...YAML_DEFAULTS, maxDepth: 0 })`, the refusal-at-construction check. Its `deadlineMs` is 1,000.
   - `kit.ts:54`, `construct: (config) => createYamlParser(config)`. It has to take the runner's config: S2's plain-library check and S3's refusal cases use `kit.config` and its one-key omissions (testkit `src/kit.ts:162, 168, 288`). So it can never use the test bound.

   Fixes:
   - In D1, change the `cases.ts` bullet to: "in `cases.ts`: the shared `parser`, the caps helper `at`, the `maxDepth: 2` checker, and the construction-refusal call (`maxDepth: 0`, still refused, since the knob's minimum is 1);"
   - In D4, change the first failure bullet to: "a `createYamlParser` call's `deadlineMs` is not the test bound, except at the four named deadline sites and at the kit's `construct`, which builds from the runner's configuration and never parses;"

2. **ADVISORY. Pin the other three bounds.** The guard checks only `deadlineMs`. If the test set's size, depth or node bounds drifted, the cap and refusal cases would test something else. Change D1's first bullet to: "These parsers all use one named test bound set, `{ ...YAML_DEFAULTS, deadlineMs: 30_000 }`; the other three bounds stay the declared defaults (the knob's maximum is 60,000):"

3. **ADVISORY. "That case" in D2 is ambiguous**, because the bullet just before it is the `kit.ts` S4 case. Change it to: "Every other parser in `bounds-untrusted-work-in-a-terminable-worker` (the shared `parser` and the `maxDepth: 2` checker) moves to the test bound set."

The rest is consistent:
- The phase, the Load citations, the case-id pin, D5, AC5 and the Out-of-scope owners all match.
- The AST guard has a working precedent: `typescript` resolves from the repo root, and `packages/contracts/test/*.test.ts` already import it.
- The guard's own file sits outside the kit's import closure, so CI-11a's S1 and S2 checks are unaffected.