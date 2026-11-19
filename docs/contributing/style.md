# Code style

**Mode:** living. This guide is the written half of the style gate. The tools enforce the mechanical
half, and review holds the rest. The toolchain and its rule set are recorded in ADR-226.

## Tools

| tool | what it does | command |
|---|---|---|
| Prettier 3.9.10 | formats every code file at a width of 100 | `pnpm format`, `pnpm format:check` |
| ESLint 10.14.0 with typescript-eslint 8.72.2 | lints with the TypeScript checker in the workspace members, and without it in tooling, examples and the `.mjs` modules | `pnpm lint`, `pnpm lint:fix` |

- **Where the configuration lives.** It is `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore` and `.editorconfig` at the root, and `tooling/eslint/` for the repository's own rule. No other ESLint or Prettier configuration file may exist anywhere in the tree, and `tooling/test/style-gate.test.mjs` fails if one does.
- **What is formatted.** Code only: `.ts`, `.mts`, `.cts`, `.mjs`, `.cjs` and `.js` under `packages/`, `tooling/` and `examples/`, and the root config modules. JSON, Markdown, YAML and CSV are never formatted.
- **What neither tool reads.** The generated sources in `packages/contracts/src/generated/`, the vendored `packages/contracts/src/standard-schema.ts`, `docs/` and `spikes/`.
- **Fixing a finding.** Run `pnpm format`, then `pnpm lint:fix; pnpm format`. `lint:fix` exits non-zero while a finding it cannot fix remains. Fix the rest in the code, as the sections below describe.
- **Before a commit.** `pnpm format:check` and `pnpm lint` pass before every commit that changes code, and before any pull request. `pnpm lint` covers the whole tree: every package, the tooling and the examples. From T66 on, both are part of every ticket's final gate and of the coordinator's boundary.

### The rule set in brief

- **Presets.** ESLint's `recommended`, and typescript-eslint's `recommendedTypeChecked` and `stylisticTypeChecked`. Files outside the members' tsconfig projects drop the typed rules.
- **Added.** Braces always (`curly`), `eqeqeq`, a nesting depth of 4, one declaration per statement, `prefer-const`, object shorthand, template strings, no `else` after a `return`, `_` for unused bindings, inline `type` imports, `??` for object values, the naming convention, and `heniochos/no-deep-ternary`.
- **In product source only.** No `console`, no non-null `!`, and no deprecated API.
- **The correctness class.** Async and error handling: floating and misused promises, `await` of a non-promise, throwing a non-error, `return await` inside `try`, exhaustive `switch`, and a lost `cause`. These are errors everywhere, and no directive may disable one.
- **Off, each for a reason ADR-226 records.** `consistent-type-definitions`, `non-nullable-type-assertion-style`, `require-await`, `no-unnecessary-type-assertion` and `consistent-indexed-object-style`. Each one's fix would change behaviour, break the build or rewrite public declarations.

### Exceptions

- **ESLint directives.** The only one allowed is a line comment of the form `// eslint-disable-next-line <rule> -- <reason>`.
  - It never names a rule of the correctness class: async and error handling, such as `no-floating-promises`, `no-misused-promises`, `return-await` or `preserve-caught-error`.
  - It is never inline rule configuration, a block disable, or a file-wide disable.
  - List each one in the pull request body under `## Lint and format exceptions`.
- **`// prettier-ignore`** is allowed only above an aligned table, with its reason on the same line. List it in the same section.
- **No bulk suppressions.** ESLint's suppression flags are never used, and no `eslint-suppressions.json` is committed.

### Changing the configuration

- **Loosening the standard needs the operator's own answer**, recorded in GATE DECISIONS. Loosening means a rule turned off or downgraded, a new ignore or override, or a width change.
- **Tightening needs a ticket contract that names it.**
- The coordinator's boundary enforces both, and the guard fails on a configuration file anywhere but the root.

## Layout

