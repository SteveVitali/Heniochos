# ADR-231: The keystore ratchet unwinds its transaction with a HeniochosError

- **Status:** Accepted
- **Date:** 2026-11-19
- **Ticket:** T65c
- **Requirement ids:** none stamped (a run-time insert). Related: REQ-DX-127, REQ-PLAT-411, REQ-SEC-431
- **Spec:** T65c's contract and its amendment note of 2026-11-19 (keystore's `only-throw-error` is fixed, never disabled); coordinator ruling 1, rule 4; ADR-228 (authority's `OpaqueInput`); ADR-229 (the kernel's `Stop`)

## Context

`custody.ts`'s KEK ratchet re-wraps every live key row inside one `BEGIN IMMEDIATE` transaction, run by `atomically`. That helper rolls the transaction back when its work throws. When a live row does not unwrap under the current KEK, the ratchet must stop before any key is lost. It stopped by throwing the `key_unwrap_failed` refusal record itself. The ratchet's `catch` then returned any thrown refusal (`isRefusal(e)`) and rethrew everything else. `only-throw-error` reports the throw of a non-Error. No test reached this path.

## Decision

1. **The ratchet throws `CustodyStop extends HeniochosError`.** It has the code `keystore/custody_stopped`, a fixed message, and the refusal as its `refusal` field. The throw still unwinds `atomically`, which rolls the transaction back.
2. **The ratchet's `catch` returns `e.refusal` for a `CustodyStop`,** and rethrows anything else, as before. Its caller, the `ratchet` operation, returns the same `key_unwrap_failed` refusal.

## Consequences

- Nothing a caller sees changes. The refusal, the rollback, the zeroised next KEK and the rethrow of any other error are as they were.
- A new test, "stops a ratchet whose live row does not unwrap, refused and rolled back, with no key re-wrapped" in `test/destroy.test.ts`, covers the path for the first time. It zero-fills the key rows' wrapped bytes, ratchets, expects `key_unwrap_failed`, and finds every row still at KEK epoch 0. Against a mutant whose `catch` tests `isRefusal(e)` again, it fails.
- `checkErrorBrands` over the tree has no finding.

## Alternatives considered

- **Returning the refusal from the transaction's work.** `atomically` commits whatever its work returns, so the rows already re-wrapped would be committed under a KEK that is never promoted.
- **Throwing contracts' `RefusedError`.** Its meaning is a constructor's refusal (ADR-014), and the ratchet's `catch` would then also swallow any `RefusedError` thrown by other code in the transaction.
- **A directive.** The correctness class may not be disabled.

## Revisit trigger

`atomically` gains an explicit rollback outcome, so that the work can return a refusal without throwing.
