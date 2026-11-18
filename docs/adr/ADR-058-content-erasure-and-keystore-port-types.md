# ADR-058: Content, erasure and `Keystore` port types, C0 slice

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T11
- **Requirement ids:** REQ-ARCH-210, REQ-ARCH-211 (shared decision SD-036)
- **Spec:** §2.5 invariant 3, §4.1; X1 §7 (X1:424–478), XR-11, X1:884–885

## Context

Captured content is encrypted from its first write (Q-48), and erasure must be truthful: a freeze is irreversible for its epoch, erasure needs every holder and effective key, and a shared-key redaction is not erasure. X1 selects `contracts/authority` for custody types and a separately injected `Keystore` port. T32 and T50 implement custody, and T33 the content store.

## Decision

- **Content.** T3's `ContentRef` is the keyed, scoped commitment: its erasure scope and epoch name the key. `ErasureScopeRef` is a store's erasure scope.
- **Freeze.** `ScopeFreeze` is X1's: the frozen epoch, and every holder, registered copy and in-flight reservation it must quiesce. No `ErasureStatus` phase is unfrozen, and the pure guard `freezeAdvances(last, next)` admits only a strictly later epoch of the same erasure scope.
- **The all-holder and effective-key proof.** `KeyDestructionProof` requires, per holder, its observed stop and its key release, and per effective unwrap path its destruction. It also requires the observed root-key exclusion. `proofCoversFreeze` checks that it covers every inventoried holder at the freeze's scope and epoch.
- **Redaction.** `Redaction` under a shared key is `claim:'partial'`, with access denied, best-effort cleanup and a stated residual. Only an item keyed independently from its first write claims `erased`, and then with its proof.
- **Protected roots.** `ProtectedRoot` always carries `backup.excluded: true`, and states whether the platform's exclusion was observed.
- **The copy candidates (REQ-ARCH-211, C0 slice; the Q22/X3 choice stays gated).** `CopyReservation` and `CopyAlias` are X1's `CopyManifest`, renamed because the glossary admits no bare "manifest" (A3:616). It is the fresh-target-key, authenticated alias with its equality attestations and the authenticated source head. `SameKeyRewrap` states one erasure domain, so a rewrap across two has no form, and it keeps the keyed digest. No record has a member that rewrites or replaces a hash.
- **The `Keystore` port.** `seal(scope, epoch, plaintext)`, `open(ref, ciphertext)`, `destroy(freeze)` (answering with the proof) and `close()`. Every expected failure is a `Refusal`, and no call returns a key.

## Consequences

- T32, T50 and T33 implement these without declaring a second type (T6's census).
- The REQ-ARCH-210 HOST leg (LV-08 at GATE-LIVE-1) observes the real platform root exclusion and zeroization (D-T11-3).

## Alternatives considered

- **A schema-only epoch rule.** JSON Schema cannot compare two records' epochs, so the guard is a pure contract function, like T9's rules.
- **Keeping X1's `CopyManifest` name.** It fails the glossary lint in an exported identifier and a schema id.

## Revisit trigger

X3 or Q22 selects the cross-custody construction. Other triggers: T50 needs a keystore call this port lacks, such as key rotation or a holder lease; or a platform proves root exclusion differently.
