# T65a — Lint and format toolchain, reformat and style guide

- **Sequence:** 66a of 148 · **Phase:** 1a · platform · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T65
- **Run:** `implement-spec spec=docs/tickets/066a_T65a__lint-and-format-toolchain-and-reformat.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1200 changed lines excl. generated/fixtures. That counts authored lines only; the mechanical commits and the tool-written files are counted apart (deliverable 15).

## Goal

The workspace gets:
- a formatter (Prettier) and a type-aware linter (ESLint with typescript-eslint), each with one configuration at the root;
- one repo-local lint rule, which allows a single nested ternary;
- a guard that keeps them in place;
- a short written style guide.

The tree is formatted mechanically and given the linter's automatic fixes. Then `pnpm format:check` passes over the whole tree, and that is this ticket's gate.

- **No lint baseline.** Every lint finding left after the automatic fixes is fixed by hand in T65b and T65c, at chain rows 66b and 66c, under the operator's "Fix all in T65a" of 2026-11-19 (coordinator ruling 1).
- **The census.** This ticket counts those findings with ESLint itself, and the coordinator sizes T65b and T65c from that count. The lint gate covers the whole tree once T65c lands, before T66.
- **Unchanged:** behaviour (except a correctness-class fix recorded per site, deliverable 9), public APIs and package versions.

This ticket was inserted at run time after T65, at the operator's request of 2026-11-19 (§ Notes). Re-confirm each point below at build time. The drafting measurements were taken at 4352c97, T65's close; `research.md` § 6 (§ Notes) has the method.
- **No formatter or linter exists.**
  - There is no `.prettierrc*`, `eslint.config.*`, `biome.json*` or `.editorconfig`.
  - There is no `lint` or `format` script; the only lint is the glossary lint, which checks wording.
- **The lines are long.**
  - In `packages/*/src`, 23.2% of non-blank lines exceed 100 characters and 6.4% exceed 160.
  - Package tests run at 29.4% and 8.4%, and tooling at 22.2% and 4.9%.
  - The longest line is 904 characters (`packages/effects/src/replay.ts:42`).
- **The code is dense.**
  - In src, 2,929 of 3,260 `if` statements are braceless one-liners.
  - 278 ternaries are nested; 58 of them sit more than one level deep.
  - `tooling/admission/licence.mjs:40–48` puts four to six statements on a line.
- **The functions are long.** 44 src functions exceed 80 lines. The longest is `createKernel` (`packages/kernel/src/kernel.ts:276`), at 754 lines.
- **The names are short.** 3,023 of 14,213 src bindings have one or two characters.

## Precondition: the operator's decisions

START cites these LEDGER GATE DECISIONS rows (`ledger-lines.md` § 8 in the insert's work files):
- **§ 8.1, the licence pre-authorization.** The five direct ids of deliverable 1. The closure is installed, but it is approved only by id, in the confirmation row of § 8.2 at checkpoint L. Without the pre-authorization row, return `TICKET-BLOCKED T65a` before installing anything.
- **§ 8.3, the width:** 100.
- **§ 8.4, no lint baseline.**
- **§ 8.7, the size rules:** "Style guide only".
- **§ 8.5 and § 8.5a, the reference-loop bound.** Ruling 1, rule 1, as amended by the operator's "Raise the bound to 200": 200 lines on formatted code.
- **§ 8.8, nested ternaries:** "Allow one level".
- **§ 8.10, ternary layout:** "Accept Prettier's default (Recommended)".
- **§ 8.9, later style-config changes:** "You approve weakening".

The rows' words are this ticket's only authority for licences, the loop bound and the rule set's loosenings.

## Load (read these — do not re-read others)

- **Code** (re-confirm at build time):
  - the root `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json`, `.gitignore`, `AGENTS.md`, `CONTRIBUTING.md` and `docs/README.md`;
  - `tooling/bin/turbo.mjs`, `tooling/vitest.config.mjs` and `tooling/lib/git.mjs`;
  - every workspace member's `package.json` and `tsconfig.json`, `tooling/package-template` included;
  - `tooling/release-age/floor.mjs`, `record-lock-times.mjs` and `lock-times.json`;
  - `tooling/admission/licence-checks.mjs`, `licence.mjs`, `audit.mjs`, `project-licence.mjs:18–36` and `copied-source.json`, and T45's `licence-review@1` records in `tooling/admission/audit/`;
  - `tooling/test/licence.test.mjs:48–60`, `governance.test.mjs:93–96` and `test-bound.test.mjs` (T37a);
  - `tooling/test/whole-tree.test.mjs` and `whole-tree.mjs` (T60a);
  - `tooling/test/install-policy.test.mjs:116–135`;
  - the tests and files that deliverables 6, 7 and 13 list.
- **Installed documentation**, read from `node_modules`:
  - ESLint 10.14.0's CLI options (`--max-warnings`, `--fix`, `--format`, `--output-file`), the `ESLint` class's `calculateConfigForFile` and `isPathIgnored`, and `RuleTester`. Also its recommended set: confirm whether `preserve-caught-error` and `no-useless-assignment` are in it;
  - typescript-eslint 8.72.2's shared configs (`recommendedTypeChecked`, `stylisticTypeChecked`, `disableTypeChecked`), the default options they set, `projectService`, and `return-await`'s `error-handling-correctness-only` option;
  - Prettier 3.9.10's options, ignore files, `--cache`, `resolveConfig` and `getFileInfo`;
  - turbo 2.11.10's `$TURBO_DEFAULT$` and `$TURBO_ROOT$` input syntax, `--continue`, and its root tasks (`//#<task>`).
- **Records:**
  - ADR-001, ADR-002 (tooling dependencies are root devDependencies), ADR-010, ADR-011, ADR-015 (the factory convention), ADR-021, ADR-040, ADR-090, ADR-175 (T45's licence reviews) and ADR-214 (T60a);
  - `docs/build/runs/T45.md` (how a licence review was recorded from the operator's words).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.

## In scope — deliverables

1. **The toolchain.**
   - **The pins.** Add exactly these root devDependencies, at exact pins:

     | package | version | licence |
     |---|---|---|
     | `eslint` | 10.14.0 | MIT |
     | `@eslint/js` | 10.0.1 | MIT |
     | `typescript-eslint` | 8.72.2 | MIT |
     | `globals` | 17.14.0 | MIT |
     | `prettier` | 3.9.10 | MIT |

   - **Nothing else.** No member's `package.json` gains a dependency, and no other package or ESLint plugin is added. In particular:
     - no `eslint-config-prettier`, since no layout rule is enabled;
     - no `eslint-plugin-unicorn`, since the one-level ternary rule is repo-local (deliverable 2).
   - **The install.** Install with the worktree's pnpm (`pnpm add -D -w …`), under the workspace's floor (`minimumReleaseAge`), inside the worktree. No lifecycle script runs (`ignoreScripts`).
   - **Checkpoint L (lock-times).** Workers do not run `npm view`.
     - After the install, stop with the change uncommitted.
     - Return `CHECKPOINT-READY T65a lock-times` with:
       - the lockfile's SHA256;
       - every newly locked `name@version` with the licence its manifest declares;
       - the held list from `arch-1110.licence-admission` and from `tooling/test/licence.test.mjs:48–60`, if you can run them before the lock-times record exists. Otherwise, the next checkpoint gives it.
     - The coordinator runs `node tooling/release-age/record-lock-times.mjs` in the worktree. It asks the operator to confirm that exact list, records the confirmation (§ 8.2), and resumes you with SendMessage.
     - Then `plat-105.pm-config` must pass. Never hand-edit `lock-times.json`, which goes in commit 1.
2. **The configuration.**
   - **The files.** Root `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore` and `.editorconfig`. The repo-local plugin goes in `tooling/eslint/plugin.mjs`, with its tests in `tooling/test/eslint-rules.test.mjs`.
   - **`.prettierrc.json`** is `{ "printWidth": 100 }`; every other option stays Prettier's default. Those defaults are double quotes, semicolons, trailing commas `all`, `arrowParens` `always`, 2-space indentation and `lf`. The operator chose the width.
   - **What Prettier formats.** Only code: `.ts`, `.mts`, `.cts`, `.mjs`, `.cjs` and `.js` under `packages/`, `tooling/` and `examples/`, and the root config modules.
     - JSON, Markdown, YAML and CSV are never formatted.
     - The scripts pass the code globs, and `.prettierignore` also ignores the data and document patterns, so an editor cannot format them either.
   - **ESLint presets.** `research.md` § 5.2 gives the evidence for each choice.
     - TypeScript files in workspace members: `@eslint/js` `recommended`, plus typescript-eslint `recommendedTypeChecked` and `stylisticTypeChecked`, typed through `parserOptions.projectService` and `tsconfigRootDir`.
     - These files have no tsconfig project: `.mjs` files, every file under `tooling/` outside `tooling/package-template`, `examples/**` and the root config modules. They get the same core rules, with typescript-eslint's `disableTypeChecked` and the Node globals from `globals`.
   - **The one-level ternary rule** (the operator's "Allow one level"; `research.md` § 6.7).
     - `heniochos/no-deep-ternary` reports a `ConditionalExpression` whose parent ternary, with parentheses ignored, holds it as its test or a branch, when that parent is itself held the same way by a grandparent ternary. So one nested ternary is allowed, and any deeper nesting is reported.
     - Core `no-nested-ternary` stays off.
     - The rule has no options. Prettier breaks the allowed level onto separate lines only when the chain exceeds 100 columns (`ternary-old.js`); the operator's "Accept Prettier's default (Recommended)" (answer 9, GATE DECISIONS § 8.10) governs a shorter one. No `experimentalTernaries`, and no single-line check.
     - **Wrappers.** `as`, `satisfies` and the non-null `!` count like parentheses: the rule looks through them. `TSConditionalType` (a conditional type) is out of scope.
     - **Its tests** run `RuleTester` with typescript-eslint's parser and vitest's `describe` and `it`. They cover:
       - one level in either branch, and with or without parentheses, as valid;
       - a nest in the test position, `(a ? b : c) ? d : e`, as valid, and two levels through the test as invalid;
       - siblings, `a ? (b ? c : d) : (e ? f : g)`, as valid, because "one level" means depth, not count;
       - a ternary inside a call argument inside a ternary, as valid;
       - a nest behind an `as` wrapper, counted like parentheses;
       - two levels through either branch, and through parentheses, as invalid;
       - a four-deep chain, reporting exactly 2 errors.
   - **Rules beyond the presets.** Each is an `error`; ESLint runs with `--max-warnings=0`.
     - `curly` `all`.
     - `eqeqeq` `always`, with `null` ignored.
     - `heniochos/no-deep-ternary`.
     - `max-depth` 4.
     - `one-var` `never`, `prefer-const`, `object-shorthand`, `prefer-template`, `no-else-return` (no `else if`), `no-lonely-if`, `no-unneeded-ternary` and `arrow-body-style` `as-needed`.
     - `no-console` in `packages/*/src` (REQ-DX-134).
     - `@typescript-eslint/no-unused-vars`, with `^_` for arguments, variables and caught errors, and `reportUsedIgnorePattern: true`, so that a leading `_` means unused.
     - `@typescript-eslint/consistent-type-imports` (inline fix style) and `@typescript-eslint/no-import-type-side-effects`.
     - `@typescript-eslint/switch-exhaustiveness-check`, with a union's `default` counted as exhaustive.
     - `@typescript-eslint/return-await` with `error-handling-correctness-only`.
     - From the strict set: `@typescript-eslint/no-non-null-assertion` and `@typescript-eslint/no-deprecated` in `packages/*/src`, and `@typescript-eslint/use-unknown-in-catch-callback-variable`.
     - `@typescript-eslint/prefer-nullish-coalescing` with `ignorePrimitives: true`. It flags only an object-typed left side, where `??` and `||` agree; `''`, `0` and `false` keep falling back.
     - `@typescript-eslint/naming-convention`:
       - camelCase by default;
       - UPPER_CASE or PascalCase allowed for `const`;
       - PascalCase for types;
       - a leading `_` only on unused bindings;
       - a leading `$` allowed (130 `$id` bindings);
       - object and type properties unchecked, since they carry wire names.
   - **The correctness class.** These rules are at `error` in `src` and in tests alike, and are never disabled (ruling 1, rule 4):
     - typescript-eslint's `no-floating-promises`, `no-misused-promises`, `await-thenable`, `only-throw-error`, `prefer-promise-reject-errors`, `switch-exhaustiveness-check`, `use-unknown-in-catch-callback-variable` and `return-await`;
     - core `no-async-promise-executor`, `no-unsafe-finally` and `no-ex-assign`;
     - `preserve-caught-error`, if ESLint 10.14.0's recommended set has it.
   - **Rules that are off, each for a stated reason:**
     - `@typescript-eslint/consistent-type-definitions`: 731 interfaces against 77 object aliases, and converting one changes assignability and the API reports;
     - `@typescript-eslint/non-nullable-type-assertion-style`: its fix writes the `!` that `no-non-null-assertion` forbids;
     - `@typescript-eslint/require-await`: its fix drops `async`, which turns a rejection into a synchronous throw;
     - `@typescript-eslint/no-deprecated` in tests: tests exercise deprecated surfaces on purpose (REQ-DX-163).
   - **Not added:** `@typescript-eslint/consistent-type-exports`. Under `isolatedModules` and `verbatimModuleSyntax`, the compiler already requires `export type` for a type-only re-export.
   - **Fixes that would change a public declaration.** Configure such a rule, or limit it to code that is not exported, so that `pnpm api:check` passes without regeneration. Examples are `@typescript-eslint/no-inferrable-types` on an exported `const`, and `array-type`, `consistent-indexed-object-style`, `no-unnecessary-type-arguments` and `prefer-function-type` where a public type uses the other form. Record each in the ADR.
   - **Not in the gate.** `complexity`, `max-lines-per-function`, `max-lines` and `max-params` stay out, by the operator's "Style guide only" (§ 8.7). So do `explicit-module-boundary-types`, `no-unnecessary-condition`, and the strict `restrict-template-expressions` and `restrict-plus-operands` options (`research.md` §§ 5.2 and 6.3). The guide carries the structural targets.
   - **In tests** (`packages/*/test/**`, `tooling/test/**`): `@typescript-eslint/no-non-null-assertion` and `no-deprecated` are off. Every other rule applies, the correctness class included.
   - **Overrides.** No override is scoped narrower than a scope named in this deliverable, and no `files` entry names one file or a list of files (review-2 finding 9). The ignores below are the only entries that name single files.
   - **`linterOptions`:** `reportUnusedDisableDirectives` and `reportUnusedInlineConfigs` are `error`.
   - **Tuning.** You may tune a rule only with its reason in the ADR (deliverable 14).
   - **Later changes** (the operator's "You approve weakening", § 8.9). After this ticket, two rules apply to the four config files, `tooling/eslint/**`, `tooling/test/style-gate.test.mjs` and `tooling/test/eslint-rules.test.mjs`:
     - **Loosening** the standard needs the operator's own answer, recorded in GATE DECISIONS. Loosening means a rule turned off or downgraded, a new ignore or override, or a width change.
     - **Tightening** needs only a contract that names it.
     - The coordinator's boundary enforces both.
   - **Ignored by both tools:**
     - `packages/contracts/src/generated/**`: the drift gates hold it to its generators' output, and the generators are not changed;
     - `packages/contracts/src/standard-schema.ts`: vendored unchanged, and digest-pinned in `tooling/admission/copied-source.json`;
     - `docs/**`: program and build records;
     - `spikes/**`, `**/dist/**`, `**/node_modules/**`, `.toolchain/`, `.pnpm-store/`, `.pnpm-cache/`, `.pnpm-state/`, `.npm-cache/` and `.turbo/`.
   - **Ignored by ESLint alone:** `packages/contracts/test/fixtures/api-leaky.d.ts`, the API reporter's deliberately leaky fixture.
   - **`.editorconfig`:** UTF-8, `lf`, 2-space indentation, a final newline, and trailing whitespace trimmed, except in Markdown.
3. **Scripts and tasks.**
   - **Each workspace member's script:** `"lint": "eslint --max-warnings=0 ."`. Members' `test` scripts stay `vitest run` (T37a's guard).
   - **The root scripts:**
     - `lint`: `node tooling/bin/turbo.mjs run lint lint:tooling`;
     - `lint:tooling`: ESLint over `tooling` (without `tooling/package-template`, which is a member with its own task), `examples` and the root config modules, with `--max-warnings=0`;
     - `lint:fix`: `node tooling/bin/turbo.mjs run lint lint:tooling --force --continue -- --fix`;
     - `format`: `prettier --write --cache` over the code globs;
     - `format:check`: `prettier --check --cache` over the code globs.
     - Confirm that the wrapper passes `--` through: T37a inserts its `--concurrency` before any `--`.
   - **`lint:fix` exits non-zero** while unfixable findings remain. So every sequence below that runs it writes `pnpm lint:fix; pnpm format`, and records that exit (review-2 finding 7).
   - **No suppressions.** No script uses ESLint's bulk-suppression flags, and no `eslint-suppressions.json` exists.
   - **The `lint` task in `turbo.json`:**
     - `dependsOn` `["^build", "build"]`, as `typecheck` has, because typed rules read built declarations;
     - inputs `$TURBO_DEFAULT$`, plus the root `eslint.config.mjs` and `tooling/eslint/**` through `$TURBO_ROOT$`, so every tracked file of the member keys the cache (`packages/egress/child/broker-child.mjs` included). If the installed turbo lacks either syntax, use the nearest supported form and record it;
     - no `env` key.
   - **The root task `//#lint:tooling`,** with inputs `tooling/**`, `examples/**` and the root config modules.
   - **`//#test:tooling`'s inputs** gain the four root config files, so the guard re-runs when they change.
   - **Keep the line `"remoteCache": { "enabled": false },` byte for byte.** `tooling/test/install-policy.test.mjs:128` replaces that text.
   - **Confirm with `--dry=json`** that editing `eslint.config.mjs` re-keys every `lint` task and no `test` task.
4. **Licence admission.** After checkpoint L's confirmation, run `arch-1110.licence-admission` (through `pnpm lv11`, or its check module) and `tooling/test/licence.test.mjs`.
   - **A held artifact the confirmation covers.** That is one held `review` in `build-only` scope whose exact id and terms the confirmation covers. Write a `licence-review@1` for it through `writeAudit`, as T45 did (ADR-175):
     - bound to the subject digest the check computes;
     - `artifactScope` `build-only` and `decision` `allow`;
     - the expression read from its own files;
     - labelled agent-drafted from the GATE DECISIONS rows, with `interactive: true`, and naming no person.
   - **A licence-text mismatch.** If an installed licence text does not match its manifest (`licence.test.mjs:48–60`), route it the same way.
   - **Anything else.** A `deny`, a runtime-scope hold, an id or terms outside the confirmation: return `CHECKPOINT-READY T65a licences` with the artifact list. Commit nothing until the coordinator resumes you.
   - **The result.** The check passes, and is not reported not-run.
5. **The dry run** (review finding 1).
   - **When.** After commit 1, on a clean tree.
   - **Run** `pnpm format`, then `pnpm lint:fix; pnpm format`, uncommitted, and record `lint:fix`'s exit.
   - **Then record:**
     - every test failure of a forced `pnpm test` (`TURBO_FORCE=true`);
     - the formatted implementation span of `packages/testkit/src/loop.ts`, as `packages/testkit/test/loop.test.ts:33–39` measures it;
     - the line count of `packages/budget/test/hand-loop.ts`, as `packages/budget/test/guard.test.ts:119–123` measures it.
   - **Restore** with `git checkout -- .`, and confirm the tree is clean.
   - **If either loop exceeds 200 lines,** return `CHECKPOINT-READY T65a loops` with both figures. Commit 1 stays, and the tree is clean. No rewrite is owed, and the coordinator rules.
   - **Failing tests.** Every failing test is converted in commit 2 (deliverable 6), except a README pin, which commit 4 fixes by moving its copy in step. A failure that first appears after commit 2 returns `CHECKPOINT-READY T65a layout`, and takes no late conversion commit.
6. **Layout-independent assertions** (commit 2, BM-TEST-01). Convert each assertion that depends on layout, before the reformat, to a layout-independent one of the same strength. Use the AST, or a read that ignores whitespace and trailing commas; never relax one. Every one passes both before and after formatting. They are the dry run's failures, and at least these:
   - **T60a's guard.** `mutate` in `tooling/test/whole-tree.test.mjs:132–138` requires each anchor exactly once, and the mutation cases at `:171–182` use it. These anchors change under Prettier:
     - `}, WHOLE_TREE_TIMEOUT_MS);` (`tooling/test/api-report.test.mjs:97`);
     - `it("passes over the real tree, whose baseline` (`tooling/test/census.test.mjs:64`);
     - `}, HEAVY);` before "fails an example" (`tooling/test/examples.test.mjs:112–114`);
     - the one-line `afterAll` (`tooling/test/helpers.mjs:8`).

     Each of the nine mutations must still fail with exactly its findings.
   - **`packages/authority/test/mediator.test.ts:121`:** `/^import .* from "([^"]+)";$/gmu`. `packages/authority/src/mediator.ts:23–24` are 151 and 257 characters long, and will wrap.
   - **`packages/egress/test/sidecar.test.ts:79`:** a one-line `fork(… { env: {}, execArgv: []` match. `packages/egress/src/client.ts:294` is 180 characters long.
   - **`packages/contracts/test/accounting-placement.test.ts:63`:** it collects `refusal\("code"`. Calls wider than 100 wrap after `refusal(`; one example is `packages/contracts/src/arithmetic.ts:62`, at 122 characters.
   - **`packages/sandbox/test/macos/static.test.ts:59`** against `packages/sandbox/src/macos/spawn.ts:49` (182 characters): marginal.
   - **`packages/effects/test/settlement.test.ts:177–178`:** exactly two `admitAttempt(reader, run, effect` calls.
   - **`packages/effects/test/surface.test.ts:112`:** every `gate.ts` line with `preimage` also has `markerDraft(`.
   - **`packages/model/test/wire.test.ts:70–72`:** each `ANTHROPIC_WIRE` key line carries its citation. Prettier is expected to move the trailing citations of `headers`, `events`, `deltas` and `blocks` (`packages/model/src/wire.ts`) to closing lines. Either the test reads the comments attached to each property, or each citation moves to a comment line above its key; record which.
   - **`packages/contracts/test/control.test.ts:78`:** a one-line import regex. Confirm it stays one line.
   - **Negative and set-collecting reads.** Such a read can pass vacuously after the reformat; `accounting-placement.test.ts:63`'s Set is one example. Convert it even when it passes, unless the run ledger says why the reformat cannot change its matches (review-2 finding 13). The other source-text reads are:
     - `packages/ledger/test/waits.test.ts:39–43` and `:81–84`;
     - `packages/model-aisdk/test/backend.test.ts:60–63`;
     - `packages/authority/test/decide.test.ts:46–51` and `:160–164`;
     - `packages/compose/test/secret-ref.test.ts:37–40` (it depends on double quotes);
     - `packages/egress/test/broker-cases.ts:308–313`;
     - `packages/contracts/test/flow.test.ts:322`;
     - `tooling/test/documents-example.test.mjs`.
   - **Fixtures.** A code fixture under `**/test/fixtures/**` is formatted unless a test holds its bytes or line positions. Exclude any such fixture by name in `.prettierignore`, with a reason line.
7. **The reference-loop bound** (commit 3, BM-TEST-01). This follows ruling 1, rule 1, as amended by the operator's "Raise the bound to 200" (GATE DECISIONS § 8.5a).
   - **The change.** `packages/testkit/test/loop.test.ts:39` and `packages/budget/test/guard.test.ts:123` change `110` to `200`, in a commit that cites the ruling and the dry run's figures.
   - **The meaning.** The "about 100 lines" of REQ-KRN-221, REQ-POS-1305 and REQ-KRN-124 is measured on formatted, linted code.
   - **The record.** A second ADR records this for REC.2, and D-T65a-2 carries it.
8. **The reformat** (commit 4).
   - **What the commit holds.** Run `pnpm format` over the tree. The commit holds only its output, plus the three byte-pinned README copies, each replaced by its formatted example:
     - `examples/documents/frontmatter.ts` with the code block of `packages/documents-yaml/README.md` (`packages/documents-yaml/test/docs.test.ts:25`);
     - `examples/compose/plan.ts` with the `## Example` block of `packages/compose/README.md` (`packages/compose/test/docs.test.ts:21`);
     - `examples/testkit/kit.ts` with the `## Conformance kits` block of `packages/testkit/README.md` (`packages/testkit/test/docs.test.ts`).
   - **The excluded paths** stay byte-identical.
   - **The reproduction:**
     1. `git archive <parent>` into your scratch subdirectory.
     2. Run the worktree's Prettier over it, with the commit's `.prettierrc.json` and `.prettierignore`.
     3. Diff that against `git archive <commit>`. The only differences are the README copies.
9. **The automatic fixes** (commit 5).
   - **What the commit holds.** Run `pnpm lint:fix; pnpm format`, recording `lint:fix`'s expected non-zero exit. Commit only that output.
   - **The reproduction:**
     1. In the worktree, `git checkout --detach <parent>`.
     2. Run `pnpm lint:fix; pnpm format`.
     3. `git diff --quiet <commit>` must succeed.
     4. Restore the tree and return to the branch.
   - **Module loading.** The only change expected in which modules load is a dropped type-only import (`no-import-type-side-effects`); record how many. The other fixes change syntax only, except a correctness-class fix, which the run ledger records per site.
   - **Behaviour.** The full suite and the API checks of AC8 prove the fixes keep it.
10. **The guard.** `tooling/test/style-gate.test.mjs` is a `test:tooling` case. It does not lint the tree; that is the gate's job. It stays within T60a's 120 s bound for ordinary cases. It fails in any of these cases:
    - **The scripts.** A root script of deliverable 3 differs. Any of the five pins is not an exact root devDependency. A member declares one of the five. A member's `lint` script is not exactly `eslint --max-warnings=0 .`.
    - **Suppressions.** Any script uses a bulk-suppression flag, or any `eslint-suppressions.json` is tracked.
    - **The tasks.** The `lint` task or `//#lint:tooling` is missing. Or the `lint` task's inputs lack `$TURBO_DEFAULT$` (or the form deliverable 3 recorded), the root config, or `tooling/eslint/**`.
    - **The rules.** `ESLint#calculateConfigForFile` gives a wrong result for any of:
      - a `packages/*/src` file: it must carry `curly`, `heniochos/no-deep-ternary`, `no-console` and `no-non-null-assertion` at `error`, and every correctness-class rule of deliverable 2 at `error`. It must have `require-await` and core `no-nested-ternary` off, and typed parser options;
      - a package test: it must carry `curly`, `heniochos/no-deep-ternary` and every correctness-class rule at `error`, and `no-non-null-assertion` off;
      - a tooling `.mjs`: it must carry `curly` and `heniochos/no-deep-ternary` at `error`, without type information.
    - **Overrides.** A `files` entry in `eslint.config.mjs` names one file or a list of files, or a scope narrower than deliverable 2's.
    - **The ignores.** `ESLint#isPathIgnored` or Prettier's `getFileInfo` gives a wrong result:
      - each must ignore `packages/contracts/src/generated/types.ts`, `packages/contracts/src/standard-schema.ts`, a `spikes/` file and a `docs/` `.mjs`;
      - each must not ignore a src `.ts` or a tooling `.mjs`;
      - Prettier must also ignore `turbo.json`, `pnpm-workspace.yaml`, a package README, `docs/build/LEDGER.md` and an `api/*.api.json`.
    - **Other config files** (review-3 finding 2; review-4 finding 1). `git ls-files` holds an `eslint.config.*` other than the root `eslint.config.mjs`, a `.prettierrc*` other than the root `.prettierrc.json`, any `.eslintrc*`, `prettier.config.*` or `package.yaml`, a `.prettierignore` or `.editorconfig` outside the root, or a `package.json` with a `prettier` key. At build time, confirm from the installed ESLint 10.14.0 and Prettier 3.9.10 their config-file lookup order (ESLint reading `eslint.config.js` before `.mjs`, and Prettier reading `.prettierrc` before `.prettierrc.json`), and record it in the run ledger. ESLint finds each file's configuration "by first looking in the directory that contains the file and then searching up ancestor directories" (`docs/src/use/configure/configuration-files.md:784` at v10.14.0), and Prettier likewise uses the nearest configuration.
    - **Coverage.** A tracked code file (`git ls-files`, the code extensions) is neither linted and formatted, nor under one of the named exclusions of deliverable 2.
    - **The width.** Prettier's `resolveConfig` gives a `printWidth` other than 100.
    - **Directive comments** (review-2 finding 3). In a linted file, either of these fails it:
      - any ESLint directive other than `eslint-disable-next-line <rule>[, <rule>] -- <reason>`;
      - any disable that names a correctness-class rule.

      That includes block `eslint-disable` and `eslint-enable` pairs, `-line` disables, file-wide disables and inline `/* eslint <rule>: … */` configuration.

    Mutation-check it, and record each result. Each of these mutations must fail with its own finding:
    - remove one member's `lint` script;
    - set `curly` off;
    - un-ignore the generated directory;
    - add a reasonless `eslint-disable-next-line`;
    - add `// eslint-disable-next-line @typescript-eslint/no-floating-promises -- x`;
    - add `/* eslint curly: "off" */`;
    - add a tracked `.mjs` outside every target, in a fixture tree;
    - add `packages/contracts/eslint.config.mjs`;
    - add a root `eslint.config.js`.
