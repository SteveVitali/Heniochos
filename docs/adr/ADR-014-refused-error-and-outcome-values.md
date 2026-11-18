# ADR-014: RefusedError, the Refusal value, and expected failures as values

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T2
- **Requirement ids:** REQ-DX-126, REQ-DX-127 (shared decision SD-147)
- **Spec:** §12.6 REQ-DX-126; U1 C4 and C8 (U1:417–566), U1:1378

## Context

U1 C4 makes expected failures values of an operation's own outcome type. It reserves throwing for three cases: construction refusals, broken documented preconditions and infrastructure faults in operations with no outcome type. Each later part ticket follows the rule, so its shapes are fixed once here.

## Decision

- **`Refusal`.** `{ kind: "refused", code, reason, path? }` is K7's shape, unchanged.
  - `code` is snake_case: the second half of an error code.
  - `reason` is content-free text.
  - `path` locates the problem (`["deps", "store"]`, `["config", "capacity"]`).
- **`RefusedError(part, refusal, { cause? })`.** A `HeniochosError` with code `<part>/<refusal.code>` and the refusal attached. It is never retryable, so the constructor takes no `retryable`.
- **`ContractViolation(code, rule, message)`.** A `HeniochosError` naming the broken precondition.
- **`Result<T, E>`.** `{ ok: true; value } | { ok: false; error }`, for operations without a domain outcome type.
- **`Issue`.** `{ code, path, message }`. The message names the rule, never the value.
- **`unwrap(result, part)`.** Throws `RefusedError`. It is for scripts and examples only.
- **The four paths.** A test drives each through the reference part:
  - an expected failure returned as an outcome value or a `Result`;
  - a construction refusal;
  - a broken precondition (`ContractViolation`);
  - an infrastructure fault in an operation without an outcome type (a retryable `HeniochosError` carrying the seam's error as its cause).

## Consequences

- Each part declares its operations' outcome types. The typed run outcomes and `outcome@1` are T5's.
- A part that wraps a seam's failure keeps the seam's error as `cause`, and its own message stays content-free.

## Alternatives considered

- `Result` everywhere: it duplicates the domain outcome types the accepted notes already define.
- Throwing everywhere: this is the incumbents' practice that U1 rejects (F5).

## Revisit trigger

K7's `Refusal` shape changes (T5's contract registry), or a part needs a fourth throwing case.
