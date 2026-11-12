# ADR-019: The diagnostics callback and the warn-once deprecation emitter

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T2
- **Requirement ids:** REQ-DX-134 (shared decision SD-152)
- **Spec:** §12.6 REQ-DX-134; U1 C11 (U1:417–566), U1:1386; REQ-DX-163 (T6's deprecation registry consumes this)

## Context

Parts never write to standard output or error. Diagnostics go to an injected callback, and a deprecation warns once per process with its `HENIOCHOS_DEP_<nnnn>` code.

## Decision

- **Diagnostics.** `Diagnostic { code, part, level: "debug" | "info" | "warn" | "error", message }`. The message is content-free, like an error's. `report(diagnostics, d)` delivers it to the optional `deps.diagnostics` callback. A throwing callback is an observer fault, so it never changes the reporting operation.
- **Deprecations.** `emitDeprecation(code, message)`:
  - It validates the code (ADR-020); a malformed code throws `ContractViolation`.
  - It emits through `process.emitWarning(message, { type: "DeprecationWarning", code })` once per process. The record lives on `globalThis` under `Symbol.for("heniochos.deprecations.emitted")`, created at the first emission, never at import, so two loaded copies of `contracts` share it.
  - It returns true when that call emitted.
- **The no-stdio guard.** A test helper, `withoutStdio`, fails when the code under test writes through `process.stdout`, `process.stderr` or `console`. A writing fixture fails it. The reference part's whole lifecycle runs under it, including a deprecated call, with `emitWarning` stubbed.

## Consequences

- T6's deprecation registry and lint (REQ-DX-163) take their codes from this emitter's grammar. The fixture codes `HENIOCHOS_DEP_9001`–`9003` and `9999` appear in tests only.
- The guard lives in this package's tests, and T7's testkit can lift it into the part kits.
- `process.emitWarning` is Node's warning channel; the application decides whether to print it (`--no-deprecation`, `process.on("warning")`).

## Alternatives considered

- A module-level set: two copies of the package would each warn once.
- Logging deprecations through the diagnostics callback: U1 C11 names `process.emitWarning`.

## Revisit trigger

T6's deprecation registry lands, or a supported runtime lacks `process.emitWarning`.
