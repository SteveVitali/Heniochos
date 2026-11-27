# ADR-278: Restore under recovery hold, the hold's one exempt lane, and the restored store's own streams

- **Status:** Accepted
- **Date:** 2026-11-27
- **Ticket:** T84
- **Requirement ids:** REQ-PLAT-514; D-T71-7 (owned); D-T70-9's restore path; SD-123 (T50) and SD-125 consumed
- **Spec:** §8.5; L6:660; L6 §4.4 (L6:324, the restore barrier) and §6.4 (L6:504–513); L5 §4.3 ("Restore is not ordinary crash recovery"); ADR-243, ADR-276

## Context

T71 restores a SQLite backup into a new StoreId and derives the recovery hold from the recovered streams, refusing every write (ADR-243). It leaves two things to T84 (D-T71-7):
- the hold's release, a recorded operator decision that the held store would itself refuse;
- the restored store's own streams. The SQLite store keys a stream without its scope, so a new control stream there, the system stream first, would share a recovered stream's key.

REQ-PLAT-514 and L6 §4.4 ask that a restore start under fresh installation and credential generations, with the source fenced or proven retired before any write-capable admission, and the deletion journal checked before recovered content is exposed. No historical authority may be inferred, and an absent dispatch may not be read as no effect. `ledger` has no edge to `keystore`, the kernel or the host.

## Decision

- **The hold record** (`Governance.holdRestored`). It is recorded once by a restored store still in hold, under current authority for `data.policy`. It is a `data.policy.changed` whose `change` is `recovery_hold` (ADR-277) and names:
  - the StoreIds the restore came from;
  - a fresh installation generation, a UUIDv7 minted at the hold;
  - custody's new credential generation, from the injected `RestorePorts.credentials(installation)`. The composition binds keystore's restore, which regenerates the masters, so a pre-restore token is refused `master_rotated` (T50);
  - the source's fence, from `RestorePorts.source`: `fenced` with its evidence digest, or `unproven`;
  - the latest deletion journal check;
  - the count of recovered runs still open.
  A repeat answers the same hold.
- **The deletion journal.** `RestorePorts.journal` gives the source store's latest system-stream records, or `unavailable`. A journal that is not a source store's system stream is refused `journal_mismatch`. Every `ledger.erasure.applied` scope epoch and `ledger.redaction.applied` digest it holds that the restored index lacks is carried into the hold (at most 16 scopes and 64 digests). The restored ciphertext those entries reach is deleted in the hold's own commit; the ledger's ciphertext rule now admits a `recovery_hold` beside erasure and redaction records. `foldSystem` reads the carried entries as erased and redacted, so content reads answer `erased` or `redacted`, never the backup's bytes.
- **The recovered journal.** The ledger's system index, and so its content reads, the governance module and the gate, folds a restored store's recovered system streams before its own (`systemStreamsOf`, `systemIndexOf`). What the backup itself erased stays erased.
- **The one exempt lane** (sqlite.ts). A held store admits a commit only when every write is on its own system stream and every record is a `data.policy.changed` whose change is `recovery_hold` or `recovery_release`; everything else stays refused `recovery_hold`. The hold lasts until a `recovery_release` record. That is read back from the records on every open and set after its commit, never stored as a flag, so ADR-243's derivation is kept.
- **The release** (`Governance.releaseHold`). It is the operator's recorded decision under current authority, naming the hold and a reason code. It is refused `hold_missing` with no hold, `journal_unavailable` when the journal was unavailable at the hold, and `source_unfenced` when the source was not proven fenced. A refused or unreleased store stays held; the operator restores again once the fence or the journal is available.
- **Own streams.** In a store that holds recovered streams, a control stream of the store's own scope is keyed under its StoreId (`store/<StoreId>/…`). A run or recovery stream keeps its key, because it is keyed by a run id, which never repeats, so recovered runs are still read by their ids. The restored store's system stream, admissions, accounting and other control streams are therefore new streams, and none folds a recovered record as current. A store that was never restored keys every stream as before.
- **No historical authority, no absent-effect inference.**
  - The policy folds only the store's own system stream, so a recovered override or restriction confers nothing.
  - The gate refuses every recovered run `restored_run`, at start-up and at resume, before and after the release, and the sweep lists it `gate_refused` and never advances it. A recovered run's effects stay as the backup recorded them and are never reissued from it.

## Consequences

- AC3 is fixture-verified on SQLite (packages/ledger/test/restore.test.ts). T71's restore case and the stores' conformance suite pass unchanged on both stores. The LV-08 legs are D-T84-1, and the ports' bindings D-T84-5.
- D-T71-7 is closed. D-T70-9's restore path gains the fresh generations under hold, and its LV-08 leg stays owed.
- `ledger` is 0.14.0, breaking-sized: `Governance` and `GovernanceDeps` gained members, and `redact`'s result its suppression and assurance. No ranged dependent exists, and every ledger edge is `workspace:*`.
- **For REC.2:**
  - The hold's terms ride `data.policy.changed`, not `identity.restore.held`.
  - The installation generation is a minted id beside the new StoreId.
  - Recovered control-stream content is not scanned for carried erasure, only run and recovery streams, and a residual stays.
  - A held or unreleased restore is restored again rather than amended.
  - Recovered nonterminal runs are refused rather than reconciled one by one at C0.

## Alternatives considered

- **Key recovered streams under their origin store.** Rejected. It rewrites T71's restored rows and every lookup of a recovered stream.
- **A schema step with a hold column.** Rejected, as in ADR-243: a fresh file starts at step 1.
- **Copy the source's erasure records into the restored journal.** Rejected. Each copy would restate a custody receipt the restored store never received; the hold names the entries it carries instead.
- **Release by the maintenance fence.** Rejected, as in ADR-243.

## Revisit trigger

A C1 store tier restores, or X3 defines per-run reconciliation of recovered runs. Other triggers: REC.2 states `identity.restore.held`; or the composed run (T94, LV-08) binds the ports and finds a step this order misses.
