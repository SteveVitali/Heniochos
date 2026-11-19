# T65a research — the code-style problem, the exemplars, and the toolchain choice

Drafted 2026-11-19T03:32:00Z (`date -u`) by the T65a draft worker (Claude Code, `claude-opus-5-5`, xhigh), for the scoped decompose-spec mode=extend insert the coordinator requested on 2026-11-19. Everything here was read, not recalled:
- **The repository** at the fixed commit `3e51dbe` (T64a's tip), through `git show 3e51dbe:<path>`, `git grep … 3e51dbe` and one `git archive 3e51dbe packages tooling examples` into the drafter's scratch directory. The worktree's checked-out files were never read.
- **The exemplars** through single-file `git -c gc.auto=0 -C <clone> show HEAD:<path>` reads in the partial audit clones: 50 reads, listed in § 2.
- **Registry facts** through `npm view` only (about 390 metadata reads, with npm's cache in the scratch directory), on 2026-11-19 between 03:05Z and 03:30Z.

**Revision 1** (2026-11-19T04:40Z) follows the round-1 review (`reviews/review-1.md`), the operator's decisions and the coordinator's ruling 1. It re-reads the tree at `4352c97` (T65's close, the insert's base), rewrites § 5 and adds § 6. **Revision 2** (2026-11-19T05:25:50Z) follows `reviews/review-2.md` and the operator's answers 5 to 8. It revises §§ 3, 5.2, 6.2 to 6.5 and adds § 6.7. **Revision 3** (2026-11-19T05:52:58Z) follows `reviews/review-3.md` and the operator's answer 9: it corrects § 6.7's layout claim and adds the rule's wrapper scope: the lint-finding estimates at `4352c97` and the revised rule set. §§ 1–4 stay as measured at 3e51dbe, except the MCP SDK's HEAD (§ 2), corrected to `46d9c9921b`.

Nothing was installed or built, and no test ran. The metrics in § 1 come from two read-only scripts over the extracted tree. One counts lines. The other walks the TypeScript 6.0.3 AST, imported read-only from the build worktree's `node_modules/typescript`.

## 1. The problem, measured at 3e51dbe

### 1.1 Scope

| group | files | lines | code | comment | blank |
|---|---:|---:|---:|---:|---:|
| `packages/*/src` (hand-written `.ts`) | 277 | 42,643 | 32,501 | 8,211 | 1,931 |
| `packages/*/test` (`.ts`) | 307 | 36,248 | 31,760 | 2,414 | 2,074 |
| `tooling/` excluding `tooling/test` (`.mjs`) | 70 | 8,310 | 6,565 | 1,215 | 530 |
| `tooling/test` (`.mjs`) | 62 | 6,715 | 5,750 | 387 | 578 |
| `examples/` (`.ts`) | 14 | 693 | 506 | 148 | 39 |
| **generated**: `packages/contracts/src/generated/{types,registry,glossary}.ts` | 3 | 10,783 | 9,969 | 410 | 404 |

The generated group is reported apart and is never a target of the reformat (§ 5.3). About 95,300 hand-written lines over 766 code files are in scope.

### 1.2 Line length

Shares are of non-blank lines.

| group | > 100 | > 120 | > 160 | > 200 |
|---|---:|---:|---:|---:|
| `packages/*/src` | 9,379 (23.0%) | 5,669 (13.9%) | 2,592 (6.4%) | 1,063 (2.6%) |
| `packages/*/test` | 10,047 (29.4%) | 6,488 (19.0%) | 2,854 (8.4%) | 1,348 (3.9%) |
| `tooling/` (non-test) | 1,736 (22.3%) | 1,023 (13.1%) | 384 (4.9%) | 127 (1.6%) |
| `tooling/test` | 1,972 (32.1%) | 1,273 (20.7%) | 568 (9.3%) | 256 (4.2%) |
| `examples/` | 194 (29.7%) | 100 (15.3%) | 35 (5.4%) | 15 (2.3%) |
| generated | 1,067 (10.3%) | 991 (9.5%) | 956 (9.2%) | 879 (8.5%) |

- **Longest hand-written lines.**
  - `packages/effects/src/replay.ts:42` runs to 904 characters: one `row({ … })` entry of `REPLAY_MODE_TABLE`, and its neighbours at :40–:46 run 596–748.
  - `packages/effects/test/surface.test.ts:62` runs to 898.
  - `tooling/test/lv11.test.mjs:74` runs to 826.
  - `packages/testkit/test/docs.test.ts:62` runs to 819.
- **Code against comments.**
  - Code lines: 67.5% are at most 80 characters, 8.3% are 81–100, 6.9% are 101–120, and 17.3% are over 120.
  - Comment lines: 27.0% are at most 80, 34.2% are 81–100, 29.1% are 101–120, and 9.7% are over 120.
  - The prose comments in `tooling/` and `pnpm-workspace.yaml` already wrap at about 100 columns (for example `tooling/release-age/floor.mjs:1–3`).

### 1.3 Density: one-liners, braces and ternaries

These figures come from the AST walk.

| measure | src | pkg tests | tooling | tooling tests | examples |
|---|---:|---:|---:|---:|---:|
| `if` statements | 3,207 | 710 | 1,044 | 84 | 38 |
| … without braces | 2,894 (90%) | 669 | 872 | 74 | 37 |
| … written whole on one line | 2,858 | 665 | 866 | 74 | 37 |
| loops without braces | 256 | 659 | 180 | 100 | 2 |
| nested conditional expressions | 158 | 48 | 55 | 5 | 1 |
| lines carrying 2+ statements | 5 | 40 | 117 | 17 | 0 |
| multi-binding `const a = …, b = …` | 8 | 2 | 48 | 14 | 0 |

The density in `packages/*/src` is long single expressions, type literals and guard clauses, not multiple statements per line. In `tooling/` it is also multiple statements per line.
- **A 13-member type literal on one line**, 412 characters: `packages/egress/src/client.ts:118` (`type Frame = { readonly channel: string; … readonly count?: number };`).
- **One call with six conditional spreads** in its arguments, 530 characters: `packages/model/src/client.ts:240`.
- **A flatMap whose callback is a two-level nested ternary**, and a sort comparator that is a three-level one: `packages/authority/src/compile.ts:79–80`.
- **Guard clauses of 120–200 characters, each a braceless `if (…) return { … };`**, such as `packages/kernel/src/kernel.ts:206–217` and `tooling/release-age/floor.mjs:31–33`.
- **An SPDX expression parser written as one-liners of four to six statements each**: `tooling/admission/licence.mjs:40–48`, for example `const and = () => { let e = atom(); while (op("AND")) { const r = atom(); … } return e; };`.

### 1.4 Functions, parameters and files

| measure | src | pkg tests | tooling | tooling tests |
|---|---:|---:|---:|---:|
| function bodies over 50 lines | 77 | 113 | 9 | 34 |
| function bodies over 80 lines | 43 | 15 | 2 | 9 |
| longest function body, in lines | 686 | 198 | 111 | 257 |
| functions with more than 4 parameters | 38 | 13 | 6 | 0 |

- **The longest functions are ADR-015 factories** whose bodies hold every method as a closure: `createEffectGate` (`packages/effects/src/gate.ts:160`, 686 lines), `createKernel` (`packages/kernel/src/kernel.ts:191`, 462), `openCustody` (`packages/keystore/src/custody.ts:227`, 461) and `createApprovalContinuation` (`packages/authority/src/continuation.ts:138`, 451).
- **File sizes.** The median file is 110 lines in src and 93 in package tests. 14 src files exceed 500 lines, and the largest is `packages/effects/src/gate.ts` at 845. One package test file exceeds 500 (`packages/authority/test/cases.ts`, 644), and no tooling file exceeds 321 (`tooling/api/report.mjs`).

### 1.5 Naming

- **Short bindings.** Of 14,025 variable and parameter bindings in src, 2,982 (21%) have names of one or two characters, after excluding `i j k n x y _ id ms fs os ok to at`. The most frequent are `r` 370, `v` 290, `e` 248, `p` 229, `a` 229, `b` 217, `s` 208, `c` 184, `d` 148, `m` 98, `t` 97, `f` 92 and `g` 92. Package tests have 4,665 of 14,437, and tooling 1,213 of 4,324.
- **Helpers named by one capital letter.** Examples are `const F = (rule, code, …) => finding(…)` (`tooling/release-age/floor.mjs:24`) and `const F = (code, p, line) => findings.push(…)` (`tooling/language/admission.mjs:103`).
- **Case style is already consistent.** PascalCase types, camelCase functions and UPPER_SNAKE frozen tables. REQ-DX-132 fixes record field names as lower camelCase and reserves `_` for third-party extensions.

### 1.6 Comments

- **Comment share.** It is 20.2% of non-blank src lines, 15.6% in tooling and 7.1% in package tests. That is healthy.
- **Citation density.** 1,693 of 8,209 src comment lines (20.6%) carry a requirement, ADR, deferral, decision or section citation, often several. An example is `(D-T49-4; REQ-KRN-126)` in `packages/kernel/src/kernel.ts:203`. Some single-line JSDoc comments exceed 200 characters.
- **Comments that cite live line numbers** of another source file: 4 sites, which a reformat makes stale. They are `packages/sandbox/test/macos/cases.ts:33`, `packages/sandbox/test/macos/fence.test.ts:5`, `packages/authority/test/revalidate-support.ts:33` and `tooling/registry/positions.mjs:10`.

### 1.7 Other patterns a reviewer would flag

- **Casts and assertions.** There are 1,827 `as` casts in src (2,670 in package tests) and 52 non-null assertions in src (61 in tests).
- **Import style is mixed.** 335 `import type { … }` against 280 inline `import { type … }` in src.
- **Type shapes.** Interfaces dominate object types: 731 `interface` declarations against 77 object-literal `type` aliases. `readonly T[]` (932) is almost universal; `Array<`/`ReadonlyArray<` appear 6 times and `Record<` 309 times, against 2 index signatures.
- **`||` where `??` may be meant.** It appears on 753 src lines. Only a type-aware rule can tell which.
- **Hygiene.** There are no `console` calls in src (REQ-DX-134 forbids parts writing to stdout or stderr), no default exports in src, no empty `catch {}` blocks, and 25 `@ts-expect-error` (all in tests).
- **No formatter, linter or editor configuration exists.** There is no `.prettierrc*`, `eslint.config.*`, `biome.json*` or `.editorconfig`, and no `lint`/`format` script (root `package.json` at 3e51dbe). The only lint is the glossary lint (`pnpm lint:glossary`), which checks wording, not code.

### 1.8 Byte-pinned files and layout-sensitive tests

A reformat must keep these green. The list is re-confirmed in the contract's deliverable 6.

| pin | where it is held | how the reformat treats it |
|---|---|---|
| `examples/documents/frontmatter.ts` ↔ the ` ```ts ` block of `packages/documents-yaml/README.md` | `packages/documents-yaml/test/docs.test.ts:25` (`toBe` on the example's bytes) | the example is formatted, and its README copy is replaced byte for byte in the same commit |
| `examples/compose/plan.ts` ↔ the `## Example` block of `packages/compose/README.md` | `packages/compose/test/docs.test.ts:21` | the same |
| `examples/testkit/kit.ts` ↔ the `## Conformance kits` block of `packages/testkit/README.md` | `packages/testkit/test/docs.test.ts` ("shows the adoption example as it is") | the same |
| `packages/contracts/src/standard-schema.ts` | `tooling/admission/copied-source.json` destination digest `01f5b6a3…` ("the declarations are unchanged"); `plat-204.copied-source` | excluded from both tools |
| `packages/contracts/src/generated/*.ts` | `schemas:check`, `registry:check` and LV-11 drift gates (regenerate and compare) | excluded; generators unchanged |
| `packages/*/api/*.json`, `packages/*/schemas/**`, `tooling/admission/audit/*.json`, `lock-times.json`, every other JSON | the API report, schema, admission and floor checks | out of the formatter's scope (no JSON is formatted) |
| `turbo.json`'s text `"remoteCache": { "enabled": false },` | `tooling/test/install-policy.test.mjs:128` (string replace) | JSON is not formatted; the worker's turbo edit keeps that line exactly |
| the count of `admitAttempt(reader, run, effect` in `gate.ts` (exactly 2) | `packages/effects/test/settlement.test.ts:177–178` | layout-sensitive: a wrapped call breaks the regex |
| every `gate.ts` line with `preimage` also has `markerDraft(` | `packages/effects/test/surface.test.ts:112` | layout-sensitive |
| each `ANTHROPIC_WIRE` key line `^\s{2}[a-zA-Z]+: ` carries its citation, or one within 200 characters before | `packages/model/test/wire.test.ts:70–72` | layout-sensitive: Prettier breaks `events:`, `deltas:`, `blocks:` and `headers:` (`packages/model/src/wire.ts`) across lines, and their trailing citations move to the closing line |
| the one-line `import { RUN_OUTCOMES } from "../outcomes.js";` | `packages/contracts/test/control.test.ts:78` | stays one line at width 100 |
| other source-text reads | `packages/ledger/test/waits.test.ts:39–43, 81–84`, `packages/model-aisdk/test/backend.test.ts:60–63`, `packages/authority/test/decide.test.ts:46–51, 160–164`, `packages/compose/test/secret-ref.test.ts:37–40`, `packages/egress/test/broker-cases.ts:308–313`, `packages/testkit/test/loop.test.ts:17–43`, `packages/contracts/test/flow.test.ts:322`, `tooling/test/documents-example.test.mjs` | negative matches, multi-line-tolerant regexes, substrings in double quotes, or AST reads: robust to layout, but they run in the gate |

The API reports are robust to layout by construction. `tooling/api/report.mjs:85` digests JSDoc after collapsing whitespace, and the declaration text is printed by `ts.createPrinter` from the built `.d.ts`. So `pnpm api:check` should pass without regeneration, and the contract makes that an AC.

## 2. The exemplars read

Ten TypeScript projects from the audit clones. HEAD and its commit date are as cloned. Each read is one `git show HEAD:<path>`.

| repo | HEAD (date) | read | lint and format | width, quotes, trailing commas |
|---|---|---|---|---|
| vercel/ai | `bc1a2e9879` (2026-10-20) | `/`, `.oxfmtrc.jsonc`, `.oxlintrc.json`, `package.json`, `packages/provider-utils/src/`, `…/convert-to-form-data.ts` | **oxlint ^1.56 + oxfmt ^0.41** through the `ultracite` 7.3.2 presets, with about 150 rules turned off and `import/no-cycle` on (`check`: `ultracite check`) | 80, single, all |
| cloudflare/agents | `fc7f59fb00` (2026-10-20) | `/`, `.oxfmtrc.json`, `.oxlintrc.json`, `package.json` | **oxlint ^1.71 + oxfmt ^0.56**: `correctness: error`, `no-explicit-any: error`, and the type-aware `typescript/no-deprecated: warn`, though the `package.json` lines read list no `oxlint-tsgolint`; `check` runs `oxfmt --check . && oxlint . && pnpm run typecheck` | 80, double (default), none |
| openai/openai-agents-js | `9687b544c8` (2026-10-16) | `/`, `eslint.config.mjs`, `.prettierrc`, `package.json`, `packages/agents-core/src/`, `…/handoff.ts` | **ESLint + typescript-eslint `recommended` (untyped) + eslint-config-prettier; Prettier**; `no-unused-vars` with `^_` | 80 (default), single, all (default) |
| modelcontextprotocol/typescript-sdk | `46d9c9921b` (2026-10-20) | `/`, `.prettierrc.json`, `package.json`, `common/`, `common/eslint-config/`, `…/eslint.config.mjs` | **ESLint (js + typescript-eslint recommended + import + unicorn + simple-import-sort + n) and Prettier**; `consistent-type-imports`; generated protocol types ignored; also `.git-blame-ignore-revs` | 140, single, none, tab width 4 |
| temporalio/sdk-typescript | `dd05c44628` (2026-10-20) | `/`, `.prettierrc.json`, `eslint.config.mjs`, `tsconfig.base.json`, `packages/common/src/`, `…/retry-policy.ts` | **ESLint, type-aware** (`parserOptions.project`) with `no-floating-promises: error`, `no-deprecated`, `explicit-module-boundary-types`, `consistent-type-imports`, `eqeqeq` (null ignored), `object-shorthand`, `import/no-cycle`; **Prettier** | 120, single, es5 |
| earendil-works/pi | `22dc6c26f3` (2026-10-20) | `/`, `biome.json`, `package.json`, `tsconfig.base.json`, `packages/ai/src/`, `…/models.ts` | **Biome 2.3** recommended, with `useConst`, `noNonNullAssertion` off; a GritQL plugin | 120, double, tabs (width 3) |
| vercel/workflow | `d9bcbf62d3` (2026-10-20) | `/`, `biome.json`, `package.json` | **Biome 2.4** recommended, with `noExcessiveCognitiveComplexity: warn`, `useImportType`, `noUnusedVariables`, organize imports | 80, single, es5 |
| google/adk-js | `df491a96e7` (2026-10-20) | `/`, `.prettierrc.js`, `eslint.config.js`, `package.json` | **ESLint + typescript-eslint recommended; Prettier** with organize-imports; `reportUnusedDisableDirectives: error`; `lint` and `format:check` scripts | 80, single, all |
| endojs/endo | `ebc7904d87` (2026-10-14) | `/`, `.prettierrc.json`, `eslint.config.js` | **ESLint** with the project's own strict plugin configs (`@endo/eslint-plugin`, jessie); **Prettier**; `.git-blame-ignore-revs` | 80 (default), single, all |
| restatedev/sdk-typescript | `b1080a1198` (2026-10-20) | `/`, `.prettierrc`, `eslint.config.js`, `tsconfig.base.json` | **ESLint, `recommendedTypeChecked` with `projectService`**, `no-console: error`, `restrict-template-expressions` tuned; generated sources ignored; **Prettier** | 80 (default), double (default), es5 |

- **The tally.**
  - ESLint with typescript-eslint and Prettier: 6 of 10 (OpenAI Agents, MCP SDK, Temporal, Google ADK, Endo, Restate). Two of those lint with the TypeScript checker (Temporal, Restate), and they are the only two of the ten that do.
  - oxlint and oxfmt: 2 (Vercel AI SDK, Cloudflare Agents).
  - Biome: 2 (Vercel Workflow, pi).
- **Print width.** It is 80 in 7 of 10, 120 in 2 (Temporal, pi) and 140 in 1 (MCP).
- **Quotes.** Single quotes in 7, double in 3.
- **Common ground.** Every configuration read keeps semicolons, and all but pi indent with spaces. Trailing commas vary (`all`, `es5`, or none in MCP and Cloudflare). Six configurations (OpenAI Agents, MCP, Temporal, Google ADK, Restate, Cloudflare) allow an unused binding only with a `_` prefix.
- **Generated sources are ignored by name** in five of the configurations: MCP's `spec.types.*`, Restate's `src/generated/**`, Cloudflare's `*.generated.ts`, Temporal's `*.generated.ts`, and pi's `models.generated.ts`.

### 2.1 Strictness of the TypeScript configuration

- **The exemplars.** Temporal's base sets `noUncheckedIndexedAccess`. Restate's sets `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride` and `isolatedModules`. pi's sets `strict`, `verbatimModuleSyntax` and `erasableSyntaxOnly`.
- **Heniochos is already at least as strict** (`tsconfig.base.json`). It sets `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax` and `isolatedModules`, so no compiler flag changes here.

### 2.2 What the source files show

Four files were read whole or in part: Temporal `retry-policy.ts` (105 lines), Vercel `convert-to-form-data.ts` (61), OpenAI `handoff.ts` (the first 400) and pi `models.ts` (the first 400).
- **Width.** No line exceeds 120 characters; the longest are 116 (Temporal), 92 (Vercel), 100 (OpenAI) and 118 (pi). Lines over 80 are 4–12% of each file.
- **Braces.** Every `if` and `for` body is braced, even a one-statement guard (`if (!retryPolicy) { return undefined; }` over three lines). There is one statement per line.
- **Grouping.** Blank lines separate the steps of a function (`convertToFormData`: options, accumulator, loop, return).
- **Names are whole words**, such as `retryPolicy`, `maximumInterval`, `formData`, `arrayKey`, `toolDescription` and `useArrayBrackets`. Single letters do not appear outside type parameters.
- **Comments.** Every exported declaration and member carries JSDoc that states what it is and its default (`@default 2`), sometimes with an `@example`. There are no requirement-id citations in code comments.
- **Errors** are thrown as a dedicated error class with a full sentence (`throw new ValueError('RetryPolicy.maximumInterval cannot be 0')`). Inputs are validated at the top of the function with early returns.
- **Module shape.** One concept per file (`retry-policy.ts` holds an interface and its two converters; `convert-to-form-data.ts` one function). Imports come first, grouped by origin, with `import type` for type-only imports.

## 3. The tool comparison

| factor | ESLint 10 + typescript-eslint 8 + Prettier 3 | Biome 2.6 | oxlint 1.9x + oxfmt 0.7x |
|---|---|---|---|
| exemplars | 6 of 10, including the two that lint with the TypeScript checker | 2 of 10 | 2 of 10 |
| type-aware rules | the full typed rule set, run on the repo's own TypeScript 6.0.3 checker: floating and misused promises, `await-thenable`, `switch-exhaustiveness-check`, `no-unnecessary-condition`, `no-deprecated`, `restrict-template-expressions` and more. `typescript-eslint@8.72.2` declares `typescript >=4.8.4 <6.1.0` | Biome does not run the TypeScript checker; any type-aware rule rests on its own inference | through `oxlint-tsgolint` (`oxlint@1.93.0` peer `oxlint-tsgolint >=7.0.2005`; latest 7.0.2007), which runs on the TypeScript 7 Go port, a different compiler major from the repo's 6.0.3 |
| baseline for existing code (not used: the operator ruled out a baseline) | ESLint's bulk suppressions (per file and rule counts), which fail when a count grows and report fixed ones until pruned | none in the configurations read | none in the configurations read |
| speed | slowest: about a type-check per package. Mitigated by per-package turbo tasks and caching under T37a's concurrency bound, and measured in the run | native, single process, no checker pass | native |
| installed packages | 93 new: 92 for ESLint, typescript-eslint and globals, plus 1 for Prettier (§ 4.2) | 2 installed (`@biomejs/biome` and the platform binary); 11 locked | 1 + the platform binary (19 optional platform packages), plus `oxlint-tsgolint` and its binaries for type-aware rules, and the same again for oxfmt |
| payload | JavaScript only; no install scripts; no native code | an 85 MB native binary per platform (`@biomejs/cli-darwin-arm64@2.6.6`, 3 files, 84,934,668 bytes) | native binaries |
| supply-chain policy | many small publishers (29 of 93 publish npm provenance; `eslint`, `@eslint/js`, `globals` and `prettier` do not, as `typescript` and `yaml` already do not) | one publisher, provenance on `@biomejs/biome`; each update is a native-payload change, which REQ-PLAT-215 re-reviews | one publisher with provenance; native payload, as Biome |
| maturity | ESLint 10.x; typescript-eslint 8.x; Prettier 3.x | 2.x | oxlint 1.x; **oxfmt 0.79.0 is pre-1.0** |
| licences | 92 of 93 permissive; `minimatch` is BlueOak-1.0.0 (§ 4.2) | `MIT OR Apache-2.0` (a branch choice under REQ-PLAT-202) | MIT |
| Node 24.22.2 and 26.13.0 | eslint `^20.19.0 \|\| ^22.13.0 \|\| >=24`; typescript-eslint `^18.18.0 \|\| ^20.9.0 \|\| >=21.1.0`; prettier `>=14` | `>=14.21.3` | oxlint `^20.19.0 \|\| >=22.12.0` |

**The choice is ESLint 10 with typescript-eslint 8 (type-checked) for the linter, and Prettier 3 for the formatter.** The reasons:
1. **It is what most of the respected exemplars use**, including the two that lint with the TypeScript checker.
2. **Type-aware correctness is the main value for this codebase.** Effects, ledger, kernel and authority are promise-heavy, and typescript-eslint checks them with the repo's own TypeScript 6.0.3 checker. Biome's inference and oxlint's Go-port checker would not.
3. **Superseded.** The first draft's third reason, ESLint's bulk suppressions, no longer applies: the operator ruled out a baseline. The ADR does not use it. In its place: ESLint runs small repo-local rules on the same engine with its own `RuleTester`. That is how the one-level ternary rule is built, with no new package (§ 6.7).
4. **The toolchain is plain JavaScript.** No native payload enters the build closure, and no install script runs.

**The cost** is 93 new build-only packages under the floor. The ESLint, typescript-eslint and globals closure brings 92; Prettier is 1 package, with its dependencies bundled inside it. That is more publishers to trust, and the dependency-policy machinery already covers them: the floor, licence classification, and T106's provenance and feed reads. The other cost is a slower lint, which per-package caching contains.

## 4. The dependencies

### 4.1 Direct root devDependencies

They are exact pins, build-only and never distributed (ADR-002). Publish times are the registry's `time` field.

| package | version | licence | published | npm provenance | why |
|---|---|---|---|---|---|
| `eslint` | 10.14.0 | MIT | 2026-10-30T14:12:27Z | no | the linter; `10.15.0` (2026-11-13) is inside the floor today |
| `@eslint/js` | 10.0.1 | MIT | 2026-02-06T22:34:56Z | no | `js.configs.recommended`; the newest 10.x (peer `eslint ^10.0.0`) |
| `typescript-eslint` | 8.72.2 | MIT | 2026-11-09T17:08:00Z | yes | the parser, plugin and shared configs; peer `typescript >=4.8.4 <6.1.0`, `eslint ^8.57.0 \|\| ^9.0.0 \|\| ^10.0.0`; `8.73.0` (2026-11-16) is inside the floor |
| `globals` | 17.14.0 | MIT | 2026-11-01T11:01:01Z | no | Node globals for the `.mjs` tooling (`no-undef`) |
| `prettier` | 3.9.10 | MIT | 2026-10-10T08:35:28Z | no | the formatter; 0 dependencies (9,959,033 bytes unpacked, 56 files). It is the settled last 3.9 release. `3.10.0` and `3.10.1` (2026-11-11 and -12) are a new minor one week old |

`eslint-config-prettier` is not needed: neither ESLint 10's `recommended` nor typescript-eslint 8's presets enable a layout rule. No ESLint plugin beyond typescript-eslint is added. Import order, `unicorn` and `import/no-cycle` are left out, because T8's graph gate already governs imports between packages.

### 4.2 The transitive closure, as resolved today

- **How it was resolved.** pnpm's `minimumReleaseAge` resolution was reproduced: the highest version satisfying each range and published by 2026-11-12T03:00Z (now minus 7 days), walked through `npm view`. Of 97 packages, 4 are already locked (`@types/estree@1.0.10`, `fdir@6.5.0`, `picomatch@4.0.7`, `tinyglobby@0.2.17`). **93 are new.**
- **Their licences.** MIT 68, Apache-2.0 12, ISC 5, BSD-2-Clause 6, BSD-3-Clause 1, and **BlueOak-1.0.0 1 (`minimatch@10.2.6`)**. 29 publish npm provenance. Every package supports Node 24 and 26.
- **The closure drifts with the install date.** At a cutoff of 2026-11-14T12:00Z (an install on 2026-11-21), `@eslint/config-array` resolves to 0.23.6 (published 2026-11-13T20:14Z, so past the floor from 2026-11-20T20:14Z), which pulls in `minimatch@11.0.8` and `@isaacs/nonrecursive-glob-match@1.1.0`, both BlueOak-1.0.0. So the operator's approval names the direct pins exactly and the closure by licence family. The T65a worker records the closure as resolved.
- **Held for a build-only review.** T16's classifier admits only the five reviewed permissive texts automatically. So these are expected to be held, to be confirmed by the classifier at the run:
  - `minimatch`, BlueOak-1.0.0, not in the policy's `texts`;
  - `prettier`, whose single LICENSE file appends its bundled dependencies' licences, as `vite` and `vitest` do (D-T16-7);
  - any package that ships no licence file.

| package@version | licence | published | provenance | role |
|---|---|---|---|---|
| `@cacheable/memory@2.2.0` | MIT | 2026-06-27 | yes | transitive |
| `@cacheable/utils@2.5.0` | MIT | 2026-06-27 | yes | transitive |
| `@eslint-community/eslint-utils@4.10.1` | MIT | 2026-07-22 | yes | transitive |
| `@eslint-community/regexpp@4.12.3` | MIT | 2026-11-08 | yes | transitive |
| `@eslint/config-array@0.23.5` | Apache-2.0 | 2026-04-08 | yes | transitive |
| `@eslint/config-helpers@0.7.0` | Apache-2.0 | 2026-07-21 | yes | transitive |
| `@eslint/core@1.2.1` | Apache-2.0 | 2026-04-08 | yes | transitive |
| `@eslint/js@10.0.1` | MIT | 2026-02-06 | no | direct |
| `@eslint/object-schema@3.0.5` | Apache-2.0 | 2026-04-08 | yes | transitive |
| `@eslint/plugin-kit@0.7.3` | Apache-2.0 | 2026-09-03 | yes | transitive |
| `@humanfs/core@0.19.2` | Apache-2.0 | 2026-04-17 | no | transitive |
| `@humanfs/node@0.16.8` | Apache-2.0 | 2026-04-17 | no | transitive |
| `@humanfs/types@0.15.0` | Apache-2.0 | 2024-09-09 | no | transitive |
| `@humanwhocodes/module-importer@1.0.1` | Apache-2.0 | 2022-08-18 | no | transitive |
| `@humanwhocodes/retry@0.4.3` | Apache-2.0 | 2025-05-07 | no | transitive |
| `@keyv/bigmap@1.3.1` | MIT | 2026-01-21 | no | transitive |
| `@keyv/serialize@1.1.1` | MIT | 2025-09-10 | no | transitive |
| `@types/esrecurse@4.3.1` | MIT | 2025-07-19 | no | transitive |
| `@types/estree@1.0.10` | MIT | 2026-10-29 | no | already locked |
| `@types/json-schema@7.0.15` | MIT | 2023-11-07 | no | transitive |
| `@typescript-eslint/eslint-plugin@8.72.2` | MIT | 2026-11-09 | yes | transitive |
| `@typescript-eslint/parser@8.72.2` | MIT | 2026-11-09 | yes | transitive |
| `@typescript-eslint/project-service@8.72.2` | MIT | 2026-11-09 | yes | transitive |
| `@typescript-eslint/scope-manager@8.72.2` | MIT | 2026-11-09 | yes | transitive |
| `@typescript-eslint/tsconfig-utils@8.72.2` | MIT | 2026-11-09 | yes | transitive |
| `@typescript-eslint/type-utils@8.72.2` | MIT | 2026-11-09 | yes | transitive |
| `@typescript-eslint/types@8.72.2` | MIT | 2026-11-09 | yes | transitive |
| `@typescript-eslint/typescript-estree@8.72.2` | MIT | 2026-11-09 | yes | transitive |
| `@typescript-eslint/utils@8.72.2` | MIT | 2026-11-09 | yes | transitive |
| `@typescript-eslint/visitor-keys@8.72.2` | MIT | 2026-11-09 | yes | transitive |
| `acorn@8.19.0` | MIT | 2026-10-05 | no | transitive |
| `acorn-jsx@5.3.2` | MIT | 2021-07-09 | no | transitive |
| `ajv@6.15.0` | MIT | 2026-04-23 | no | transitive |
| `balanced-match@4.0.4` | MIT | 2026-02-22 | no | transitive |
| `brace-expansion@5.0.13` | MIT | 2026-11-11 | no | transitive |
| `cacheable@2.5.0` | MIT | 2026-06-27 | yes | transitive |
| `cross-spawn@7.0.6` | MIT | 2024-11-18 | no | transitive |
| `debug@4.4.3` | MIT | 2025-09-13 | no | transitive |
| `deep-is@0.1.4` | MIT | 2021-09-04 | no | transitive |
| `escape-string-regexp@4.0.0` | MIT | 2020-04-23 | no | transitive |
| `eslint@10.14.0` | MIT | 2026-10-30 | no | direct |
| `eslint-scope@9.1.2` | BSD-2-Clause | 2026-03-06 | yes | transitive |
| `eslint-visitor-keys@5.0.1` | Apache-2.0 | 2026-02-20 | yes | transitive |
| `eslint-visitor-keys@3.4.3` | Apache-2.0 | 2023-08-11 | yes | transitive |
| `espree@11.2.0` | BSD-2-Clause | 2026-03-06 | yes | transitive |
| `esquery@1.7.0` | BSD-3-Clause | 2025-12-31 | no | transitive |
| `esrecurse@4.3.0` | BSD-2-Clause | 2020-08-31 | no | transitive |
| `estraverse@5.3.0` | BSD-2-Clause | 2021-10-25 | no | transitive |
| `esutils@2.0.3` | BSD-2-Clause | 2019-07-31 | no | transitive |
| `fast-deep-equal@3.1.3` | MIT | 2020-06-08 | no | transitive |
| `fast-json-stable-stringify@2.1.0` | MIT | 2019-12-14 | no | transitive |
| `fast-levenshtein@2.0.6` | MIT | 2016-12-27 | no | transitive |
| `fdir@6.5.0` | MIT | 2025-08-14 | no | already locked |
| `file-entry-cache@11.1.5` | MIT | 2026-06-27 | yes | transitive |
| `find-up@5.0.0` | MIT | 2020-08-11 | no | transitive |
| `flat-cache@6.1.23` | MIT | 2026-06-27 | yes | transitive |
| `flatted@3.4.4` | ISC | 2026-07-30 | no | transitive |
| `glob-parent@6.0.2` | ISC | 2021-09-29 | no | transitive |
| `globals@17.14.0` | MIT | 2026-11-01 | no | direct |
| `hashery@1.5.1` | MIT | 2026-03-21 | no | transitive |
| `hookified@1.15.1` | MIT | 2026-01-31 | no | transitive |
| `hookified@2.2.0` | MIT | 2026-04-26 | no | transitive |
| `ignore@5.3.2` | MIT | 2024-08-12 | no | transitive |
| `ignore@7.0.14` | MIT | 2026-10-23 | no | transitive |
| `imurmurhash@0.1.4` | MIT | 2013-08-24 | no | transitive |
| `is-extglob@2.1.1` | MIT | 2016-12-11 | no | transitive |
| `is-glob@4.0.3` | MIT | 2021-09-29 | no | transitive |
| `isexe@2.0.0` | ISC | 2017-03-23 | no | transitive |
| `json-schema-traverse@0.4.1` | MIT | 2018-06-10 | no | transitive |
| `json-stable-stringify-without-jsonify@1.0.1` | MIT | 2016-12-15 | no | transitive |
| `keyv@5.6.0` | MIT | 2026-01-21 | no | transitive |
| `levn@0.4.1` | MIT | 2020-04-04 | no | transitive |
| `locate-path@6.0.0` | MIT | 2020-08-10 | no | transitive |
| `minimatch@10.2.6` | **BlueOak-1.0.0** | 2026-07-27 | no | transitive |
| `ms@2.1.3` | MIT | 2020-12-08 | no | transitive |
| `natural-compare@1.4.0` | MIT | 2016-07-22 | no | transitive |
| `optionator@0.9.4` | MIT | 2024-04-26 | no | transitive |
| `p-limit@3.1.0` | MIT | 2020-11-25 | no | transitive |
| `p-locate@5.0.0` | MIT | 2020-08-10 | no | transitive |
| `path-exists@4.0.0` | MIT | 2019-04-04 | no | transitive |
| `path-key@3.1.1` | MIT | 2019-11-22 | no | transitive |
| `picomatch@4.0.7` | MIT | 2026-08-24 | no | already locked |
| `prelude-ls@1.2.1` | MIT | 2020-04-02 | no | transitive |
| `prettier@3.9.10` | MIT | 2026-10-10 | no | direct |
| `punycode@2.3.1` | MIT | 2023-10-30 | no | transitive |
| `qified@0.10.1` | MIT | 2026-04-24 | no | transitive |
| `semver@7.8.6` | ISC | 2026-11-02 | yes | transitive |
| `shebang-command@2.0.0` | MIT | 2019-09-06 | no | transitive |
| `shebang-regex@3.0.0` | MIT | 2019-04-27 | no | transitive |
| `tinyglobby@0.2.17` | MIT | 2026-05-30 | yes | already locked |
| `ts-api-utils@2.5.0` | MIT | 2026-03-19 | yes | transitive |
| `type-check@0.4.0` | MIT | 2020-04-03 | no | transitive |
| `typescript-eslint@8.72.2` | MIT | 2026-11-09 | yes | direct |
| `uri-js@4.4.1` | BSD-2-Clause | 2021-01-10 | no | transitive |
| `which@2.0.2` | ISC | 2019-11-18 | no | transitive |
| `word-wrap@1.2.5` | MIT | 2023-07-22 | no | transitive |
| `yocto-queue@0.1.0` | MIT | 2020-11-24 | no | transitive |

Peers: `typescript` (the root's 6.0.3 satisfies `>=4.8.4 <6.1.0`) and `eslint`, both present. `jiti` is an optional peer of `eslint`, and is not needed for a `.mjs` config.

## 5. Design notes behind the contracts

### 5.1 Formatter settings

`.prettierrc.json` holds `{ "printWidth": 100 }`; every other option is Prettier's default. The operator chose the width ("100 (Recommended)", 2026-11-19).
- **The width is 100, not 80.**
  - The repo's prose comments already wrap at about 100 columns (§ 1.2).
  - Its type references are long (`RunHeader["grantsBound"]`, `EffectPreparation["precondition"]`) inside factory bodies nested 4–6 deep.
  - 100 is inside the exemplars' range (80–140).
- **The defaults** are double quotes, semicolons, trailing commas `all`, arrow parentheses `always`, 2-space indentation and `lf`. They match the repo as it is, so strings, quotes and imports do not churn. Keeping double quotes also keeps `packages/compose/test/secret-ref.test.ts:40`'s `'"credential_value"'` substring true.
- **Scope.** Only `.ts`, `.mts`, `.cts`, `.mjs`, `.cjs` and `.js` under `packages/`, `tooling/` and `examples/`, plus the root config modules. JSON, Markdown, YAML and CSV are left alone:
  - the JSON in this repo is generated or recorded data with its own writers and pins;
  - the Markdown is build records (append-only) and package docs, which the glossary lint and README pins govern.

### 5.2 The rule set

§ 6.3 gives the reasons for each change from the first draft. The first draft's `strictTypeChecked` base and structural limits were sized for a baseline, and with "Fix all" they become a redesign of every core factory.

| rule | setting | evidence |
|---|---|---|
| `@eslint/js` `recommended` + typescript-eslint `recommendedTypeChecked` + `stylisticTypeChecked`, typed through `projectService` | — | Restate's base (`recommendedTypeChecked`, § 2), plus the stylistic set; no exemplar uses `strictTypeChecked` |
| `disableTypeChecked` for `.mjs`, `tooling/` (outside the package template), `examples/` and the root config modules | — | none of these has a tsconfig project |
| added from `strictTypeChecked`: `no-non-null-assertion` (`packages/*/src`), `no-deprecated` (`packages/*/src`), `use-unknown-in-catch-callback-variable` | error | 52, 2 and 0 estimated findings (§ 6.2) |
| `@typescript-eslint/switch-exhaustiveness-check`, with a union's `default` counted as exhaustive | error | the closed vocabularies; 1 estimated finding |
| `curly` `all` | error | 90% of src `if`s are braceless one-liners (§ 1.3); every exemplar file read braces each branch; autofix |
| `eqeqeq` `always`, null ignored | error | Temporal; the repo uses `== null`; 0 other findings |
| `heniochos/no-deep-ternary`, a repo-local rule (§ 6.7): one nested ternary allowed, any deeper nesting reported. Core `no-nested-ternary` stays off | error | the operator's "Allow one level" (answer 7); 58 nodes in 45 chains nest deeper (§ 6.2), against 278 nested at any depth |
| `max-depth` 4 | error | 8 estimated functions; cheap to fix |
| `one-var` `never`, `prefer-const`, `object-shorthand`, `prefer-template`, `no-else-return` (no `else if`), `no-lonely-if`, `no-unneeded-ternary`, `arrow-body-style` `as-needed` | error | autofixable density fixes |
| `no-console` (`packages/*/src`) | error | REQ-DX-134; 0 sites |
| `@typescript-eslint/no-unused-vars`, `^_` for arguments, variables and caught errors, with `reportUsedIgnorePattern: true` | error | 6 of the 10 configurations (§ 2); the last option makes `_` mean unused (review-2 finding 16) |
| `@typescript-eslint/return-await` `error-handling-correctness-only` (in the correctness class) | error | a promise returned unawaited inside `try` escapes its `catch` (review-2 finding 10) |
| `@typescript-eslint/consistent-type-imports` (inline fix style) and `no-import-type-side-effects` | error | `verbatimModuleSyntax`; mixed import styles (§ 1.7) |
| `@typescript-eslint/naming-convention`: camelCase by default; UPPER_CASE or PascalCase for `const`; PascalCase types; a leading `_` only on unused bindings; a leading `$` allowed (`$id`); properties unchecked | error | § 1.5; REQ-DX-132; 130 `$id` bindings would otherwise be flagged |
| `@typescript-eslint/prefer-nullish-coalescing` with `ignorePrimitives: true` | error | flags only an object-typed left side, where `??` and `\|\|` agree: 13 sites. A primitive left side (8) keeps `\|\|`, because `''`, `0` and `false` fall back today |
| `@typescript-eslint/consistent-type-definitions` | **off** | 731 interfaces against 77 object aliases; a conversion changes assignability and the API reports |
| `@typescript-eslint/non-nullable-type-assertion-style` | **off** | its fix writes the `!` that `no-non-null-assertion` forbids |
| `@typescript-eslint/require-await` | **off** | 418 estimated sites (84 src, 334 tests). Its fix drops `async`, which turns a rejection into a synchronous throw, a behaviour change; async seams return promises by contract (REQ-DX-129) |
| `@typescript-eslint/no-deprecated` in tests | **off** | 27 of 29 sites are tests that exercise deprecated surfaces on purpose (the deprecation registry, REQ-DX-163) |
| rules whose fix rewrites a public type (`no-inferrable-types` on an exported `const`, `array-type`, `consistent-indexed-object-style`, `no-unnecessary-type-arguments`, `prefer-function-type`) | configured or limited to unexported code | the API reports must not change (§ 1.8); 6 `Array<`/`ReadonlyArray<` and 2 index signatures exist in src (§ 1.7) |
| `linterOptions.reportUnusedDisableDirectives` and `reportUnusedInlineConfigs` | error | Google ADK |

Rules considered and left out of the gate, to the style guide:
- **`complexity`, `max-lines-per-function`, `max-lines`, `max-params`.** The operator answered "Style guide only" (answer 5). They would require redesigning about 120 functions, including every large ADR-015 factory (§ 6.2), with behaviour risk in core runtime code. None of the ten exemplar configurations enforces function or file length. Vercel's preset turns `complexity` off; Vercel Workflow only warns on cognitive complexity.
- **`explicit-module-boundary-types`.** 74 sites. Adding an annotation can change a report's declaration text. The API reports already record every public signature.
- **`no-unnecessary-condition`** (strict only). About 360 sites, mostly `?.` on non-nullable types. Removing a defensive check on data from an untrusted source changes behaviour on malformed input.
- **`restrict-template-expressions` and `restrict-plus-operands`** keep `recommendedTypeChecked`'s permissive defaults. The strict options would flag about 120 boolean or nullish template spans, which print as intended.
- **`id-length`.** It cannot tell a one-line lambda from a 400-line scope. Naming stays with the guide and review.
- **`max-len` and the other deprecated layout rules.** Prettier owns layout.
- **`unicorn`, `import` and `simple-import-sort`.** They are more packages, and T8 governs imports between packages. § 6.7 covers unicorn's `no-nested-ternary` in particular.
- **`@typescript-eslint/consistent-type-exports`.** Under `isolatedModules` and `verbatimModuleSyntax`, the compiler already requires `export type` for a type-only re-export.

### 5.3 What is excluded, and why

- **`packages/contracts/src/generated/**`** is excluded from both tools. Its generators (`tooling/schema/pipeline.mjs`, `tooling/registry/generate.mjs`) stay as they are. If they emitted formatted output, the dependency-free generation path would depend on a formatter version, and every Prettier update would regenerate committed sources. Their drift gates already hold them byte-exact.
- **`packages/contracts/src/standard-schema.ts`** is vendored unchanged and digest-pinned. It is excluded from both tools.
- **`spikes/**`** is throwaway and not a workspace member (REQ-SCOPE-106).
- **`docs/**`** holds program and build records, with code files among them (`docs/planning/tools/*.mjs`, research artifacts). They are frozen or coordinator-owned, not build code.
- **Also excluded:** `**/dist/**`, `.toolchain/`, the package-manager stores and caches, `.turbo/`, and `packages/contracts/test/fixtures/api-leaky.d.ts`, a deliberately leaky API-report fixture (lint only).

### 5.4 Size of the change

- **Mechanical.**
  - Prettier: about 23,800 hand-written lines over 100 characters at 4352c97 (§ 6.1). Rewrapped, they become about 90,000 lines, on an estimate of one output line per 45 characters.
  - The `curly` autofix: about 5,700 braceless bodies, at about +2 lines each.
  - Total: the code grows from about 97,000 to about 175,000 lines, all reproducible from the parent commits.
- **Authored in T65a:** about 600 lines of code and configuration, and about 340 of documentation and ADRs.
- **The lint fixes** in T65b and T65c: about 640 findings, about 1,200–1,300 changed lines per ticket (§ 6.4).
- **Later tickets.** Formatted code is about 1.8× as many lines, and the operator's ruling reads later size budgets at up to 1.75×.

### 5.5 Where enforcement lives

- **Not LV-11.** Its registry entries map to requirement or decision ids, and the style gate has neither.
- **Not git hooks.** Lifecycle scripts are off (`ignoreScripts: true`, SD-174), and a `core.hooksPath` would be shared by every worktree of the repo.
- **Not hosted CI** (operating rule 3).
- **What enforces it:**
  - the root scripts;
  - the final gate of each ticket: `format:check` from T65a, `lint` over T65b's packages in T65b, and over the whole tree from T65c;
  - the coordinator's `boundary.sh` before `push-ticket.mjs` opens the PR. It runs both commands. It also checks that the config files are unchanged unless the contract names the change, that the guard covers every tracked code file, and prints the disable and `prettier-ignore` comment counts, which must be justified in the PR when they grow (ruling 1, rule 6);
  - AGENTS.md, CONTRIBUTING.md and the style guide;
  - a tooling guard.

## 6. Revision 1: the tree at 4352c97, and the lint findings T65b and T65c must fix

### 6.1 What T65 changed

- **Scope.** T65 (`4e7cb69`, `fc2347a`, `4352c97`) changed 38 files.
  - The largest code changes are `packages/kernel/src/kernel.ts` (now 1,029 lines, 277 over 100 characters) and a new `packages/kernel/test/control.test.ts` (514 lines).
  - The generated `types.ts` and `registry.ts` were regenerated.
- **Line length** at 4352c97, in non-blank lines over 100 and 160 characters:
  - `packages/*/src`: 23.2% and 6.4%;
  - `packages/*/test`: 29.4% and 8.4%;
  - `tooling/` (non-test): 22.2% and 4.9%;
  - `tooling/test`: 32.0% and 9.3%.
  - The longest line is still `packages/effects/src/replay.ts:42` (904).
  - 766 code files hold 97,152 lines, 23,837 of them over 100.
- **Density.** In src, 2,929 of 3,260 `if` statements are braceless. 44 functions exceed 80 lines. The longest is now `createKernel` (`packages/kernel/src/kernel.ts:276`), 754 lines. 3,023 of 14,213 bindings have one or two characters.

### 6.2 The estimated findings after the autofixes

- **The method.** These are estimates, not ESLint output.
  - One TypeScript 6.0.3 program ran over the 586 TypeScript files of `packages/*/{src,test}` and the template, extracted with `git archive 4352c97`. `@heniochos/*` imports were mapped to the extracted sources, and external packages were resolved read-only from the build worktree's installed `node_modules`. It reported no type errors, so the type information is complete.
  - A walk of the AST and the checker then approximated each rule. A second program (`allowJs`, `checkJs`) covered the 148 `.mjs` files for unused bindings.
  - Function and file heights after formatting were estimated per line: a line of 100 characters or fewer stays one line, a longer one becomes one line per 45 characters, and `curly` adds 2 lines per braceless body.
  - Revision 2 re-counted only the ternaries, with a syntactic walk of the same tree: a ternary is "nested deeper" when its parent ternary is itself nested in a ternary, with parentheses ignored.
- **The authority is T65a's census.** It is ESLint's own JSON output after the autofix commit. The coordinator sizes T65b and T65c from it.

| rule (revised set, § 5.2) | src | pkg tests | tooling and examples |
|---|---:|---:|---:|
| `heniochos/no-deep-ternary`: nodes nested deeper than one level (45 chains) | 34 | 10 | 14 |
| `no-unsafe-*` (member access 104, return 35, argument 30, assignment 19, call 6) | 101 | 93 | — (untyped) |
| `no-non-null-assertion` (src) | 52 | — | — |
| `unbound-method` | 11 | 27 | — |
| `ban-ts-comment` (`@ts-expect-error` without a description) | 0 | 17 | — |
| `no-empty-function` | 4 | 15 | — |
| `prefer-nullish-coalescing` (object left) | 13 | 0 | — |
| `no-unused-vars` | 4 | 8 | 3 |
| `max-depth` | 6 | 2 | — |
| `no-control-regex` (control characters are the subject; a justified disable each) | 5 | 0 | — |
| `no-unused-expressions` | 2 | 1 | — |
| `no-deprecated` (src) | 2 | — | — |
| correctness (`no-floating-promises`, `no-misused-promises`, `await-thenable`, `switch-exhaustiveness-check`, `use-unknown-in-catch-callback-variable`) | 2 | 1 | — |
| `no-explicit-any`, `preserve-caught-error`, `restrict-template-expressions` (any) | 3 | 1 | — |
| **total** | **about 239** | **about 175** | **about 17** |

- **Ternaries.** Nesting at any depth is 278 nodes. One level is now allowed, which leaves 58 nodes in 45 chains:
  - `tooling/`: 14 in 10;
  - `ledger` src: 10 in 5;
  - `authority`: 5 in src and 3 in tests;
  - `kernel` src: 4;
  - `sandbox`: 3 in src and 2 in tests;
  - 1 or 2 in each of 13 other places.
- **Left out of the gate** (§ 5.2), with estimates at 4352c97:
  - `require-await`: 84 src and 334 tests;
  - `no-unnecessary-condition`: about 360;
  - `complexity` over 20: 118 src and 6 tests;
  - `max-lines-per-function` over 80 formatted lines: about 119 src functions. The largest are `createEffectGate` (about 1,280 formatted lines), `createKernel`'s `loop` (about 1,240) and `createApprovalContinuation` (about 900);
  - `explicit-module-boundary-types`: 74;
  - `max-params` over 4: 41 internal, and 13 exported or methods;
  - `max-lines` over 500 formatted code lines: about 27 src files;
  - the strict `restrict-template-expressions` options: about 120.
- **Not estimated.** `@typescript-eslint/return-await`, newly added to the correctness class. T65a's census counts it.

### 6.3 What changed from the first draft's rule set, and why

The operator ruled out a baseline ("Fix all in T65a"; "No baseline at all … probably means splitting it into two or three tickets"). The rule set therefore has to be one whose findings can be fixed without changing behaviour, in two or three runs. The first draft's set does not meet that:
- **Structural limits.** `complexity`, `max-lines-per-function`, `max-lines` and `max-params` flag about 120 functions, including the largest ADR-015 factories. Meeting them means redesigning `createEffectGate`, `createKernel`, `openCustody`, `createApprovalContinuation` and the ledger and broker factories: an estimated 10,000 or more changed lines in the core runtime. It also means changing 13 exported signatures, which is an API change.
- **`strictTypeChecked`.**
  - Its `no-unnecessary-condition` (about 360 sites) would remove defensive checks on data from untrusted sources.
  - Its strict `restrict-template-expressions` and `restrict-plus-operands` options flag spans that print as intended.
  - No exemplar uses it. The base becomes `recommendedTypeChecked`, Restate's, plus `stylisticTypeChecked` and three named strict rules.
- **`require-await`** (in `recommendedTypeChecked`). It is off, for the behaviour reason in § 5.2.
- **`explicit-module-boundary-types`** is dropped, for the API-report reason in § 5.2.

**The operator's decisions.**
- **The structural limits:** "Style guide only" (answer 5, 2026-11-19). They are written guidance for new code, and no existing function is refactored.
- **Ternaries:** "Allow one level" (answer 7). One nested ternary is allowed; deeper nesting is banned.
- **The rest** of this section is the drafter's, from the counts, and reviewed in round 2.

### 6.4 The split by package group

Lint findings are per file, and no fix changes a type or an API, so packages are the weakest seam.
- **The method.** The `no-unsafe-*` estimate for each member adds its share of the 30 `no-unsafe-argument` sites, in proportion. The "others" are `ban-ts-comment`, `no-empty-function`, unused bindings and the rest of the table above, which the estimate did not split by member.
- **The weights** are changed lines estimated per finding: 9 per banned ternary chain (review-2 finding 5), 15 per `max-depth` site, 3 per non-null assertion, and 2 for most others.
- **The cap** per ticket is about 1,200 changed lines or about 250 findings (review-2 finding 5). Each ticket commits once per member, so a run can stop cleanly after any member.

| ticket | members | estimated findings | estimated changed lines |
|---|---|---:|---:|
| T65b (66b) | `contracts`, `authority`, `sandbox`, `egress`, `model` | about 210: about 78 `no-unsafe-*`, 50 non-null assertions, 18 banned ternaries in 18 chains, 15 `unbound-method`, about 5 nullish, 4 `max-depth`, 2 `no-deprecated`, and about 37 others | about 650 |
| T65c (66c) | `testkit`, `ledger`, `kernel`, `effects`, `model-aisdk`, `tools`, `compose`, `context`, `instructions`, `budget`, `keystore`, `documents-yaml`, `tooling/package-template`, `tooling/`, `examples/` | about 220: about 116 `no-unsafe-*`, 40 banned ternaries in 27 chains, 23 `unbound-method`, about 9 nullish, 4 `max-depth`, 2 non-null assertions, and about 27 others | about 660 |

- **Why `model` and `testkit` swapped.** Revision 1 put `model` in T65c and `testkit` in T65b. Moving `testkit` (about 77 findings) to T65c, and `model` (about 30) to T65b, keeps both tickets under about 250 findings.
- **No T65d.** About 430 findings and about 1,310 changed lines exceed one ticket's cap, and fit two with headroom. A T65d is needed only through `coordinator-changes.md` § 2.3, if the census exceeds a cap.
- **The correctness class** is estimated at 3. Ruling 1 rule 4 applies if the census counts more than 60.

### 6.5 The two reference loops (200 lines)

The bound is ruling 1, rule 1, as amended by the operator's "Raise the bound to 200" (answer 6).
- **`packages/testkit/src/loop.ts`.** Its implementation span, as `packages/testkit/test/loop.test.ts:33–39` measures it, is 94 lines at 4352c97. 27 of those lines exceed 100 characters, and 4 bodies are braceless. The estimated formatted span is about 190, ±30, against the 200 bound, so a breach is still possible. T65a's dry run measures it before the reformat.
- **`packages/budget/test/hand-loop.ts`** (`packages/budget/test/guard.test.ts:119–123` counts its whole file) is 70 lines. 12 exceed 100 characters. It is estimated at about 100–115 formatted lines.

### 6.6 More layout-sensitive pins, verified at 4352c97 (review finding 1)

| pin | where it is held | why the reformat breaks it |
|---|---|---|
| `}, WHOLE_TREE_TIMEOUT_MS);` (`tooling/test/api-report.test.mjs:97`), `it("passes over the real tree, whose baseline` (`tooling/test/census.test.mjs:64–68`), `}, HEAVY);` before "fails an example" (`tooling/test/examples.test.mjs:112–114`), and the one-line `afterAll` (`tooling/test/helpers.mjs:8`) | T60a's guard: `mutate` in `tooling/test/whole-tree.test.mjs:132–138` requires each anchor exactly once, and the mutation cases at `:171–182` use it | Prettier keeps a test call's `}, X);` layout only when X is a numeric literal; an identifier bound moves to its own line |
| `/^import .* from "([^"]+)";$/gmu` over `packages/authority/src/mediator.ts` | `packages/authority/test/mediator.test.ts:121` | `mediator.ts:23–24` are 151 and 257 characters long, and wrap into multi-line imports |
| `fork(new URL("../child/broker-child.mjs", import.meta.url), [], { env: {}, execArgv: []` | `packages/egress/test/sidecar.test.ts:79` | `packages/egress/src/client.ts:294` is 180 characters long |
| `refusal\("([a-z_]+)"` over five `contracts` modules | `packages/contracts/test/accounting-placement.test.ts:63` | calls wider than 100 wrap after `refusal(`. For example, `packages/contracts/src/arithmetic.ts:62` is 122 characters |
| `'spawn(SANDBOX_EXEC, ["-p", run.profile, "--", ...run.argv]'` | `packages/sandbox/test/macos/static.test.ts:59` | `packages/sandbox/src/macos/spawn.ts:49` is 182 characters long; marginal, because Prettier may keep the call head together |

### 6.7 The one-level ternary rule: a repo-local rule, not a plugin

The operator chose "Allow one level" (answer 7): "Permit a single nested ternary that the formatter lays out on separate lines, and ban deeper nesting." Core ESLint's `no-nested-ternary` bans all nesting, so a different rule is needed. There were two candidates.

| | `eslint-plugin-unicorn`'s `no-nested-ternary` | a repo-local rule in `tooling/eslint/` |
|---|---|---|
| semantics | one level allowed, but **only when the nested ternary is wrapped in parentheses** (its docs, read 2026-11-19 through `gh api repos/sindresorhus/eslint-plugin-unicorn/contents/docs/rules/no-nested-ternary.md`) | the operator's answer 7: one level allowed, deeper nesting reported, whatever layout Prettier gives it |
| fit with Prettier | `eslint-config-prettier` turns `unicorn/no-nested-ternary` off (`index.js:253`, read 2026-11-19 through `gh api repos/prettier/eslint-config-prettier/contents/index.js`). The rule's parentheses conflict with Prettier's output | no conflict: the rule checks nesting, not parentheses or layout |
| packages | `eslint-plugin-unicorn` 80.0.0 (MIT) has 21 direct dependencies, among them `browserslist`, `core-js-compat`, `parse5` and `@eslint/css-tree` (`npm view`, 2026-11-19), each with its own closure, all joining checkpoint L's list | none |
| tests | the plugin's own | ESLint's `RuleTester`, run under vitest in `tooling/test/` |

**The choice is the repo-local rule.**
- **Its id** is `heniochos/no-deep-ternary`, exported from `tooling/eslint/plugin.mjs` and registered in `eslint.config.mjs` under the plugin name `heniochos`.
- **It reports** a `ConditionalExpression` whose parent ternary, with parentheses ignored, holds it as its test or a branch, and is itself held in the same way by a grandparent ternary.
- **It adds** about 30 lines of rule and about 70 lines of tests, with no new package.
- **Wrappers.** `as`, `satisfies` and the non-null `!` count like parentheses. `TSConditionalType` is out of scope.
- **A ternary inside another expression** inside a ternary (a call argument, for example) is not nesting, as for core `no-nested-ternary`.

**Layout.** Answer 7's option text said the formatter lays the allowed level out on separate lines. Prettier 3.9.10's default printer groups only the outermost ternary (`src/language-js/print/ternary-old.js`, read through `gh api` at tag 3.9.10). So Prettier breaks the allowed level onto separate lines only when the chain exceeds 100 columns. The operator then chose "Accept Prettier's default (Recommended)" (answer 9, received 2026-11-19T05:49:55.303Z): no `experimentalTernaries`, and no single-line check in the rule.
