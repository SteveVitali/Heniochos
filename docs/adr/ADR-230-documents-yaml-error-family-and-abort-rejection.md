# ADR-230: documents-yaml's parse stop is a HeniochosError, and an abort rejects with an Error

- **Status:** Accepted
- **Date:** 2026-11-19
- **Ticket:** T65c
- **Requirement ids:** none stamped (a run-time insert). Related: REQ-DX-127, REQ-DX-128, REQ-PLAT-411, REQ-PLAT-227
- **Spec:** T65c's contract and its amendment note of 2026-11-19 (documents-yaml's `only-throw-error` and `prefer-promise-reject-errors` are fixed, never disabled); coordinator ruling 1, rule 4; ADR-017 (cancellation); ADR-125 (the terminable worker); ADR-228 decision 3 (the same rejection rule's first fix, in `model`'s replay fetch)

## Context

T65a's census found three correctness-class sites in `documents-yaml`'s source.
- **`only-throw-error`, `src/parse.ts`.** The YAML walk stops at the first broken rule by throwing a plain `{ stop: Refusal }` object. `parseYaml`'s own `catch` takes it and returns the refusal. Nothing else sees it.
- **`prefer-promise-reject-errors`, `src/bounded.ts`, twice.** `runBounded` rejects with the abort signal's `reason`, both when the signal has already aborted and when it aborts during the work. A reason can be any value. `AbortController.abort()` with no argument, and `AbortSignal.timeout`, give a `DOMException`, which is an `Error`. `abort("stop")` gives a string.

REQ-DX-128 says an operation without a cancelled variant "rejects with the caller's `signal.reason`". ADR-017 adds "unchanged", so that callers recognise their own abort. The rule says the rejection is an `Error`. Both hold whenever the reason is an `Error`. When it is not, they cannot both hold.

## Decision

1. **The parse walk throws `Stop extends HeniochosError`.** It has the code `documents/yaml_stopped` (the part is `documents`, per `package-graph.csv`), a fixed message, and the refusal as its `stop` field. `isStop` keeps its structural test. `parseYaml` returns the same refusal, so nothing a caller sees changes.
2. **An abort rejects with `abortError(signal.reason)`.** That is the reason itself when it is an `Error`, as before; an abort or timeout `DOMException` is one. Any other reason becomes `new Error("the work was aborted", { cause: reason })`. This is the same rule as ADR-228 decision 3. The worker is still terminated before the promise settles.

## Consequences

- An abort whose reason is not an `Error` now rejects with an `Error` that carries the reason as its `cause`. This is the one error-path change here. `test/abort.test.ts` covers both forms, before and during the work. Its non-Error case fails against the old rejection: tried as a mutant, `abortError` returning the reason unchanged, then restored.
- A caller that aborts with an `Error`, or that never passes a reason, sees exactly what it saw before. That includes the kit's case "an abort terminates the worker and rejects with the caller's reason".
- For a non-Error reason, the rejection is no longer the caller's value itself. A caller recognises its own abort through `cause`. This narrows ADR-017's "unchanged" to `Error` reasons in this part, as `model`'s replay fetch already does. REC.2's reconciliation should read REQ-DX-128 with this in view.
- `checkErrorBrands` over the tree has no finding. A `new Error` is not a class declaration, and `Stop`'s code reaches `HeniochosError` through `super`.

## Alternatives considered

- **Asserting the reason as `Error`.** This silences a correctness rule without fixing anything, as ADR-228 found.
- **Re-rejecting the reason through an alias of `reject`, which the rule cannot trace.** That evades the rule rather than meeting it.
- **Wrapping in contracts' `abortable`.** It rejects as soon as the signal aborts, before the worker's termination settles. That breaks ADR-125's rule that every path terminates the worker before the promise settles.
- **A plain `extends Error` for the walk's stop.** This fails REQ-PLAT-411's family gate (ADR-228).

## Revisit trigger

- A reconciliation of REQ-DX-128, or of ADR-017's "unchanged", that rules non-Error abort reasons must pass through unwrapped. Then the rule needs a ruled exception for these two sites instead.
- A caller that compares its own non-Error abort reason by identity.
