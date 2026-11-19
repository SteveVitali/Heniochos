# ADR-226: The lint and format toolchain: ESLint with typescript-eslint, and Prettier

- **Status:** Accepted
- **Date:** 2026-11-19
- **Ticket:** T65a
- **Requirement ids:** none stamped (a run-time insert). Related: REQ-SCOPE-302, REQ-PLAT-105, REQ-PLAT-200 to -202, REQ-DX-120, REQ-DX-126 to -128, REQ-DX-132, REQ-DX-134
- **Spec:** the operator's request of 2026-11-19 (T65a's contract, § Notes); coordinator ruling 1; LEDGER GATE DECISIONS of 2026-11-19 (licences, width, no baseline, size rules, ternaries, ternary layout, later changes, the type-assertion rule); ADR-002 (tooling dependencies are root devDependencies)

## Context

The operator asked for a TypeScript linter that "always succeeds before we open new PR's", modelled on respected open-source TypeScript projects. At 4352c97 the tree had no formatter or linter. In `packages/*/src`, 23.2% of non-blank lines were over 100 characters, 2,929 of 3,260 `if` statements were braceless one-liners, 58 ternaries were nested more than one level deep, and the longest function ran 754 lines.

## Decision

1. **The tools.** ESLint 10.14.0 with `@eslint/js` 10.0.1, typescript-eslint 8.72.2 and `globals` 17.14.0, and Prettier 3.9.10. They are exact root devDependencies, installed under the release-age floor with no lifecycle script. No member declares one, and no other plugin is added.
2. **The width** is 100 (`.prettierrc.json` is `{ "printWidth": 100 }`), the operator's "100 (Recommended)". Every other Prettier option is its default.
3. **What each tool reads.** Prettier formats code only: `.ts`, `.mts`, `.cts`, `.mjs`, `.cjs` and `.js` under `packages/`, `tooling/` and `examples/`, and `eslint.config.mjs`. `.prettierignore` also names the data and document patterns, so an editor cannot format JSON, Markdown, YAML or CSV. ESLint reads the same code.
4. **Excluded from both:** `packages/contracts/src/generated/**` (the drift gates hold it to its generators' output, and the generators are not changed), the vendored `packages/contracts/src/standard-schema.ts` (digest-pinned in `tooling/admission/copied-source.json`), `docs/**`, `spikes/**`, and the outputs, stores and caches. ESLint alone skips `packages/contracts/test/fixtures/api-leaky.d.ts`, the API reporter's deliberately leaky fixture.
5. **The rule set.**
   - The workspace members' TypeScript: `@eslint/js` `recommended`, plus typescript-eslint `recommendedTypeChecked` and `stylisticTypeChecked`, typed through `projectService` and each member's tsconfig.
   - Every other code file (the `.mjs` modules, tooling outside the template, the examples and the root config): the same rules under `disableTypeChecked`, with Node's globals.
   - Added on every code file, each an error with no warning allowed: `curly` `all`; `eqeqeq` (`null` ignored); `max-depth` 4; `one-var` `never`; `prefer-const`; `object-shorthand`; `prefer-template`; `no-else-return` (no `else if`); `no-lonely-if`; `no-unneeded-ternary`; `arrow-body-style` `as-needed`; `@typescript-eslint/no-unused-vars` with `^_` and `reportUsedIgnorePattern`; `consistent-type-imports` (inline) and `no-import-type-side-effects`; `prefer-nullish-coalescing` with `ignorePrimitives`; `naming-convention`; `heniochos/no-deep-ternary`.
   - In product source only: `no-console` (REQ-DX-134), `@typescript-eslint/no-non-null-assertion` and `@typescript-eslint/no-deprecated`.
   - `linterOptions` report unused disable directives and unused inline configuration as errors.
6. **The correctness class** is async and error handling: typescript-eslint's `no-floating-promises`, `no-misused-promises`, `await-thenable`, `only-throw-error`, `prefer-promise-reject-errors`, `switch-exhaustiveness-check` (a union's `default` counts as exhaustive), `use-unknown-in-catch-callback-variable` and `return-await` (`error-handling-correctness-only`), and core `no-async-promise-executor`, `no-unsafe-finally`, `no-ex-assign` and `preserve-caught-error`, which ESLint 10.14.0's recommended set has. These are errors in source and tests alike, and no directive may name one (coordinator ruling 1, rule 4).
7. **Tunings,** each with its reason:
   - `naming-convention`: camelCase by default; a `const` may also be UPPER_CASE or PascalCase; types are PascalCase; object and type properties are unchecked, because they carry wire names; an import binding may be camelCase, PascalCase or UPPER_CASE, because it follows its module's export (`ts`, `YAML`). A leading `_` is allowed by this rule, and `no-unused-vars` reports a used one, so `_` means unused.
   - `@typescript-eslint/consistent-type-definitions` is off: there are 731 interfaces against 77 object aliases, and converting one changes assignability and the API reports.
   - `@typescript-eslint/non-nullable-type-assertion-style` is off: its fix writes the `!` that `no-non-null-assertion` forbids.
   - `@typescript-eslint/require-await` is off: its fix drops `async`, which turns a rejection into a synchronous throw.
   - **`@typescript-eslint/no-unnecessary-type-assertion` is off** (the operator's "Accept, recorded (Recommended)", 2026-11-19T07:16:22Z). In the dry run, its fix broke 12 build or typecheck tasks in 9 packages with 103 compile errors. It removes assertions that contextual typing needs: under ``as Digest`` the checker types `` `sha256:${…}` `` as the template literal type, so the rule judges the assertion unnecessary, and without it the expression is a `string`. It also removed assertions it judged "accepted by the receiver" that later code relied on.
   - Not added: `consistent-type-exports`, because under `isolatedModules` and `verbatimModuleSyntax` the compiler already requires `export type`.
   - **`@typescript-eslint/consistent-indexed-object-style` is off.** Its fix rewrote `{ readonly [K in X]: Y }` and index signatures in public declarations as `Readonly<Record<X, Y>>`. In the second dry run that drifted six API reports: contracts' `index`, `compose`, `harness` and `model`, and effects' and kernel's `index`. Either of its two styles rewrites an existing public declaration, and it has no option for unexported code. This follows deliverable 2's rule for fixes that would change a public declaration.
   - The other fixers that could touch a public declaration (`array-type`, `no-inferrable-types`, `prefer-function-type`, `consistent-generic-constructors`) stay on. After the automatic fixes, `pnpm api:check` reports no drift and `pnpm semver` passes, with no regeneration and no version bump.
8. **Not in the gate,** by the operator's "Style guide only": `complexity`, `max-lines-per-function`, `max-lines` and `max-params`. The guide carries them as review targets. Also left out: `explicit-module-boundary-types` (it would rewrite the API reports), `no-unnecessary-condition` (it would remove defensive checks on untrusted data) and the strict `restrict-template-expressions` and `restrict-plus-operands` options. The estimates at 4352c97 were: `require-await` 84 src and 334 tests; `no-unnecessary-condition` about 360; `complexity` over 20, 118 src and 6 tests; `max-lines-per-function` over 80, about 119 src functions; `explicit-module-boundary-types` 74; `max-params` over 4, 54; `max-lines` over 500, about 27 src files; the strict template options about 120.
9. **One nested ternary** (the operator's "Allow one level"). Core `no-nested-ternary` is off. The repo-local rule `heniochos/no-deep-ternary` (`tooling/eslint/plugin.mjs`) reports a conditional expression whose holder is itself held by a conditional, looking through parentheses, `as`, `satisfies` and `!`. A call, an array or any other expression starts a new count, and nesting is depth, not count. Prettier lays the allowed level out by its default (the operator's "Accept Prettier's default (Recommended)"): it breaks the chain onto separate lines only when it exceeds 100 columns. The rule has no options, and its RuleTester cases are `tooling/test/eslint-rules.test.mjs`.
10. **No baseline** (the operator's "Fix all in T65a"). Every finding left after the automatic fixes is fixed by hand in T65b and T65c, and the lint gate covers the whole tree from T66. T65a's census, ESLint's own JSON after the automatic fixes, sizes those two tickets: 709 findings over 770 files: 429 in product source, 240 in package tests, 40 in tooling, and none in the examples or the root config. 84 are in the correctness class, and 73 of those are `only-throw-error`: 43 throw kernel.ts's `Stop` control-flow class and 28 are in authority's source. 58 ternaries are nested too deep. The research estimate was about 239, 175 and 17.
11. **Later changes** (the operator's "You approve weakening"). Loosening the style config needs the operator's own answer in GATE DECISIONS: a rule turned off or downgraded, a new ignore or override, or a width change. Tightening needs only a contract that names it. The style config is `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, `.editorconfig`, `tooling/eslint/**`, `tooling/test/style-gate.test.mjs` and `tooling/test/eslint-rules.test.mjs`.
12. **Enforcement.**
    - In the repository: `tooling/test/style-gate.test.mjs`, a `test:tooling` case. It holds the scripts, pins, tasks, resolved rules, scopes, ignores, coverage, width and directive comments, and fails on any other ESLint or Prettier configuration file in the tree.
    - At the coordinator's boundary: `pnpm format:check` and the ticket's lint scope run before a ticket's pull request opens, and the boundary checks loosening against GATE DECISIONS.
    - In the instructions: `AGENTS.md`, `CONTRIBUTING.md` and `docs/contributing/style.md`.
13. **The mechanical commits reproduce.** The reformat is `pnpm format` over the parent; `git archive` of the parent, formatted with the commit's own configuration, differs from the commit only in the three byte-pinned README copies. The automatic fixes are `pnpm lint:fix; pnpm format` over the parent; on a detached checkout of the parent, `git diff --quiet <commit>` succeeds. `.git-blame-ignore-revs` names both. Two follow-ups land in the next commit so that both stay exact: the `documents-yaml` and `compose` README copies, whose examples the fixes changed, and a second Prettier pass over `packages/contracts/src/run/resume.ts`. Prettier 3.9.10 did not reach a fixed point on that file in one pass after the fixes.

## Consequences

- One width and one layout across the tree, enforced on every commit that changes code. Both mechanical commits are reproducible, so a reviewer can verify them instead of reading them.
- The type-aware lint costs about a type check per member: a forced `pnpm lint --continue` took 188 s at a 1-minute load of 44.9 on 12 CPUs, and its largest ESLint process peaked at 950,576 KiB resident. A second run took 148 s at load 47.3, because turbo caches no failing task, and every member's `lint` task fails until T65c. `pnpm format:check` took 58 s cold and 7 s cached (loads 47.6 and 45.4).
- 93 build-only packages enter the closure under the floor. Five were held by the licence classifier and approved by id at checkpoint L, with build-only `licence-review@1` records.
- Lint findings remain until T65b and T65c, so `pnpm lint` is not the gate until T66. The format gate binds from this ticket on.
- Reading source text in tests now has to ignore layout: T65a converted every such read (commit 2), and the style guide says so for new tests.

## Alternatives considered

- **Biome 2.** It formats and lints in one native binary, but it does not run the TypeScript checker, so the promise and exhaustiveness rules this codebase most needs would rest on its own inference. It brings an 85 MB native payload per platform. Two of the ten exemplars use it.
- **oxlint with oxfmt.** It is fast and native, but its typed rules run a Go port of TypeScript 7, not the repository's TypeScript 6.0.3, and oxfmt is pre-1.0. Two exemplars use it.
- **`eslint-plugin-unicorn`'s ternary rule** for the one-level allowance. It is a large plugin for one rule, and adds more packages to review. A repo-local rule on ESLint's own engine, with its own RuleTester cases, is smaller.
- **A lint baseline** with ESLint's bulk suppressions. The operator ruled it out.
- **Width 80**, which seven of the ten exemplars use. The operator chose 100, which fits the long type signatures without constant wrapping.

## Revisit trigger

- A TypeScript upgrade outside typescript-eslint's supported range.
- A later typescript-eslint version whose `no-unnecessary-type-assertion` no longer flags contextually typed assertions: re-run the dry run with the rule on, and turn it on if its fixes keep the build green.
- A typed linter faster than ESLint that runs on the repository's own compiler.
- The operator choosing a refactor series for the structural targets.
