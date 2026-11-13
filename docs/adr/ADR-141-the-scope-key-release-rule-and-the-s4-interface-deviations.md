# ADR-141: The scope-key release rule, and the deviations from S4 §5.7's interface sketch

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T32
- **Requirement ids:** REQ-SEC-434, REQ-PLAT-517, REQ-ARCH-930 (shared decisions SD-122, consuming SD-181)
- **Spec:** §2.5 invariant 3 (release to a non-run recipient only on a recorded `plaintext:true` decision on an immutable selection); §8.2; S4 §5.2 ("who holds what at run time"), §5.7, §5.11 item 5

## Context

The contract asks `scopeKeys` to release only the current scope's keys to the orchestrator's content writer, and to release keys only on the content-release decision (SD-181's `ContentRelease`, ADR-060). Read together with §2.5 invariant 3 and S4 §5.11 item 5, there are two holders. One is the run's own content writer, which writes its scope from the first write. The other is any other reader, which is a release of plaintext. S4 §5.7 sketches `scopeKeys(scope, writer)` and a `Keystore` with `mac`, `verify`, `rotateMaster`, `backup` and `ratchet`. Contracts' port (ADR-058) is `seal`, `open`, `destroy` and `close`.

## Decision

- **The writer.** `scopeKeys({ scope, epoch })` releases to the port's own writer (`config.writer`, default a fresh id). Custody holds one lease per writer, so a request for another scope refuses `scope_not_current`. Keys are released at the scope's current epoch only (`scope_epoch_not_current`), and the first write at an epoch creates the scope key. `open` never creates one (`scope_key_absent`). The writer needs no decision: it is the run itself.
- **Any other holder.** `scopeKeys({ scope, epoch, recipient, release })` releases only on a `ContentRelease` for which all of these hold:
  - `plaintext: true` and a recorded decision (`release_invalid`);
  - the named recipient (`release_recipient_mismatch`);
  - an `immutable` selection with items (`release_selection_mutable`);
  - a selection digest equal to `digest(items)`, so the decision pins exactly what it covers (`release_selection_unpinned`);
  - every item in the requested store scope, erasure scope and epoch (`release_scope_mismatch`).

  Without a decision the request refuses `release_decision_required`. The release is a scope's keys, as S4 §5.11 item 5 states; whether the recorded decision exists in the ledger is checked by T70 at run time, not here.
- **Classes.** A request names its key class, and only `scope-key` is releasable. The KEK, secrets and masters refuse `key_class_not_releasable`. No request returns a scope key itself, a secret value or the KEK, and the secret API is `put`, `has` and `remove` (REQ-PLAT-517).
- **Interface deviations from S4 §5.7**, recorded for REC.2:
  1. `scopeKeys` takes one request object, either the writer form or the recipient form, rather than `(scope, writer)`. It answers `{ kind: 'released', keys }` or a `Refusal`, rather than `{ destroyed }`.
  2. `ScopeKeys` carries its `close`, which zero-fills and ends the lease, instead of a branded `KeyBuffer` type.
  3. `secrets.put` takes an `AsyncIterable<Uint8Array>` (stdin or a prompt's bytes) instead of a `ReadableStream`, because REQ-DX-129 keeps Node streams out of public signatures. `has` and `remove` answer tagged results.
  4. `custody()` is asynchronous and answers a `Refusal` when custody is unavailable.
  5. `checkBackupSet` is added (REQ-PLAT-311).
  6. `destroy`, `ratchet`, `mac`, `verify`, `rotateMaster` and `backup` are T50's. This slice's `destroy` refuses `destroy_not_supported`.

## Consequences

T70 and T71 build disclosure on the recipient form and carry the same `ContentRelease`. T33's writer uses `seal` and `open`, with no decision. A reader holding a scope's released keys can decrypt any content of that scope and epoch, not only the selection. That residual is inherent in scope-level keys, and per-item keys are XC-1's copy keys (§8.2, C2).

## Alternatives considered

- **A decision for the writer too.** Every first write would need a plaintext release, which inverts §2.5 invariant 3: the writer is the run, not a non-run recipient.
- **Custody decrypting the selection for the recipient.** This moves plaintext through custody, against REQ-SEC-434's placement, and S4 §5.11 item 5 releases keys.

## Revisit trigger

T70 needs a release bounded to the selection's items, or a revocable release (ADR-060's trigger). Another trigger is a writer that must write two scopes at once.
