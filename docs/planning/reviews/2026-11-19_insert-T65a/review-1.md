REVIEW REVISE. I found 6 blocking and 9 advisory findings. Everything was read at 3e51dbe; the four insert files match their SHA256s, and the anchors at `boundary.sh:50–51` and `land.sh:13` exist.

1. **BLOCKING. Deliverable 6 misses tests that the reformat breaks, so commit 3 would be red (BM-TEST-01).**
   - `tooling/test/whole-tree.test.mjs:132–138, 164–181` is T60a's guard, which AC6 requires. Each of its mutation anchors must occur exactly once. Prettier keeps the `}, X);` test-call layout only when X is a numeric literal. So these anchors would change: `}, WHOLE_TREE_TIMEOUT_MS);` (`api-report.test.mjs:97`), `it("passes over the real tree, whose baseline` (`census.test.mjs:64–68`), `}, HEAVY);` before "fails an example" (`examples.test.mjs:113–114`), and the one-line `afterAll` in `helpers.mjs:8`.
   - `authority/test/mediator.test.ts:121` matches `/^import .* from "…";$/m`, but `mediator.ts:23–24` are 154 and 260 characters long.
   - `egress/test/sidecar.test.ts:79` matches a one-line `fork(… { env: {}, execArgv: []`, but `client.ts:294` is 180 characters.
   - `contracts/test/accounting-placement.test.ts:63` collects `refusal\("code"`. 7 of its 15 codes appear only in calls wider than 100 (for example `arithmetic.ts:62`, 122 characters).
   - `sandbox/test/macos/static.test.ts:59` against `spawn.ts:182` is marginal.
   - Change: add all of these to deliverable 6, plus: "Before commit 2, run `pnpm format` and `pnpm lint:fix` uncommitted, run `pnpm test`, record every failure, then `git checkout -- .`. Every failing test is converted in commit 2. A failure found later returns `CHECKPOINT-READY T65a layout` and takes no late conversion commit."
2. **BLOCKING. Two of the pins are line budgets of spec rows, not layout reads.**
   - `testkit/test/loop.test.ts:33–39` (listed as robust) holds `src/loop.ts`'s implementation span to 110 lines or fewer (REQ-POS-1305, REQ-KRN-221). loop.ts has 37 lines over 100 characters, 5,985 characters in all.
   - `budget/test/guard.test.ts:119–123` holds `hand-loop.ts` to 110 lines or fewer (REQ-KRN-124). It has 69 lines now, 12 of them over 100, and 7 braceless bodies.
   - Both will likely pass 110 once formatted. No AST conversion keeps them at the same strength.
   - Change: remove loop.test.ts from the robust list, and add: "The two 100-line loops follow the operator's ruling in START. Without one, both are in `.prettierignore` and get an ESLint override with `curly` off, each with a reason naming its requirement, and both are listed in the ADR." (Operator point O1.)
