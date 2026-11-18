# ADR-189: Destroy, the KEK ratchet and the destruction receipt

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T50
- **Requirement ids:** REQ-SEC-430, REQ-SEC-431, REQ-PLAT-530, REQ-SCOPE-108 (shared decision SD-123)
- **Spec:** §8.2 and §2.6 (D2, the separate keystore database, and X1 §7's freeze, quiesce, destroy, cleanup order); S4 §5.2–§5.4 and §5.8 (S4:904–931, :1005); L6 §6.2–§6.4 (L6:456, :478–:480, :491, :508); R2 §7.4; X1r1 `event-body-contracts.md` `ledger-erasure-applied`; ADR-058, ADR-140, ADR-141, ADR-161

## Context

SD-123 is this ticket's: destroy, the KEK ratchet, the destruction receipt and the extended `ledger.erasure.applied` fields. Five things are open in the sources:

- **The proof.** The contracts port's `destroy(freeze)` answers with ADR-058's all-holder and effective-key proof. That proof names ledger records (each holder's stop and release, each destroyed key path) and an observed root exclusion. The keystore has no ledger edge, and a C0 build context never observes the platform's backup exclusion.
- **Recovery.** S4 §5.3 orders the ratchet: pending KEK, one re-wrap transaction with the header, delete, zero-fill. It leaves the file layout of "pending" to the provider. A pending KEK named like a committed one cannot be told apart at recovery, so opening a stale keys.db copy over the live custody root could delete the live KEK.
- **The completions.** REQ-PLAT-530 distinguishes applied, blocked, escrow-pending and boundary-qualified completion. C0 admits only `no-escrow` (REQ-SEC-432).
- **The body.** `ledger.erasure.applied` is a registered `ledger` kind with every field unknown. R2 gives it `{ scope, reason, by, counts }`, S4 adds `state`, `escrowPending` and `kekEpoch`, and X1r1 names a receipt and residuals.
- **The graph.** AC6 asks that a destroyed scope's content stop decrypting while the chain verifies. The chain verifier is `ledger`'s, and `keystore`'s graph row lists `contracts` only (row 54), so neither suite can import the other (ADR-048).

## Decision

- **Two calls.** `CustodyKeystore.destroyKeys(freeze)` is S4's destroy: it destroys the scope epoch and answers with the custody destruction receipt. The contracts `destroy(freeze, options)` answers with the proof from `DestroyOptions.evidence` (`DestructionEvidence`): each holder's stop and release records, the observed root exclusion, and a recorder. It runs `destroyKeys`, has the recorder commit the receipt, and builds the effective keys from it: the destroyed scope-key row and the retired KEK epoch, each `destroyed` by the recorded receipt. Without evidence it destroys nothing (`destruction_evidence_required`). It refuses `root_exclusion_unobserved` and `destruction_holders_unproven` before anything is destroyed, and `scope_in_use` and `ratchet_pending` after. The parameter widens `CallOptions`, so the contracts seam is unchanged.
- **Destroy.** The port first zero-fills its own copies of the scope epoch's keys and returns their leases. Custody counts the leases it still serves for that scope epoch:
  - with any, it records a `blocked` receipt, and new releases then refuse `scope_frozen`;
  - with none, it deletes the scope-key row and records an `applied` receipt in one transaction, runs `wal_checkpoint(TRUNCATE)` and ratchets.

  The receipt is the deletion journal: a released, sealed or opened key for a destroyed scope epoch refuses `scope_destroyed`.
- **Holders are counted per custody.** The custody child serves every port over its roots, so it sees them all. In the in-process mode each port is its own custody, so the erase coordinator's freeze and quiescence (L6 §6.3 step 3; T83) stop other holders first. The custody check is defence in depth, as L6:478 says.
- **The ratchet.** Inside the write lock, custody writes `kek-<e+1>.pending`. It re-wraps every live row (scope keys, secrets and masters), moves the header and marks every `applied` receipt `ratcheted` in one transaction, which batches every erasure pending at the time. It then promotes the pending KEK by an exclusive copy, synced, and retires the pending file. Last, it overwrites the old KEK with zeros, syncs and unlinks it, syncs the directory, and zero-fills its buffer.
- **Recovery by the header epoch.** On open:
  - a pending KEK of the header epoch was committed, so it is promoted;
  - a pending KEK of the next epoch never was, so it is retired;
  - every older KEK file is retired;
  - a committed KEK newer than the header is never touched, and a KEK is never overwritten.

  A row is inserted only under the header's epoch, and `sync()` follows another process's ratchet. A repeat `destroyKeys` completes a ratchet a crash interrupted.
- **The receipt.** `DestructionReceipt` fixes the destruction facts at the first call for a scope epoch: id, scope, epoch, freeze, key row and KEK epoch. Its `digest` covers only those facts. The status is computed when the receipt is read:
  - `blocked`: a holder blocked it;
  - `applied`: the ratchet is pending;
  - `escrow-pending`: the ratchet is done, but the last ledger-backup check is `unverified` or `violated`, so an old KEK may be reachable outside custody (L6 §6.4: unknown escrow withholds complete);
  - `boundary-qualified`: the backup set is verified, but the roots' platform exclusion is unobserved.

  `residuals` names what withholds `complete`, which custody alone never claims at C0. `wal-not-truncated` is a residual when a checkpoint was busy.
- **The body.** `heniochos/ledger/erasure-applied@1` (`ErasureAppliedBody`, exported from `contracts/authority`, which already reaches `ErasureScopeRef`) carries:
  - R2's members: `scope`, `epoch`, `reason` (a bounded snake_case code, as L6's `ReasonCode`; contracts' `Reason` is unbounded, so the registry generator refused it), `by` and `counts`;
  - S4's members: `state`, `escrowPending` and `kekEpoch`;
  - REQ-PLAT-530's members: `completion`, `receipt` (the digest), `ratchet` and `residuals`.

  A blocked destruction applied nothing and has no such record (`erasure_not_applied`). The kind-fields line states it, and `pnpm registry` derives its size. `keystore`'s `erasureAppliedBody(receipt, { reason, by })` builds the body, and `ledger`, the kind's owner, appends it (T71, T83).
- **AC6 across the missing edge** (T41's pattern, ADR-161; no new edge kind, as in ADR-183, ADR-185 and ADR-188):
  - The keystore suite shows that the real destroy stops the content decrypting, through the port and from a pre-erasure copy, in both placements.
  - The ledger suite shows the chain verifying, unchanged, after a stand-in of the contracts `Keystore` seam drops the scope epoch's keys and answers `scope_destroyed` as the keystore does.
  - The two first meet on the composed LV-08 run (D-T50-2).
- **Crash injection.** `openCustody` takes internal `CustodyHooks` (never exported from the package). A hook that throws at a `CUSTODY_STEPS` point stands in for the process dying there.

## Consequences

- T83 calls `destroyKeys` after quiescence, records the receipt and `ledger.erasure.applied`, then asks `destroy` for the proof with the records it holds. T71's ledger erasure maps an `unavailable` read carrying `scope_destroyed` to `erased` with its record.
- The `keystore.*` facts (`scope.destroyed`, `kek.rotated`, `master.rotated`, `backup.exported`, `restore.applied`) are returned as values. No recorder appends them yet, and their kinds' fields stay unknown (D-T50-4).
- A KEK file is never overwritten or deleted unless it is older than the header's epoch, so a stale keys.db copy opened over the live custody root cannot destroy the live KEK.
- This deviates from the S4 §5.7 interface, for REC.2: `destroy` returns the receipt rather than `{ state, ratchet, escrowPending }`, and is named `destroyKeys`; the proof stays the contracts `destroy`.

## Alternatives considered

- **Return the proof from `destroyKeys` with fabricated record references.** No record exists for custody to name, so the proof would be false.
- **Widen `DestroyResult` in contracts.** A breaking `contracts` change would move every peer range, for what an options widening carries.
- **Retire every KEK file but the header epoch's at open.** A stale copy at a lower epoch would then delete the live KEK.
- **Restore by replacing keys.db.** It deletes the WAL and shm under any other open connection; ADR-190 restores in place.
- **A dev edge between `keystore` and `ledger`, or a tooling test importing both.** Outside the graph (`r0.edge-not-in-graph`) and outside every package's dependency set.

## Revisit trigger

T83 needs custody to know holders across processes in the in-process mode. Or a provider other than `kek-file` makes "pending" a native state (C1). Or an escrow profile makes `escrow-pending` mean recoverable escrowed epochs (REQ-SEC-432's C1 slice). Or the composed LV-08 run shows the two suites' seam behaviour disagreeing.
