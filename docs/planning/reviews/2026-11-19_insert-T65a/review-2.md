REVIEW REVISE. I found 6 blocking and 10 advisory findings. Everything was read at 4352c97 or in the drafts, and every SHA256 I was given matches.

1. **BLOCKING. The loop bound is still 160, but the operator's answer 6 is "Raise the bound to 200".** It appears at 066a:46, :176, :206, :304, :360 and :430, 066b:58 and :87, 066c:58 and :87, and ledger-lines:32, :40, :121 and :146. Change: replace each `160` with `200`, citing "ruling 1, rule 1, as amended by the operator's 'Raise the bound to 200' (GATE DECISIONS <loop-200 stamp>)". At 066a:430, write "about 190, ±30, against the 200 bound, so a breach is still possible". 066a:412 and review-1-dispositions:3 cite the decisions file as `8bb938a7…`; it is now `a9f3aeeb…b4281`.
2. **BLOCKING. Operator answers 5 and 6 have no GATE DECISIONS row, and the precondition at 066a:42–47 cites neither.** 066a:130 relies on research.md:461 ("The decision is the drafter's"). Change:
   - Add § 8.5a: `| <loop-200 stamp> | T65a | the reference-loop bound, after the loop.ts estimate | items: as § 8.5 | "Raise the bound to 200" — question: "<verbatim from the addendum>" — option text: "Accept about 190 formatted lines, recording 200 as the bound for all three spec rows." (Claude Code AskUserQuestion, 2026-11-19) | recorder's reading: 200 or fewer formatted lines for both loops, replacing § 8.5's 160; the tests' 110 becomes 200 | decision |`.
   - Add § 8.7 for "Style guide only". Items: `complexity`, `max-lines-per-function`, `max-lines`, `max-params`. Reading: none of the four is in `eslint.config.mjs`, their targets go in style.md, and no existing function is refactored.
   - Cite both rows in 066a's precondition and in the Plan extensions line. At 066a:130, write "stay out, by the operator's 'Style guide only' (<size-rules stamp>)".
3. **BLOCKING. The correctness class can still be switched off, and inline rule config is not counted.**
   - The guard (066a:242) checks only for a reason and a whole-file disable. So `// eslint-disable-next-line @typescript-eslint/no-floating-promises -- x` passes, against ruling 1, rule 4.
   - So does `/* eslint @typescript-eslint/no-floating-promises: "off" */`. `reportUnusedInlineConfigs` does not report it, and the `eslint-disable` pattern (coordinator-changes:164) does not count it.
   - Block disable/enable pairs and `-line` comments also pass, although the guide allows next-line only (066a:264).
   - Change 066a:242 to: "Directive comments. In a linted file, any ESLint directive other than `eslint-disable-next-line <rule>[, <rule>] -- <reason>`, or any disable that names a deliverable-11 correctness rule."
   - Add two mutations: that `no-floating-promises` disable, and `/* eslint curly: "off" */`.
   - 066a:233–234: pin the whole correctness class at `error` in src and in tests.
4. **BLOCKING. The resize and a T65d have no defined step or record, and the triggers disagree.**
   - 066b:116 adds a T65d at "about 2,800". 066c:115 adds one when the remainder passes "about 1,400". The two budgets sum to 2,700.
   - Moving a member breaks 066b:14 and :59 and 066c:15.
   - A T65d breaks 066c's deliverables 3–4 and AC1/AC4, T66's note ("the last", ledger-lines:59) and the Plan extensions line. It also breaks boundary's `*)` case (coordinator-changes:97), which would lint the whole tree at T65c.
   - START cannot override a contract.
   - Change: add coordinator-changes § 2.3. A move or a budget change becomes a dated `> Amended <date -u>:` note appended to each affected contract, naming its members, `--filter` list and budget, plus a PHASE LOG line. A T65d is its own scoped mode=extend with its own review, carries the gate switch-on, and gets amendment notes on T65c and T66.
   - In § 3, replace the `T65b)` default with: `elif [ -n "${LINT_SCOPE:-}" ]` (scoped, any ID) `else` (whole tree). land.sh sets LINT_SCOPE from the amended contract.
5. **BLOCKING. T65b and T65c may not fit one fresh-context run, and a CONTEXT-LOW stop has no clean point.**
   - Their budgets of 1,300 and 1,400 exceed every budget in the chain (the largest is 1,290, `058_T57`). They cover about 352 and about 292 sites, in one change commit each (066b:117, 066c:116).
   - The weight of 6 lines per nested ternary (coordinator-changes:66) is low. With `curly` and `no-else-return`, a rewrite is about 9 changed lines, so the 273 ternaries alone come to about 2,400 and a T65d is likely.
   - Change: "Commits: one commit per member (and one each for `tooling/` and `examples/`), each after that member's forced scoped lint exits 0, then the close; START names the exception; CONTEXT-LOW stops after a member commit." Use a weight of 9 per ternary, and cap each ticket at about 1,200 lines or about 250 findings.