3. **BLOCKING. The licence approval is a blanket rule over items not yet resolved.**
   - `ledger-lines.md` § 8.2 approves "their transitive closure as pnpm resolves it … at T65a's install", and reviews by licence family, as kind `decision`.
   - BM-GATE-09 (`layout.md:450–453`) requires exact item ids, and "a new item … needs a new answer". T45's build-only row (`LEDGER.md:82`) named its exact artifacts.
   - The drift is real. `@eslint/config-array` 0.23.6 was published 2026-11-13T20:14:49Z with `minimatch ^11.0.5`, so it passes the floor at 2026-11-20T20:14Z.
   - The research never lists the licences that prettier's LICENSE appends, so a family the approval misses could still block mid-run.
   - Change (O2), one of:
     - (a) The checkpoint-L return lists every new `name@version` with its licence, and the `arch-1110.licence-admission` held list. The coordinator asks with those exact ids.
     - (b) Before START, ask with research § 4.2's 93 ids (cited by SHA256) as kind `pre-authorization`, with `expires: T65a's close`, and "any id not listed returns to the operator".
4. **BLOCKING. D-T65a-1 is badly formed.**
   - It has two triggers. The second, the REQ-ARCH-1210 release gate, comes after round 1's live exit, so the row cannot close in round 1.
   - `00_MANIFEST.md:244` says a gate does not pass while an OPEN row is scoped to its phase. The row was opened in 1a, so it stalls GATE-LIVE-0.
   - Change: D-T65a-1 covers `packages/*/src`, "trigger: before T100's START". A new D-T65a-3 covers tests and tooling, "trigger: REC.1". Each has its own done-when.
5. **BLOCKING. The size, and no split.**
   - My count: config about 200, guard with its mutations about 200, manifests and turbo about 50, dotfiles 45, nine conversions about 90, and up to 120 for correctness sites. That is about 650 of code plus 310–390 of docs and the ADR: about 950–1,150 against 900.
   - The only split is in `drafter-report.md:24`.
   - Change: add to Notes: "Fallback split (plan check over 900 or correctness class over 60). T65a keeps deliverables 1–6, 8 without the baseline checks, 10 and 11, and only the format step of boundary.sh. T65b (row 66b) takes deliverable 7, the lint and baseline steps and the worker-prompt line, the rest of 9 and 12, and D-T65a-1. Both land before T66, whose note names both."
6. **BLOCKING. A later ticket can still get around the gate.**
   - boundary.sh checks only the suppressed total. Nothing stops a weakened `eslint.config.mjs`, `.prettierignore` or `.prettierrc.json`, and the guard pins only six rules and five paths.
   - The total-only check lets counts move between (file, rule) keys.
   - Disable and `prettier-ignore` comments are uncounted.
   - `egress/child/broker-child.mjs` is linted but is not a turbo `lint` input, so a cached result gets replayed.
   - Change in § 3: "STOP if `git diff --quiet $PREV HEAD -- eslint.config.mjs .prettierrc.json .prettierignore .editorconfig` fails, unless the contract names the change. STOP on any (file, rule) count above PREV's, or a new key that is not a `git diff -M` rename. Print the change in disable-comment counts."
   - Deliverable 3: lint inputs are `$TURBO_DEFAULT$` plus the root config.
   - Deliverable 8: the guard fails on any tracked code file that is in no lint and no format target.
7. **ADVISORY. Checkpoint L reuses `TICKET-BLOCKED`, which the precondition (contract:45) uses for a real block.** Use `CHECKPOINT-READY T65a lock-times`, and state that `lock-times.json` goes in commit 1. Give the over-60 stop the same form: commits 1–4 kept, tree clean, per-rule counts returned, resumed on the coordinator's ruling.
8. **ADVISORY. contract:197 lets a floating `expect(…).rejects` in a test be voided or disabled.** That keeps a test that checks nothing. Change: "In tests, await it; a test that then fails is a finding. A behaviour-changing site left disabled gets a DEFERRALS row (rule 3)."
9. **ADVISORY. "Reproducible from its parent" is not checkable as written.** A scratch checkout has no store (`storeDir` is relative to the checkout) and no builds.
   - Format commit: `git archive <parent>` into scratch, run the worktree's Prettier with the commit's config, and diff against `git archive <commit>`.
   - Autofix commit: in the worktree, `git checkout --detach <parent>`, run `pnpm lint:fix && pnpm format`, check `git diff --quiet <commit>`, then return to the branch.
   - `lint:fix` and `lint:prune` should pass `--force`, because the task declares no outputs.
10. **ADVISORY. Lint time has no fallback.** `lint` depends on `^build`, so any change to contracts re-keys every package's lint. That contradicts `coordinator-changes.md:77`. Add: "If a forced lint takes over 10 minutes at a load below 15, the coordinator rules before T66."
11. **ADVISORY. contract:127's examples miss two autofixes that change public declarations.** Add `@typescript-eslint/no-unnecessary-type-arguments` and `prefer-function-type`.
12. **ADVISORY. `CONTRIBUTING.md` is scanned as published text** (`project-licence.mjs:20–35`, `governance.test.mjs:93`). A bare `` `@heniochos` `` or `@ts-expect-error`, or the words "inspired by", fail that scan. State this in deliverable 9.
13. **ADVISORY. T66's note (`ledger-lines.md:53`) cites a gitignored "§ 7" without its SHA256.** Record the size ruling verbatim in the Plan extensions line and cite that line's stamp.
14. **ADVISORY. T65a's commits 1–4 cannot pass lint.** Add to `coordinator-changes.md` § 2: "For T65a the style gate binds only the final tip." Make § 7 mandatory, not optional.
15. **ADVISORY. Two smaller points.**
    - `licence.test.mjs:48–60` (every installed licence text must match its manifest) will read the 93 new packages. Route a mismatch the same way as a held artifact.
    - In `research.md:132`, the MCP SDK HEAD is `46d9c9921b`, not `46d9c99215`.

**Only the operator can decide:**
- **O1.** The two 100-line loops (finding 2): exempt them from formatting (my default), re-measure "about 100 lines" in formatted code with a new bound, or rewrite them in a later ticket.
- **O2.** The licence flow (finding 3): exact ids at checkpoint L, which I recommend, or the research's ids up front.
- **O3.** D-T65a-1's owner and schedule. Burn-down inserts before T100 mean refactoring every part ahead of GATE-LIVE-0.
- **O4.** Width 100 or 80. At 80, `frontmatter.ts:15` (about 93 characters) wraps, and `documents-example.test.mjs:55` silently stops matching, so it would join deliverable 6.
- **O5.** The 1.75× size factor from T66 on.
- **O6.** The policy when the correctness class exceeds 60.

**Checked and clean:**
- The chain row, the PHASE LOG line (1,325 B), the CURRENT STATE change, and T45's 7-column row form apart from finding 3.
- `install-policy.test.mjs:128`, the phase-gate AC (identical to T64a's), and the quote with its record SHA.
- The template and the AC tags and layers.
- Exemplar spot-checks match the research:
  - Temporal: 120, single quotes, `es5`.
  - Restate: `recommendedTypeChecked`, `projectService` and `no-console`.
  - MCP SDK: 140, single quotes, no trailing commas, tab width 4.
  - Google ADK: `reportUnusedDisableDirectives`.
  - pi: Biome at 120, tabs, width 3.
- Package spot-checks match the research:
  - eslint 10.14.0: MIT, published 2026-10-30T14:12:27Z.
  - typescript-eslint 8.72.2: MIT, published 2026-11-09T17:08:00Z, peer typescript `<6.1.0`.
  - prettier 3.9.10: MIT, 0 dependencies, 9,959,033 B, published 2026-10-10T08:35:28Z.
  - minimatch 10.2.6: BlueOak-1.0.0.