# ADR-049: Rule R9 reads `examples/index.csv`, and a part without a run example is not-run, never a pass

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T8
- **Requirement ids:** REQ-DX-150 (SD-045, rule R9)
- **Spec:** §12.6 (REQ-DX-150 as revised by O3, FND-O2-069: a CI example-index row, LV-11 at GATE-LIVE-1); U1 R9 (U1:328) and §7; the U1 design artifact `adoption-index.csv`

## Context

Every non-composition part has an install-and-use example. Each example imports no composition, is compiled and run in CI against the bare loop, and becomes the part's documentation example. An index of examples is checked by rule R9. In round 1, no part's example has landed: each part ticket supplies its own, and the bare loop is T18's. The check must still run now. It must fail on a bad index, and it must never report a pass for a part whose example has not run.

## Decision

- **The index** is `examples/index.csv`, in U1's `adoption-index.csv` format with the example's path added: `part,example,packages,tier,status`. There is one row per non-composition part that has a package at the build tier: the 19 C0 parts in round 1, including `documents` (through `documents-yaml`), `keystore` and `platform` (`deployment`). Each row is seeded with U1's planned packages, corrected to the current graph. `example` stays empty until the part's ticket lands it. That ticket then fills in the path and the packages it actually imports.
- **R9 fails when:**
  - a required part has no row (located at the part's graph row);
  - a row names an unknown or composition part, or repeats a part;
  - a row's packages, or a landed example's scanned imports (following its relative imports), include an unknown package or a composition, or none of its own part's packages;
  - a named example file is missing;
  - a landed example's imports differ from its `packages` (`r9.index-drift`);
  - a run fails.

  The index is checked even before any example lands.
- **Runs.** Each landed example runs through `runExample`. Until T18's bare loop lands, the default runner returns `not-run` with reason `bare-loop-not-landed` (D-T8-3). A part with no landed example is `not-run` (`example-not-landed`).
- **The LV-11 check** is `dx-150.example-index`. It fails on any finding. It passes only when every required part's example ran and passed. Otherwise it is `not-run` with reason `example-not-run`, with per-part statuses in its details: never a pass.
- **Public entry points.** T6's `plat-411.public-only-examples` gate checks that each example imports only public entry points. R9 does not repeat it.

## Consequences

- In round 1, R9 is `not-run` on LV-11 until every C0 part's example lands and the bare loop runs them. REQ-DX-150 closes on LV-11 at GATE-LIVE-1 only (T121), as the spec places it.
- A part ticket that lands its example also edits its index row. The drift rule keeps the row honest.
- `examples/` holds the index now. Example files go there (or in a package's own `examples/`), where T6's gate already looks.

## Alternatives considered

- **Derive the index from example files alone.** Before any example lands, there would be nothing to check. A missing example would be indistinguishable from a part that needs none.
- **Fail a part with no landed example.** Every C0 part would fail today, which would turn "not landed yet" into a red gate that each part ticket clears in turn. The spec's "not-run, never pass" is the honest state.
- **Keep U1's `packages` column without a path.** The index could then claim imports that no example makes.

## Revisit trigger

- T18 lands the bare loop: replace the default runner, so that each landed example compiles and runs against it, and close D-T8-3.
- A part's example needs a second file layout.
- Round 2 raises the build tier, which adds the C1 parts' rows.