- The width is 100. Comments wrap at 100 too.
- One statement per line. A braced body always, even for a one-statement guard.
- A blank line between the steps of a function: its inputs, its work, its result.
- No dense one-liners. Name an intermediate value rather than nesting a call three deep. Turn a long condition into a named predicate (`const isExpired = …`).
- Data tables have one entry per line. Long prose belongs in a doc, not a string or a comment.

For example, a dense guard

```ts
if (!grant || grant.mode !== "permit" || (grant.expiresAt && Date.parse(grant.expiresAt) <= now)) return deny("expired");
```

reads better as a named predicate and a braced guard:

```ts
const isExpired = grant?.expiresAt !== undefined && Date.parse(grant.expiresAt) <= now;
if (grant?.mode !== "permit" || isExpired) {
  return deny("expired");
}
```

## Functions

These are targets for review, not lint rules (the operator's "Style guide only").

- Aim for 40 lines, and no more than 80.
- Keep cyclomatic complexity at 20 or less, and nesting at a depth of 4 or less.
- Take at most four parameters, then an options object (REQ-DX-128).
- Put guard clauses first, and return early.
- Nest one ternary at most. A deeper choice is an `if`, a `switch` or a lookup table. ESLint enforces this one (`heniochos/no-deep-ternary`). Prettier breaks the allowed level onto separate lines only when the chain exceeds 100 columns; a shorter one stays on one line (the operator's "Accept Prettier's default").

## Factories and modules

- An ADR-015 `createX(config, deps)` body wires small named functions. Logic that needs no closure state is a module-level function.
- One concept per file, aiming at 500 code lines or fewer. Named exports only.
- No import-time effects (REQ-DX-120).
- Group imports by origin: `node:`, external packages, `` `@heniochos/<part>` ``, then relative paths. Import types with `import type`.

## Naming

- Use whole words. A single letter is for an index, a coordinate or a one-line lambda, and even there the noun reads better: `(record) => record.id`. No one-letter helpers.
- Booleans read `is`, `has` or `can`. Functions are verbs.
- Frozen module tables are UPPER_SNAKE_CASE. Types are PascalCase.
- Record field names are lower camelCase, and `_` is reserved for third-party extensions (REQ-DX-132). A leading `_` on a binding means it is unused, and ESLint reports a used one.
- The glossary's terms apply (`pnpm lint:glossary`).

## Types

- `readonly` by default.
- An interface for an object shape; a type alias for a union or a mapped type.
- `unknown` at a trust boundary, then narrowing. No `any`.
- No non-null `!` outside tests.
- `as` only at a validated boundary, with a comment saying what was checked.
- Explicit return types on exports.
- A discriminated union is consumed with an exhaustive `switch`.

## Errors and async

- Throw `HeniochosError` with a `<part>/<code>` code (REQ-DX-127). Return an expected failure as an outcome value (REQ-DX-126).
- A `catch` that drops its error says why.
- Every promise is awaited, returned, or `void`ed with a comment giving the reason.
- A `signal` goes in the trailing options object.

## Comments

- JSDoc on every export, saying what it is, why it exists, and its defaults and units.
- An inline comment says why, not what.
- At most one requirement or ADR citation per comment. Long provenance belongs in an ADR or a run ledger.
- Cite symbols, never line numbers: a reformat moves lines.
- No commented-out code.

## Tests

- The same rules apply, except the size targets and the non-null assertion.
- Titles are sentences. Cases are table-driven where they share a shape.
- Never assert the layout of source text. Read the syntax tree, or read the text with whitespace and trailing commas ignored, so a reformat cannot pass or fail the test.

## Exemplars

The tools and the conventions above follow the configurations and source of these public TypeScript projects, read at their October 2026 heads: the Temporal TypeScript SDK and the Restate TypeScript SDK (ESLint with the TypeScript checker, and Prettier), the OpenAI Agents SDK for JavaScript, the Model Context Protocol TypeScript SDK, Google's Agent Development Kit for JavaScript, and Endo (ESLint and Prettier), the Vercel AI SDK and Cloudflare Agents (oxlint and oxfmt), and Vercel Workflow and pi (Biome).
