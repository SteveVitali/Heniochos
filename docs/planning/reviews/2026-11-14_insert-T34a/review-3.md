REVIEW CLEAN

I checked the revised contract (SHA256 f5815d11…8807) against HEAD 165a0e9, and all three round-2 fixes are in place.

- **Every parser construction is accounted for.** The two test files build a parser at 11 places, and each one is either listed or exempt:
  - D1 covers the shared `parser` (cases.ts:10), the `at` helper (:44), the `maxDepth: 0` refusal (:51) and the `maxDepth: 2` checker (:73), plus `adopt()` (kit.ts:17) and the three `cap()` tests (kit.ts:28).
  - D2 keeps the four deadline sites: `quick`, `ample` and `short` (cases.ts:58-60) and the S4 `deadlineMs` case (kit.ts:36).
  - D4 exempts the kit's `construct` (kit.ts:54).
- **The guard passes on the fixed tree and the mutations still trip it.** With the D1 sites moved, the D4 guard has no false positive. Reverting the shared parser or `at` to `YAML_DEFAULTS` still fails it.
- **The test bound set is safe.** `{ ...YAML_DEFAULTS, deadlineMs: 30_000 }` keeps the size, depth and node bounds at their defaults, so the cap and refusal cases still test the same limits. 30,000 is within the knob's range of 1 to 60,000 (index.ts:34).
- **Nothing new broke.** D2 now names its case and agrees with AC2. The pinned case ids and the D5 row are consistent with the rest of the contract, and no landed rule conflicts.