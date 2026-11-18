# ADR-100: R9 compiles each landed example and runs it against the bare loop through its `adopt` export

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T18
- **Requirement ids:** REQ-DX-150 (SD-045), REQ-POS-1305 (SD-047)
- **Spec:** §12.6 (REQ-DX-150 as revised: each example is compiled and run in CI against the bare loop); K7 §6.3 (`StandaloneKit.example`: compiled and run in CI); ADR-049 (R9, whose revisit trigger is this ticket); D-T8-3

## Context

ADR-049 made R9 check the example index and route each landed example through `runExample`. Until T18's bare loop landed, the default runner returned `not-run` (`bare-loop-not-landed`), and D-T8-3 owed its replacement. Its done-when:
- the default runner compiles each landed example and runs it against the bare loop, reporting pass or fail;
- `examples.test.mjs` still passes;
- a landed example whose run fails fails R9 (`r9.example-run-failed`).

An example imports only its own part's packages (the drift rule), so it cannot import `testkit` to reach the loop. The runner has to hand the loop to the example. It also has to run on whatever build LV-11 composed.

## Decision

- **The entry.** A landed example exports `adopt(seams)`. It receives the bare loop's seams and returns its `LoopAttachment`: a wrapped `model` client, more `tools`, or `attach` hooks. The example types the parameter structurally, with `contracts` types only. The `contracts` example (`examples/contracts/seams.ts`, T12) gains an `adopt` that wraps the loop's model client with `countingClient` and, at `onEnd`, checks that every request passed through it.
- **The compile.** `tooling/graph/example-run.mjs` compiles the example and its relative imports strictly against the built declarations of the workspace's first-party entry points:
  - NodeNext;
  - `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess` and `verbatimModuleSyntax`;
  - no ambient Node types.

  A diagnostic is a failed run (`example-compile-failed`).
- **The run.** The runner transpiles the example into a temporary directory, which it removes afterwards. In a fresh process it maps each first-party specifier to the member's built entry point through a module resolve hook, so the example and `testkit` share the composed build's `contracts`. It then:
  1. calls `adopt` with `createLoopFixture()`'s seams;
  2. runs `createBareLoop` with that attachment for up to four steps;
  3. reports one JSON line.
- **The verdicts:**
  - `pass`: the run `completed`;
  - `fail`, with a reason: a missing `adopt` (`example-adopt-missing`), a throw (`example-run-threw`), another outcome (`example-run-not-completed`), or no report (`example-run-crashed`);
  - `not-run` (`bare-loop-not-built`): the tree has no built `testkit`. This is never a pass.
- **R9's default runner** is now this runner. The LV-11 check `dx-150.example-index` still passes only when every required part's example passed, and is otherwise `not-run` (`example-not-run`), as ADR-049 decided.
- **The tests.** The real-tree pin is converted to an invariant in its own commit (BM-TEST-01). The index-rule cases pass an explicit runner that runs nothing. New cases run the runner over this checkout's build:
  - the `contracts` example passes;
  - an example that does not compile, exports no `adopt`, throws or does not complete fails;
  - such a landed example fails R9 with `r9.example-run-failed`.

## Consequences

- D-T8-3 closes. Each later part ticket lands its example with an `adopt` export and its index row, and R9 runs it.
- R9 stays `not-run` on LV-11 until every C0 part's example has landed and passed (D-T8-2, T121).
- A run starts one process per landed example, about half a second each on this machine.
- An example's `adopt` runs under the standard fixture's script. An example that needs a different script carries its own hooks or tools; a fixture parameter in the index is not added now.

## Alternatives considered

- **Running an example as a script with top-level effects.** Examples are documentation and import cleanly. Top-level effects would break T6's public-only and import gates and the docs reuse.
- **Importing `testkit` in each example.** Every index row would then list `testkit`, and an adopter's example would teach a test dependency.
- **Running the example in the LV-11 process.** A failing or hanging example would take the check down. A child process with a timeout reports a failed run instead.

## Revisit trigger

- A part's example needs a fixture other than the standard one.
- An example needs a second file layout, or a package's own `examples/` directory (ADR-049's second trigger).
- LV-11 runs examples against packed tarballs instead of the workspace build.
