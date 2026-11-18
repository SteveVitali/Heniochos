# ADR-044: The release-gate framework and how each gate arms

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T6
- **Requirement ids:** REQ-PLAT-411 (gap MAP-F R-10)
- **Spec:** §4.4 REQ-PLAT-411 (L7:805); U1 AC-U1-B2, B5, B6, B7; ADR-021 (the one validator engine); ADR-007 (the LV-11 registry)

## Context

REQ-PLAT-411 makes five families into release gates:
- generated schema, API, client and docs drift;
- public-only examples;
- duplicate error brands;
- cleanup on abort;
- untrusted-schema execution boundaries.

Most of the packages they cover have not landed. Gap MAP-F R-10 asks for a framework that arms each gate as its packages land. A gate with nothing to check must not read as a pass. The C1 transport-extension slice, generated clients and transports, is excluded.

## Decision

- **Not-run.** A check may return `{ notRun: <reason code>, details }`. The LV-11 entry point records `status: "not-run"` with the reason and no findings, and counts it apart (`summary.notRun`). It is never counted as a pass. A not-run with findings or a free-text reason is an error. The run exits non-zero only on a fail or an error, and every not-run is printed with its reason. A gate readout lists the not-run gates.
- **The gates** (`tooling/release-gates/gates.mjs`, registered as `plat-411.*`):
  - **`generated-drift`**: every registered generator's committed output equals a regeneration. The generators are T3's schema pipeline (armed by any package with `src/schemas.ts`), T5's registry and glossary (armed by `contracts`), and the API reports with the deprecation registries (ADR-040, armed by any product package). The `docs` generator has not landed, and the details say so. Not-run when no generator is armed.
  - **`public-only-examples`**: example files under `examples/` at the root and under each product package's `examples/`. A `@heniochos/*` import must name a member's export-map entry, and a relative import must stay inside its examples directory. A non-literal import is unresolvable. Not-run until an example lands. T8's R9 example index points at these files.
  - **`error-brands`**: over product source. Each literal error code is thrown under one family class; a `RefusedError` code is `<part>/<refusal code>`. A class extending a built-in error outside contracts' `HeniochosError` fails, and so does a `Symbol.for("…error…")` brand outside `contracts/src/errors.ts`. Armed now, over `contracts`.
  - **`abort-cleanup`**: it covers each C0 graph row of kind core or satellite other than `contracts` (AC-U1-B5: each C0 part's kit has an abort scenario). A covered package ships `test/release-gates/abort.mjs` exporting `abortScenarios`, each `{ name, open(signal) → { stream, released() } }`. With no cancellable stream or handle, it exports an empty list and a `noAbortScenario` reason. The gate pulls once, aborts, and requires the stream to end or reject within 16 pulls of 1 s each. Then `released()` must be true. Codes: `stream-open-after-abort`, `resource-held-after-abort`, `abort-scenario-missing`, `abort-scenarios-empty`, `abort-scenario-error`. Not-run until a covered package lands.
  - **`untrusted-schema`**: it covers `contracts` (the one engine) and any package with `test/release-gates/untrusted-schema.mjs` exporting `untrustedSchemaScenarios` (`{ name, run(schema) }`). The scenarios run in a child process under T2's code-generation trap (`packages/contracts/test/fixtures/deny-codegen.mjs`), over three crafted schemas: names and values shaped as code, keywords shaped as code, and a self-referencing definition. Reaching the Function constructor, eval or `node:vm`, or setting the probe global, fails. `contracts` ships its scenarios for `normalizeSchema`, `validator` and `check`. Armed now.

## Consequences

- From now on, each C0 part ticket adds `test/release-gates/abort.mjs`, and a package that accepts untrusted schemas outside the engine adds its schema scenarios, or LV-11 fails with the missing-scenario code at the expected path.
- `pnpm lv11` in a build worktree today shows two not-run gates (`public-only-examples`, `abort-cleanup`) beside ADR-033's expected `corpus-not-supplied`.
- The scenario modules import the package's built `dist/`, so they exercise what is packed.

## Alternatives considered

- Arming by detecting stream or schema signatures in the API reports: a part's factory returns a seam interface, so the signature never shows the stream.
- Exiting non-zero on any not-run: every build-worktree LV-11 run would be red until the last covered part lands, which hides real failures.
- One combined gate: the readout could not say which family is armed.

## Revisit trigger

T106's GATE-LIVE-0 readout rules on not-run gates. Another trigger is T7 or T17–T20 defining a kit scenario format that should replace `test/release-gates/`. A third is the first C1 transport slice.