11. **The census** (ruling 1, rule 2). This is the measure from which the coordinator sizes T65b and T65c.
    - **When.** After commit 5.
    - **The run.** From the root, run `pnpm exec eslint --format json --output-file <scratch>/T65a/census.json .`, one typed process over the whole tree. Summarise it with a short script.
    - **Record in the run ledger:**
      - findings per rule and per member (src and test apart), and the tooling and examples totals;
      - the correctness-class total, over deliverable 2's list;
      - the findings in, and the formatted spans of, `packages/testkit/src/loop.ts` and `packages/budget/test/hand-loop.ts`, so the headroom under 200 is known before T65b and T65c (review-2 finding 15);
      - how many allowed one-level nested ternaries Prettier leaves on a single line;
      - the directive-comment and `prettier-ignore` counts, 0 expected.
    - **Return** the per-member totals, the correctness total, the two loops' figures and the single-line count.
    - **For comparison:** `research.md` § 6.2 estimates about 239 src findings, 175 test and 17 tooling, with 58 ternaries nested too deep and the correctness class about 3.
12. **The format gate.** At this ticket's final tip:
    - `pnpm format:check` exits 0 over the whole tree;
    - `pnpm exec eslint --max-warnings=0 eslint.config.mjs tooling/eslint tooling/test/style-gate.test.mjs tooling/test/eslint-rules.test.mjs` exits 0. These are the files this ticket writes, and T65c's frozen files must already be clean (review-2 finding 6);
    - `pnpm lint` is not this ticket's gate, because findings remain for T65b and T65c. It must still load the configuration and run to completion over every member with `--continue`.

    The style gate binds only the final tip.
