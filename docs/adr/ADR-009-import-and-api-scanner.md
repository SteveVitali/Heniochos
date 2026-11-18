# ADR-009: The static import and API scanner over package-graph.csv

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T1
- **Requirement ids:** REQ-PLAT-101, REQ-PLAT-232, REQ-SCOPE-106 (shared decision SD-003)
- **Spec:** §13.1 (REQ-PLAT-101); §13.2 (REQ-PLAT-232); §13.7 (REQ-SCOPE-106); §2.4 invariant 4

## Context

One scanner reads `package-graph.csv` and carries the import rules. T8 adds the graph rules (R0–R9) on it, and T4 and T26 reuse it.

## Decision

- **Extraction** (`tooling/scan/imports.mjs`). The TypeScript 6 parser, with no type checking, extracts every module reference (import and export declarations, `import x = require()`, dynamic `import()`, `require()`, `import("x")` types) and every runtime-specific API use (`Bun` or `Deno` as a value, `globalThis.Bun`, `globalThis["Deno"]`). Member names such as `x.Bun` or `{ Bun: 1 }` are not uses. Positions are 1-based.
- **REQ-PLAT-101** (`checkCoreImports`). It runs over each workspace member whose `<scope>/<package>` is a `kind=core` graph row, on `src/` without tests. It fails a runtime-specific API, a non-literal specifier, a relative import that leaves the package, a `node:` name that is not a built-in, a built-in without `node:`, a scheme or path specifier, a first-party name with no graph row, and, for core parts other than compositions (§2.4 invariant 4), a third-party package absent from the row's `third_party_runtime`. That column is parsed into npm names; descriptive entries are not names. Satellites are not scanned: they are the optional adapter packages that may use runtime-specific features. Edges between first-party packages are T8's.
- **REQ-SCOPE-106 / REQ-PLAT-232** (`checkSpikes`). It fails a workspace glob reaching `spikes/`, a member under `spikes/`, any import in members, tooling or root configs that resolves into `spikes/` or names a spike package (any `package.json` name under `spikes/`, or `@spike/*`), a build config (`package.json`, `tsconfig*.json`, `turbo.json`) whose dependency or path values reach `spikes/` (`exclude` aside), a packed tarball entry with a `spikes` segment, and any `git status` change under `spikes/`, which keeps the measurement evidence as committed. It never writes there.

## Consequences

The clean tree passes both rules. A part whose name has no graph row escapes PLAT-101 until T8 requires every `packages/*` member to be a row.

## Alternatives considered

- A hand-written lexer: regex-versus-division ambiguity made it fragile.
- `es-module-lexer`: JavaScript only, with no `require()`.
- Scanning compiled `dist/`: it loses type-only imports and source locations.

## Revisit trigger

T8 lands the graph gate, or a core part needs a runtime-specific adapter inside a core package.
