# ADR-045: `contracts` S0 runs from the testkit and CI side, with no devDependency cycle

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T7
- **Requirement ids:** REQ-ARCH-913 (gap MAP-F R-1); supports REQ-KRN-221's S0 stage for `contracts`
- **Spec:** §4.4 (the kits, S0–S6); §2.2 and `package-graph.csv` (`testkit` depends on `contracts`; "a devDependency of every part"); §2.4 invariants 1 and 5; REQ-KRN-221 (S0 static dependency isolation)

## Context

Every part ships a conformance kit staged S0–S4 (§2.3 kit rule; REQ-KRN-221), and `package-graph.csv` makes `testkit` a devDependency of every part. `testkit` itself depends on `contracts`. If `contracts` carried its kit the usual way, with `testkit` as a devDependency, the graph would hold the cycle `contracts → testkit → contracts`. T8's graph gate checks `devDependencies` for acyclicity. Gap MAP-F R-1 asks how `contracts` S0 runs without that cycle. T7 runs the stage; T8's gate consumes this decision.

## Decision

- **Where it runs.** `contracts` S0 is a CI-side static stage: `tooling/kits/contracts-s0.mjs`, registered on LV-11 as `arch-913.contracts-s0` (CI-11a runs every kit). It reads `packages/contracts` from outside, and `contracts` never imports it. T19's stage runner records this check's verdict as `contracts`' S0 rather than re-implementing it. Any later `contracts` kit stages run from `testkit`'s own test tree, where the `testkit → contracts` edge is legal.
- **What S0 proves** (invariants 1 and 5):
  - TypeBox is the one runtime dependency: nothing else in `dependencies`, and no optional, peer or bundled dependency (`runtime-dependency-beyond-typebox`).
  - Product source imports only its own modules, TypeBox and the pure built-in `node:crypto`, the same allowlist `arch-113.contracts-boundary` uses (one source). The codes are `io-import`, `dependency-import`, `non-literal-import` and `relative-import-leaves-package`.
  - Nothing happens at import, read from source. The stage flags a top-level statement that runs only for its effect (an expression statement, control flow) and any `await`, assignment, update or `delete` evaluated at import. Deferred bodies, calls in initializers and writes to the class being defined (`this` in a static block) are left alone (`import-side-effect` at line and column).
  - Nothing happens at import, probed. The built modules are imported in a child process under T2's ambient-denial preload (one source, as the release gates use T2's code-generation trap). The probe records:
    - a denied access (file, process, network, environment, clock, randomness, stdio);
    - an added global or process listener;
    - an active handle left behind;
    - a changed built-in prototype, `Math`, `JSON` or `Reflect` property;
    - a failed import.

    Each is attributed to the first module, in dependency order, whose own import shows it (`import-side-effect` or `import-failed`). One combined probe runs first. Per-module probes run only when it shows something.
- **The one-way edge** (`arch-913.testkit-direction`): `testkit`'s manifest names no first-party package outside its graph `deps` and no third-party runtime dependency. No package in `testkit`'s graph-dependency closure (today only `contracts`) names `testkit` in any dependency field (`testkit-dependency-cycle`). A missing `testkit` is `testkit-missing`, never a pass.
- **The scaffold.** `packages/testkit` is T1's template. It peers `contracts` at `^0` with a `workspace:*` dev link (ADR-016), and has no other dependency. Its public entry is empty until T17–T20 add their modules, so no placeholder export has to be kept or broken. It ships `test/release-gates/abort.mjs` with no scenario and a reason (ADR-044) until T18 adds a cancellable surface.

## Consequences

- `contracts` has a real S0 now. `pnpm lv11` shows it beside T3's REQ-ARCH-113 check: that check owns the seam homes and subpaths, and S0 owns the stage's isolation properties.
- T8's graph gate must treat `contracts` as the one part with no `testkit` devDependency, and must keep failing a cycle through `testkit`.
- The probe imports what is built. A stale `dist` module is probed too, which errs on the side of a finding.
- The source rule allows calls in initializers, because TypeBox builders are calls. An effect hidden in a call is the probe's to find, and the probe sees only what the denial preload and the snapshots cover.

## Alternatives considered

- **A `contracts` devDependency on `testkit`, excluded from the graph check.** It is a real cycle in installs and builds (turbo's `^build`), and it is the exception T8 would have to carve out.
- **`contracts` S0 inside `testkit`'s product code.** S0 needs a parser, and `testkit`'s graph row allows no third-party runtime dependency.
- **The import probe alone, or the source rule alone.** The probe cannot give a line, and the source rule cannot see an effect inside a call.

## Revisit trigger

T19's `runStandalone` defines how a CI-side stage verdict enters a `ConformanceReport`. Another trigger is T8 finding a second part that `testkit` depends on. A third is `contracts` gaining a built-in beyond `node:crypto` (ADR-022's trigger too).
