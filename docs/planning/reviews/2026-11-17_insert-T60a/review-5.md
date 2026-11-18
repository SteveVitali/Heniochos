REVIEW REVISE

**All eight round-4 items are applied. Cites checked at 7e2ee3d** (`:N` means a contract line).
- **F1:** met. :115 now says "exactly the findings", and :120 names both rename findings. Precedents: bounds.test.ts:132–133 and :138 assert exact findings, and :137–142 mutates in memory.
- **F2:** met. :67's quotes match ADR-197 word for word:
  - :20, "A test that sets its own bound keeps it…";
  - :37, the rejected alternative and "the next heavy case fails the next gate";
  - :11, "The load came from work outside the build";
  - :41, the revisit trigger.
  - pnpm-workspace.yaml:4–6 lists only `packages/*` and `tooling/package-template`, so tooling is not a workspace package. :135 is updated to match.
- **F3:** met. :76 cites runs/T34a.md:48, which reads "The guard (D4). `bounds.test.ts` reads every `.ts` file…".
- **A1 to A5:** met.
  - A1: :14 now says "Every other tooling case and hook".
  - A2: :110 is updated. adoption-graph.test.mjs:181 reads `const suite = (part) => base(…)`, a local helper.
  - A3: :126 says "forces" and AC4 :164 has the stated margin. example-run.mjs:84 reads `timeout: 60_000`.
  - A4: :85 names the filing folder, and review-1.md and review-2.md exist in `reviews/`.
  - A5: :10 now says 400.
  - The large `_000` literals in admission, supply and toolchain tests are data, not bounds, so :14's "at or below 120 s" holds.

**Findings**
1. **BLOCKING. The A2 edit contradicts :109.** :109 reads `describe`'s `.each(table)(…)` form, but :110 now lists `describe.each` as a finding. No tooling test uses `describe.each` today, but a worker cannot satisfy both lines. Also, vitest 5.1.0 itself exports `suite` (node_modules/vitest/dist/index.d.ts:1074), so the guard must match calls by their `vitest` import, not by name.
   - Change :110's text to: "any other call bound to an import from `vitest` (`it.skip`, `test`, `suite`, `describe.skip` and the like)".
   - Change its tail to: "…or a local helper (`suite`, adoption-graph.test.mjs:181, which shadows no vitest import), are not findings."
2. **Advisory. AC1 :161 lags :115.** Change "with the finding they target" to "with exactly the findings they target".
3. **Advisory. :67 "its own suite is past 120 s".** ADR-197:41's trigger is about a suite's slowest case, and a whole suite's run time always exceeds 120 s. Change it to "and its own slowest cases already run past 120 s".
4. **Advisory. :135 overstates the guard.** It checks bounds only and cannot see durations, so the :101 rule is what lets the next heavy case in. Change it to: "the closed list and its measured-over-30 s rule admit the next heavy case, and the guard holds every bound to the list;".

Nothing else in the edits contradicts the rest of the contract.