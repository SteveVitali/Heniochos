# ADR-047: The AdoptionGraph gate and `checkIsolation` enforce R0–R8 and the package rules against `package-graph.csv`

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T8
- **Requirement ids:** REQ-PLAT-410, REQ-ARCH-112, REQ-ARCH-916, REQ-DX-100, REQ-DX-101, REQ-DX-102, REQ-DX-103, REQ-DX-104, REQ-DX-105, REQ-DX-106, REQ-DX-109, REQ-DX-120, REQ-DX-121, REQ-DX-162, REQ-SCOPE-302 (SD-045)
- **Spec:** §2.4 (the normative graph and AdoptionGraph invariants 1–8), §2.2 (the 40-part map; Amendment 1's `deployment`), §12.6, §4.4; U1 Part U1-A (P1–P10, R0–R9 at U1:319–328); L7 §5.1 (`checkIsolation(builtManifest, entryGraphs, resolvedInstall)`)

## Context

The spec makes `package-graph.csv` the normative implementation graph. U1's rules R0–R9 must run in CI over the real workspace, not only over the CSV: over the built manifests, every public entry point's import graph, the `devDependencies` and a resolved install (REQ-DX-104, REQ-PLAT-410). U1's design-time `check-graph.mjs` ran over U1's older 51-row `packages.csv`. Some of its rules do not hold verbatim on the 58-row normative graph. Every later part ticket must meet these rules from the moment T8 lands, and T19's S0 stage must be able to apply them to a single part.

## Decision

- **Shape.** Three modules under `tooling/graph/`, on T1's scanner (`scan/imports.mjs`) and T1's graph reader (`scan/rules.mjs`):
  - `graph.mjs`: the graph model and R0–R8 over the CSV;
  - `isolation.mjs`: `checkIsolation(builtManifest, entryGraphs, resolvedInstall, context)`, a pure function of one package's collected inputs. It returns `{ package, findings, edges }`, which is L7's interface;
  - `gate.mjs`: collects those inputs from the tree, adds the source rules and the workspace-wide rules, and registers the gate on LV-11 as `plat-410.adoption-graph`.

  Build tooling stays outside the product graph (ADR-002).
- **Findings.** A finding is location-only (SD-173): its `rule` is the requirement it enforces, and its `code` carries U1's rule number where there is one (`r0.edge-not-in-graph`, `r1.cycle`, … `r9.*`). The location is the offending edge or row:
  - the manifest line of the dependency key;
  - the import site;
  - the lockfile line;
  - the packed artifact;
  - the CSV row;
  - the §2.2 row of the spec.
- **R0–R8 over the CSV.** Each rule is U1's, with three readings the normative graph requires:
  - **R4** (a satellite depends on its core) applies where that core is a part, not a composition, at the satellite's tier or lower. This exempts `documents-yaml` (C0, under the C1 `documents`) and `engine-client` (the generated client of the composition `server`, which imports no server implementation).
  - **R6** allows TypeBox in `contracts` only. REQ-DX-106 as revised moved `documents`' YAML parser to `documents-yaml`. Satellites, extensions, compositions and the `tooling` class (`distribution`) may carry third-party runtime dependencies (invariant 4); their curation is T14's admission. `testkit`'s class is `tooling-standalone`, so it stays a core part here, as T7's direction check also holds it.
  - **R8** reads the part map from the spec's §2.2 table, where U1 read A3's `parts.csv` (CR-46 supersedes it). It allows `platform`, Amendment 1's label for `deployment`, as the one listed addition. It also checks one core package per part, named after the part, with `deployment` as the exception.

  It adds four checks: a satellite must state a reason; a core part must not list a satellite (invariant 4); a package other than `contracts` must not be used by every other part (REQ-DX-101; `contracts`' own part is left out, since R2 keeps it dependency-free); and every R5 edge is checked per tier. On the real graph all of them find nothing: 58 packages, 113 edges, 40 parts, acyclic at every tier, matching the spec's own check (`a1-graph-check.txt`).
- **Edges over the workspace.** Each declared edge is checked, in all four dependency fields, as are an undeclared Heniochos import and an extra lockfile link. An edge must be a graph edge (R0), with three non-graph exceptions, recorded in ADR-048. It must not leave `contracts` (R2), reach a composition from a part (R3), or reach a satellite from a core part (invariant 4). Its target must not sit above the edge's introduction tier (R5). The **build tier** is C0 in round 1, and a package at or below it may not realize an edge introduced above it (`compose` → `documents@C1`). R1 runs over the realized runtime and dev edges.
- **What other checks already hold.**
  - REQ-DX-100's built-in-only clause is enforced as "not a satellite": a satellite needs a third-party, native or vendor reason. Which subpath of the core package carries that code is the owning part's design (U1 P1 names `ledger/sqlite` and `model/wire`). No generic static rule tells "needs only a built-in" apart.
  - `contracts`' export limits (types, schemas and pure functions, with no I/O) are T7's S0 stage and T3's `arch-113.contracts-boundary`, consumed here.
  - That a collaborator arrives as a seam typed in `contracts` is enforced from two sides: an edge outside the graph fails here (R0), and seam types are declared only in `contracts` (T3).
- **Package rules** (REQ-DX-100, -101, -106, -109, -120, -162):
  - R4, R6 and R7 on the manifest;
  - a satellite's reason: a third-party runtime, optional or peer dependency, or a native helper (its own, or an optional dependency on one);
  - no `preinstall`, `install` or `postinstall` script, no `gypfile`, and no packed `binding.gyp`;
  - a native helper (T7's admission record, ADR-046) declares `os` and `cpu` and is depended on only through `optionalDependencies`;
  - `type: module`, with no `require` condition and no `.cjs` target;
  - `exports` is a map of named subpaths (no pattern). Each subpath has `types` as its first condition, and its targets are compiled `.js` and `.d.ts` files that exist in the build, or in the packed artifact for a packed manifest;
  - `engines.node` is exactly `>=24.15.0`, the floor line's `minimum` that T1's Node policy now records;
  - no subpath outside `./experimental` names "experimental", and no `./internal` or `_` subpath exists.
- **Import and source rules.**
  - Over each entry's built JavaScript and declaration graph, and over `src/` and `test/`:
    - no computed specifier;
    - no deep import, meaning a relative import leaving the package or a subpath the target does not export;
    - no undeclared Heniochos import, checked against the runtime fields for code and all fields for tests;
    - no `async_hooks` or `diagnostics_channel` in a core part's runtime code. The identifiers `AsyncLocalStorage`, `AsyncResource` and `AsyncContext` are also refused in its source (REQ-DX-121). This is the strict reading of "for correctness": a core part does not use them at all;
    - no experimental subpath imported by the `sdk` defaults (outside `src/experimental/` and its `./experimental` entry) or by the reference agent.
  - `@internal` exports, and `@experimental` exports of a stable entry, are found through the checker.
  - `sdk` exports only re-exports (REQ-ARCH-112). Its default compositions, which REQ-DX-110 allows as data plus assembly code (T94), live under `src/defaults/`.
  - Import-time effects reuse T7's static rule, with top-level await told apart, and T7's import probe of the built modules under the ambient-denial preload (`probeFindings`, now exported with a rule parameter).
- **Built manifests and the resolved install.** The manifest rules run again on every packed manifest of the composed build, located by artifact. Each member's lockfile importer must equal its manifest in both directions. A missing lockfile or importer is a finding, never a pass.
- **REQ-DX-105's removal clause.** It is the closure property, checked statically. No package at or below the build tier reaches a package above it through a manifest field, a lockfile link or an import (the R5 codes). The gate's details list what lies above the build tier: nothing, in round 1. The fixture test demonstrates the property physically: with the C1 package removed, the C0 set compiles and its kit runs, and an upward edge breaks both.
- **REQ-SCOPE-302's property evidence.** The gate's details carry a dependency report over the composed build's packed manifests: each package's kind, adoption class and third-party runtime dependencies.

## Consequences

- Every later part ticket meets these rules on its first `pnpm lv11`. A new package must be a graph row, named `@heniochos/<row>`, ESM with typed subpaths and the floor's `engines`. Its edges must be the graph's.
- The tree had one violation, which T8 fixed: `engines.node` was `>=24.0.0` in `contracts`, `testkit` and the template, where the spec names `>=24.15.0`. The two package reports changed by that field alone. The semver gate sizes it as no change, because both Node lines are still admitted, so no version moved.
- The gate is static plus one probe per package. Calls hidden behind a computed specifier are refused rather than followed.
- T19's S0 can call `checkIsolation` for one part with the inputs `gate.mjs` collects.

## Alternatives considered

- **U1's `check-graph.mjs` rules verbatim.** R4 and R6 would fail the normative graph (`documents-yaml`, `engine-client`, and the moved YAML parser).
- **Only the workspace, not the CSV.** The graph file itself could then drift (a cycle, or a core third-party entry) without a finding until a package realized it.
- **A physical "remove and rebuild" run inside LV-11.** In round 1 nothing lies above C0, so it would rebuild the same set that LV-11 already builds and tests on both Node lines. The static closure is exact. The fixture demonstrates its equivalence.
- **A permissive reading of REQ-DX-121** (allowing `diagnostics_channel` for observability). "For correctness" cannot be decided statically, so the gate refuses both modules in core parts.

## Revisit trigger

- Round 2's `mode=extend` raises the build tier to C1. The late-edge rule then admits C1 edges, and the removal clause needs a slice-aware reading.
- A part ticket needs a non-graph edge, `diagnostics_channel` in a core part, or an `sdk` home for defaults other than `src/defaults/`.
- The spec amends `package-graph.csv`.
