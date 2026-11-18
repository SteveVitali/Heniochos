# ADR-017: Cancellation through a trailing signal, and the cancelled-variant rule

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T2
- **Requirement ids:** REQ-DX-128 (shared decision SD-150)
- **Spec:** §12.6 REQ-DX-128; U1 C5 (U1:417–566), U1:1380

## Context

Every operation that waits on I/O, a process, a model or a human must be cancellable the same way. Callers must be able to tell their own abort from a failure.

## Decision

- **The option.** `CallOptions { signal?: AbortSignal; timeoutMs?: number }` is the trailing options object. `callSignal(options)` combines the caller's signal with `AbortSignal.timeout(timeoutMs)` through `AbortSignal.any`.
- **With an outcome type.** `settleOnAbort(work, signal, cancelled)` settles with the operation's cancelled variant, built from `signal.reason`. A signal that is already aborted settles at once.
- **Without one.** `abortable(work, signal)` rejects with `signal.reason` unchanged (a `DOMException` `AbortError` by default), never with a `HeniochosError`. A part's catch rethrows that reason untouched (the reference part shows the pattern).
- **Cleanup.** Both helpers remove their listener when `work` settles and always attach to `work`, so a late rejection is never unhandled. In-process abort is cooperative.

## Consequences

- Each part's kit carries an abort scenario (AC-U1-B5). The reference part's tests cover the pending and pre-aborted cases, the timeout, and normal settlement.
- An absolute `deadline` (U1's `deadline?: Instant`) waits for the ticket that defines `Instant`. Adding it to `CallOptions` is not a breaking change.

## Alternatives considered

- Cancellation tokens or scopes: `AbortSignal` is the platform primitive (F1).
- Wrapping the abort in a `HeniochosError`: callers could no longer recognise their own reason.

## Revisit trigger

`Instant` is defined, or a part needs a hard stop (that belongs to the sandbox).
