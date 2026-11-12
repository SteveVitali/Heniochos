# ADR-013: HeniochosError, its code, brand and content-free forms

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T2
- **Requirement ids:** REQ-DX-127 (shared decision SD-146)
- **Spec:** §12.6 REQ-DX-127; U1 C4 (U1:417–566), U1:1379

## Context

Every thrown error in every part must have a stable `<part>/<code>` code, a part, `retryable` and `cause`. It must be recognisable across duplicated copies of `contracts`. Its message and JSON form must carry no captured content.

## Decision

- **The class.** `class HeniochosError extends Error` with `code` (validated against the `errorCode` grammar, ADR-020; a malformed code throws `ContractViolation` `contracts/invalid_error_code`), `part` (the code's first segment), `retryable` (default false) and the standard `cause`.
- **The brand.** `Symbol.for("heniochos.error")`, set on the prototype. `HeniochosError.is(x)` reads it, so an error from another copy of the package is recognised where `instanceof` fails. A test loads two copies in one process.
- **The JSON form.** `toJSON()` gives `{ name, code, part, message, retryable, cause?, refusal?, rule? }`.
  - A cause from this family nests as its own JSON form.
  - Any other cause keeps only its error type name: an identifier, else `Error`. Its message may hold captured content.
  - A cause cycle is cut.
  - `HeniochosError.fromJSON` rebuilds the subclass, and `toJSON()` of the result equals the input.
- **Console rendering.** The prototype carries the `nodejs.util.inspect.custom` hook, keyed by `Symbol.for`, so it needs no `node:util` import. Console and `util.inspect` print the stack, the code and the cause's type, never the cause's text. Node's default rendering prints a cause's message, which may be captured content.
- **The message rule.** A message is fixed text written by the part. It never interpolates arguments, outputs, command lines or file contents. A test seeds captured content into the reference part's failing call. The content is absent from the message, the JSON form, `String(e)`, `util.inspect` (with hidden fields) and the stack. The in-memory `cause` keeps the original for the process only.

## Consequences

- Error text is safe to log. A part that needs to point at content records it by reference in the content store.
- `fromJSON` cannot restore a foreign cause's text, by design.

## Alternatives considered

- `instanceof` checks: they fail across copies (F5; P8).
- Copying the foreign cause's message into the JSON: that leaks content.
- Making `cause` non-enumerable only: Node's `util.inspect` still prints `[cause]`.

## Revisit trigger

T5's outcome vocabulary or T17's evidence record needs a field the JSON form lacks. Or a runtime besides Node renders errors through another hook.