6. **BLOCKING. T65c cannot fix findings in files T65a writes.** `lint:tooling` lints the root config and `tooling/` (066a:145), but 066c:65 freezes `eslint.config.mjs`. Change deliverable 12 to add: "`pnpm exec eslint --max-warnings=0 eslint.config.mjs tooling/test/style-gate.test.mjs` exits 0 at the final tip."
7. **ADVISORY. 066a:223's `pnpm lint:fix && pnpm format` never formats.** ESLint exits 1 while unfixable findings remain. Use `pnpm lint:fix; pnpm format`, and record the expected non-zero exit (also at :170 and :220).
8. **ADVISORY. The guard is unprotected, and the comment count compares totals only.**
   - Add `tooling/test/style-gate.test.mjs` to CFG (coordinator-changes:101), 066a:133, prompt line 28, 066b:65 and 066c:65.
   - The total comparison at :111 lets one comment be removed and another added without listing either, and `@ts-expect-error` is not counted.
   - Change: count added lines: `git diff -U0 "$PREV" HEAD -- <CODE> <OUTSIDE> | grep -v '^+++' | grep '^+' | grep -cE 'eslint-(disable|enable)|/\* *eslint[ :]|prettier-ignore|@ts-expect-error'`. STOP if this is above 0 and the PR body has no exceptions section.
9. **ADVISORY. Per-file tuning could hide a baseline (066a:133).** Add: "No override is scoped narrower than a deliverable-2 scope; no `files` entry names one file or a list of files."
10. **ADVISORY. The correctness lists at 066a:255 and 066b:54 miss some async and error-handling rules.** Add `no-async-promise-executor`, `no-unsafe-finally`, `no-ex-assign`, and `preserve-caught-error` if ESLint 10's recommended set has it. Consider `@typescript-eslint/return-await` (`error-handling-correctness-only`) and `consistent-type-exports`; the worker confirms both from the installed configs, as it does at :64.
11. **ADVISORY. 066a:378 "No assertion is relaxed" contradicts commit 3.** Add: "except the two loop bounds of commit 3, under the recorded ruling."
12. **ADVISORY. The citation list at 066a:292 is incomplete.** It misses `packages/kernel/src/wiring.ts:92` ("admit.ts:180's code") and `examples/ledger/registry.ts:29`, whose `sources` cites its own line 10, which shifts when line 7 wraps. Make it a rule: every in-tree `<file>.(ts|mts|mjs|js):<n>` cite, leaving out cites into `spikes/` and `dist/`.
13. **ADVISORY. In the dry run (066a:177), a README pin is fixed by commit 4, not "converted".** Also, a negative or set-collecting source read can pass vacuously, for example `accounting-placement.test.ts:63`'s Set. Add: "convert such reads even when they pass, unless the run ledger says why the reformat cannot change their matches."
14. **ADVISORY. § 8.1 pre-authorizes "the transitive closure … by family", but BM-GATE-09 (layout.md:450) requires exact ids.** Change its items to "the five direct ids; the closure is installed but approved only by id in § 8.2".
15. **ADVISORY. The census (066a:253) should also record the remaining findings and formatted spans of `loop.ts` and `hand-loop.ts`.** That shows the headroom under 200 before T65b and T65c start.
16. **ADVISORY. Smaller points.**
   - At 066a:121, "`_` only on unused" needs `no-unused-vars` with `reportUsedIgnorePattern: true`.
   - At :284, "Tests: the same rules, except size" conflicts with tests allowing `!` (:131).
   - 066c:38 says T65c's landing changes boundary.sh, but nothing changes there; drop it.
   - research § 3's reason 3 still cites bulk suppressions; the ADR must not reuse it.

**Only the operator can decide:**
- **O1.** `no-nested-ternary` accounts for about 273 of about 646 hand fixes. Its only evidence is that count (research.md:344). Keep the ban, or allow one level that Prettier formats.
- **O2.** Whether a later change to the style config needs the operator's own answer, or only a contract that names it (`STYLE_CONFIG_CHANGE`).

**Checked and clean.**
- The rows, the PHASE LOG line (1,325 B), CURRENT STATE, and T66's note (apart from finding 4) are sound.
- The universal AC is byte-identical to T64a's.
- D-T65a-1 and D-T65a-2 follow D-T34a-1's form.
- These anchors exist: boundary.sh:50–51, land.sh:13 and the worker-prompt anchors in both prompts. The PR body is `push-ticket.mjs:55`.
- Spot-checks hold: pins, line lengths (151/257/180/122/182), guard anchors, tsconfigs (`src` and `test`), API reports with no `any`, and the T45 record form.