13. **The style guide, the pointers and the citations** (commit 6).
    - **`docs/contributing/style.md`,** about 120–200 lines. It covers:
      - **Tools.** The tools and their commands, and how to fix a finding.
        - Disable comments: `eslint-disable-next-line <rule> -- <reason>` only, listed in the PR body under `## Lint and format exceptions`; never for the correctness class; never inline rule configuration.
        - `// prettier-ignore` only for an aligned table, with a reason.
        - Config changes (the operator's "You approve weakening"): loosening needs the operator's own answer in GATE DECISIONS; tightening needs a contract that names it.
      - **Layout.** A width of 100, with comments wrapped at 100. One statement per line. Braces always. A blank line between the steps of a function. No dense one-liners: name intermediate values, and turn long conditions into named predicates.
      - **Functions.** These targets are for review, not lint-enforced, by the operator's "Style guide only":
        - aim for 40 lines, and no more than 80;
        - cyclomatic complexity 20 or less;
        - at most four parameters, then an options object (REQ-DX-128);
        - guard clauses first;
        - one nested ternary at most; deeper choices use `if`, `switch` or a lookup table. Prettier breaks the allowed level onto separate lines only when the chain exceeds 100 columns (`ternary-old.js`); the operator's "Accept Prettier's default (Recommended)" (answer 9, GATE DECISIONS § 8.10) governs a shorter one.
        - nesting depth 4 or less.
      - **Factories and modules.**
        - An ADR-015 `createX(config, deps)` body wires small named functions; logic that needs no closure state is module-level.
        - One concept per file, aiming at 500 code lines or fewer. Named exports only. No import-time effects (REQ-DX-120).
        - Imports grouped: `node:`, external, `@heniochos`, relative. `import type` for types.
      - **Naming.**
        - Whole words. Single letters only for indices, coordinates and one-line lambdas, and the noun is better there too (`(record) =>`). No one-letter helpers.
        - Booleans read `is`, `has` or `can`. Functions are verbs. UPPER_SNAKE for frozen module tables, PascalCase for types.
        - Record field names are lower camelCase, and `_` is reserved for third-party extensions (REQ-DX-132). The glossary's terms apply.
      - **Types.** `readonly` by default. Interfaces for object shapes; aliases for unions and mapped types. `unknown` at a trust boundary, then narrowing. No `any`. No non-null `!` outside tests. `as` only at a validated boundary, with a comment. Explicit return types on exports. Discriminated unions with exhaustive `switch`.
      - **Errors and async.** `HeniochosError` with `<part>/<code>` (REQ-DX-127). Expected failures as outcome values (REQ-DX-126). A `catch` that drops an error says why. Every promise is awaited, returned or `void`ed with a reason. `signal` goes in the trailing options object.
      - **Comments.** JSDoc on every export, saying what, why, the defaults and the units. Inline comments say why. At most one requirement or ADR citation per comment; long provenance belongs in ADRs and run ledgers. Cite symbols, never line numbers. No commented-out code.
      - **Tests.** The same rules, except size and the non-null assertion. Titles are sentences. Cases are table-driven. Never assert source layout; use the AST.
      - **Data tables.** One entry per line. Long prose belongs in docs where it can go.
      - **Exemplars.** A short list of the public projects whose code informed the guide (`research.md` § 2).
    - **The pointers.**
      - `CONTRIBUTING.md` gains a `## Code style` section with the guide, the commands, the disable-comment rule and the config-change rule.
        - `CONTRIBUTING.md` is a published text surface (`tooling/admission/project-licence.mjs:19–35`, `tooling/test/governance.test.mjs:93`).
        - So it must not hold a bare `@name` token: write `` `@heniochos/<part>` `` and "TypeScript's expect-error directive", never a bare `@heniochos` or `@ts-expect-error`.
        - It must not say "inspired by".
      - `AGENTS.md` gains:
        - the commands;
        - a rule: `pnpm format:check` passes before every commit that changes code and before any PR. From T66 on, `pnpm lint` passes too, and until then the lint scope each of T65b and T65c names applies;
        - the config-change rule;
        - a pointer to the guide.
      - `docs/README.md` gains a map row for `contributing/style.md` (living).
      - `.git-blame-ignore-revs` names commits 4 and 5, with a comment line each.
    - **The citations** (review-2 finding 12). After the reformat and the automatic fixes, make every in-tree `<file>.(ts|mts|mjs|js):<n>` cite point at the line it meant, or cite the symbol instead.
      - **What counts:** a cite in a comment, or in a value that points a reader at a real file of this tree.
      - **What does not:** cites into `spikes/` or `dist/`, and the expected findings a test asserts over a fixture tree it writes.
      - **Known cites:**
        - `packages/sandbox/test/macos/cases.ts:33`;
        - `packages/sandbox/test/macos/fence.test.ts:5`;
        - `packages/authority/test/revalidate-support.ts:33`;
        - `tooling/registry/positions.mjs:10`;
        - `packages/kernel/src/wiring.ts:92` ("admit.ts:180's code");
        - `examples/ledger/registry.ts:29`, whose `sources` cites its own line 10. That line shifts when line 7, at 146 characters, wraps.
14. **Two ADRs**, at the next free numbers.
    - **The toolchain ADR** records:
      - the choice of tools, against Biome and oxlint with oxfmt (`research.md` § 3). The superseded bulk-suppression reason is not used;
      - the width;
      - the rule set, every tuning, and the rules left out with their counts (`research.md` § 6.2), citing the operator's "Style guide only";
      - the repo-local ternary rule, against `eslint-plugin-unicorn` (`research.md` § 6.7), citing "Allow one level";
      - the excluded paths, and why the generators stay unchanged;
      - the correctness class;
      - no baseline, with T65b and T65c;
      - the config-change rule, citing "You approve weakening";
      - the enforcement points, in the repository and at the coordinator's boundary;
      - the reproduction of the mechanical commits;
      - its revisit triggers:
        - a TypeScript upgrade outside typescript-eslint's supported range;
        - a faster typed linter on the repo's own compiler;
        - the operator choosing a refactor series for the structural targets.
    - **The loop-bound ADR** records:
      - ruling 1, rule 1, as amended by "Raise the bound to 200";
      - the three rows, measured on formatted code;
      - 200, and the dry run's figures.

      It is for REC.2.
15. **Size and measurements.**
    - **The budget.** The 1,200-line budget covers the authored lines (estimated at about 1,070–1,150: about 710–790 of code and configuration, and about 360 of documentation and ADRs): configuration, the repo-local rule and its tests, scripts, tasks, the guard, the conversions, the bound change, the citation fixes and documentation.
    - **Counted apart:**
      - commits 4 and 5, which are reproducible;
      - the lockfile and the lock-times record;
      - the licence-review records;
      - the README copies.
    - **Recorded:** `git diff --shortstat` for each commit.
    - **Measurements.** Record each of these, with the 1-minute load average just before it:
      - a forced `pnpm lint --continue` (`TURBO_FORCE=true`): its wall time, and the peak RSS of the largest ESLint process. Sample with `ps` about every 5 s, in a sampler started and stopped in the same command; a `trap` kills it on any exit. Write only to your scratch subdirectory;
      - a cached second run;
      - `pnpm format:check`, cold and cached.
    - **If the forced lint takes more than 10 minutes** from a start load below 15, record that as a finding. The coordinator rules on the turbo wiring before T66 (ruling 1, rule 5).
16. **DEFERRALS.** Open these rows in this run, with the texts START gives (`ledger-lines.md` § 9):
    - **D-T65a-1:** formatting the Markdown code blocks that are not byte-pinned, owned by DOC.1;
    - **D-T65a-2:** the spec text of the reference-loop rows, owned by REC.2.

**Commits**, in this order:
1. The toolchain, configuration, repo-local rule and its tests, scripts, tasks and guard, with the lock-times record and the licence records, after checkpoint L.
2. The layout-independent assertions (deliverable 6).
3. The reference-loop bound (deliverable 7).
4. `style: format the tree with Prettier 3.9.10` (deliverable 8).
5. `style: apply ESLint's automatic fixes` (deliverable 9).
6. The citations, the style guide, its pointers, the ADRs and `.git-blame-ignore-revs`.
7. `docs(build): close T65a`.

START names this as the exception to the worker prompt's rule of two commits. Both of the build's sweeps run before each commit.

If your context runs low, stop after a commit (never between the dry run and its restore) and return `CONTEXT-LOW T65a` naming the last commit.

## Out of scope

- **Lint findings left after the automatic fixes.** T65b and T65c fix them. This ticket only counts them (deliverable 11).
- **Any behaviour change** to the code, other than deliverable 9's recorded correctness-class sites.
- **Any change to the public surface.** That means any public API, schema, registry or API report, and any package version or peer range.
- **Renaming identifiers,** and any refactor toward the guide's structural targets ("Style guide only").
- **Compiler settings.** `tsconfig.base.json` is already at least as strict as every exemplar read.
- **Other formats.** Formatting JSON, Markdown, YAML or CSV.
- **Generated and vendored sources.** The generated files and their generators, `standard-schema.ts`, `docs/**` and `spikes/**`.
- **LV-11.** The style gate is not an LV-11 check: its registry maps requirement and decision ids, and the gate has none.
- **Hooks and CI.** Git hooks (lifecycle scripts are off, SD-174) and hosted CI (operating rule 3).
- **The coordinator's tools and worker prompts.**

## Acceptance criteria

- [ ] AC1 — **The toolchain.**
  - The five exact pins are root devDependencies, installed inside the worktree under the floor, with no lifecycle script and no other direct package.
  - Checkpoint L returned the exact new ids with their licences, and the operator's confirmation is recorded.
  - `plat-105.pm-config` passes.
  - No member gains a dependency.

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — **Licences.** `arch-1110.licence-admission` passes, not not-run, and `licence.test.mjs` passes. Every held build-only artifact has a committed `licence-review@1`, drawn from the confirmed ids. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — **The configuration.**
  - The files, presets, rules, correctness class, scopes and ignores of deliverable 2 and the scripts and tasks of deliverable 3 are in place.
  - The repo-local rule's tests pass, and fail when its depth check is removed.
  - The guard of deliverable 10 passes, and its nine mutation checks fail as required.
  - The `--dry=json` re-keying check is recorded.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — **The dry run and the conversions.**
  - The dry run's failures and both loop figures are recorded.
  - Every layout-dependent assertion is converted in commit 2, at the same strength, and the nine mutations of T60a's guard still fail as they must.
  - The loop bound moves to 200 in commit 3, with both loops within it.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — **Formatting.**
  - `pnpm format:check` exits 0 over the tree.
  - Commit 4 reproduces from its parent by deliverable 8's procedure.
  - The three README copies equal their examples.
  - The excluded paths are byte-identical to the base.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — **The automatic fixes.** Commit 5 reproduces from its parent by deliverable 9's procedure, and the count of dropped type-only imports is recorded. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — **The census.** The figures of deliverable 11 are recorded and returned. The files deliverable 12 names lint clean. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — **Nothing else changes.**
  - `pnpm api:check`, `pnpm schemas:check`, `pnpm registry:check` and `pnpm semver` pass with no regeneration and no version bump.
  - `pnpm typecheck` passes, and `pnpm lint:glossary` is clean.
  - A forced `pnpm test:matrix` passes on both Node lines.
  - `pnpm lv11` passes except the expected `scope-104.overlap-scan`.
  - The T34a, T37a and T60a guards pass.
  - No assertion is relaxed, except the two loop bounds of commit 3, under the recorded ruling. No result is accepted by rerun.

  *(deterministic · layer: fixture-verified)*
- [ ] AC9 — **The enforcement surfaces.** The style guide, the `CONTRIBUTING.md` section (clean under the published-text scan), the `AGENTS.md` commands and rules, the `docs/README.md` row and `.git-blame-ignore-revs` are in place, and the two ADRs are written. *(agentic · layer: engineered)*
- [ ] AC10 — **Measurements.** The figures of deliverable 15 are recorded, with the load before each run. *(agentic · layer: engineered)*
- [ ] AC11 — **Size.** The authored changed lines are within 1,200. The mechanical and generated lines are recorded apart, per commit. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. This is a run-time insert, and no requirement id is indexed to it. Commit 3 and its ADR cite REQ-KRN-221, REQ-POS-1305 and REQ-KRN-124 without stamping them.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:** the tools are root devDependencies (ADR-002), and no member gains a dependency or a graph edge;
- **public-API conventions:** no public declaration changes;
- **graph rules;**
- **spikes are throwaway:** `spikes/` is excluded;
- **confidentiality:** the guide and the ADRs use the neutral phrase;
- **secrets;**
- **live-first acceptance:** nothing is accepted by rerun.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The operator's request,** verbatim, 2026-11-19, from the Claude Code session. The coordinator's record is `docs/planning/work/_coordinator/2026-11-19-T65a-draft-start.txt` in the main checkout (gitignored; SHA256 `3e8ac3e6de74a6b154a75e375aae97ed388b3ef2b3b90069c1960551515321c5`):

  > "I've reviewed a bit of the Heniochos code so far, and there is a very serious code style problem that we really ought to fix sooner than later. Please add a Typescript linter to the repo and ensure that this always succeeds before we open new PR's, whether that means updating AGENTS.md or something else. You can poke around at some comparable respectable open-source typescript repos, perhaps some of the ones we already cloned earlier during the research phase, and use these as exemplars for what beautiful, idiomatic, and stylistically palatable and elegant TypeScript looks like from the most respected and expert engineers in the industry. Again, this repo will be publicized and open-source eventually, so it's very important that we meet and continuously enforce rigorous and high standards for code quality. Please dispatch a sub-agent to research and draft this ticket and insert it into the build immediately after whatever ticket is currently running"

- **The operator's later decisions and the coordinator's ruling.** These are gitignored work files in the main checkout's `docs/planning/work/_coordinator/`:
  - `2026-11-19-T65a-operator-decisions.txt`, with its three addenda and receipt times (SHA256 `40453b2181c733a159d0a4ceb3d5db3581e8bed2b74dfa9448d569f130928662`);
  - `2026-11-19-T65a-ruling-1.txt` (SHA256 `79c8ada66923dc1c88466bda5ad3dbd66e41ada18100c2536203cbef9ab390f1`).

  The LEDGER GATE DECISIONS rows hold the operator's words.
- **The research behind this contract.** `research.md`, in the main checkout's `docs/planning/work/BUILD/inserts/T65a/` (gitignored), is cited by name and SHA256 `5585def1c2f03c666c7f663469687f0f50813dae41ee28a633bced161bd58811`. It holds:
  - the measurements at 3e51dbe (§ 1) and at 4352c97 (§ 6.1);
  - ten exemplar configurations and four source files (§ 2);
  - the tool comparison (§ 3);
  - the dependency closure (§ 4);
  - the rule set (§ 5.2);
  - the finding estimates and the split (§§ 6.2–6.4);
  - the reference loops (§ 6.5);
  - the ternary rule (§ 6.7).

  Background only: this contract carries every decision.
- **Why ESLint with typescript-eslint, and Prettier.**
  - Six of the ten exemplars use them, including the two whose configurations lint with the TypeScript checker (Temporal, Restate).
  - Their typed rules run on the repo's own TypeScript 6.0.3 checker. The alternatives either do not run the TypeScript checker (Biome) or run a TypeScript 7 Go port (oxlint's typed rules).
  - No native payload enters the build closure.
- **The reference loops.** `research.md` § 6.5 estimates `loop.ts`'s formatted implementation span at about 190, ±30, against the 200 bound, so a breach is still possible. The dry run measures it first, so a breach stops the ticket before any reformat commit.
- **Keep your context safe.**
  - Never print a mechanical diff or a full lint report.
  - Use `git diff --shortstat`, and write ESLint's JSON to your scratch subdirectory, summarised by rule and member.
  - The reformat touches about 760 files.
- **Related rows (not stamped):**
  - REQ-SCOPE-302: tooling may carry curated dependencies;
  - REQ-PLAT-105 and REQ-PLAT-200 to -202: the floor and licence classification;
  - REQ-DX-120, REQ-DX-126 to -128, REQ-DX-132 and REQ-DX-134: the conventions the guide restates by citation.
- **Decisions owned:** every choice in the two ADRs of deliverable 14.
- **Hardware.** The build host is an Apple M3 Pro with 12 CPUs. Earlier gates ran at loads of 30–130 from outside the build, so take the measurements with the load recorded.
