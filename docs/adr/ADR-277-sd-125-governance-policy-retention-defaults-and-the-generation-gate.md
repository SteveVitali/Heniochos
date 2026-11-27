# ADR-277: SD-125, the governance policy's retention defaults, its versioned changes, and the generation gate

- **Status:** Accepted
- **Date:** 2026-11-27
- **Ticket:** T84
- **Requirement ids:** REQ-PLAT-523, REQ-PLAT-524, REQ-PLAT-525, REQ-PLAT-526, REQ-PLAT-532; SD-125 owned; SD-038, SD-195 (T13), SD-110 (T31), SD-124 (T83) consumed
- **Spec:** §8.5; L6:669–672, :678; L6 §6.2 (L6:425–472, bounded policy defaults), §6.3, §6.5 (the redaction cascade and the partial-item limit); ADR-078, ADR-275, ADR-276

## Context

REQ-PLAT-524 asks for finite, purpose-linked retention defaults with their rationale for captured content, metadata, sessions, datasets, exports and backups. REQ-PLAT-525 restricts overrides to authorized, finite, versioned decisions under deployment ceilings, with restrictions reviewed separately. REQ-PLAT-526 asks for a check of retention and erasure generations before start-up access and resume, with no read or suspension extending an expiry. T13 left the check as an injected seam, `ResumeGate`, for `ledger` governance to implement (ADR-078). REQ-PLAT-532 asks that a redaction suppress the summaries it feeds, and that a granular backup-wide cryptographic-erasure claim be refused while a retained shared key can decrypt old copies.

`ledger` imports only `contracts`. T83's freeze, erase operation and append guard are what a gate must read, and they must not change. The registry has `data.policy.changed`, `data.retention.expired` (owner `data-governance`, which names no part) and `ledger.retention.applied`. Only the governance module writes `data.*` (ADR-276).

## Decision

- **The defaults** (`RETENTION_DEFAULTS`, packages/ledger/src/retention.ts). Each class in `RETENTION_CLASSES` (contracts/authority) has a whole number of days, the immutable fact it counts from, a purpose code, a deployment ceiling and its rationale. The values are L6 §6.2's proposals:
  - `content` 30 days after closure, never past the 90-day ceiling after capture;
  - `metadata` 90 days after closure, or after creation while open;
  - `sessions` 30 days; `datasets` 90 (ceiling 365); `exports` 30 (ceiling 30); `backups` 7 (ceiling 30).
  `DEFAULT_RETENTION_CEILINGS` derives the ceilings, and a composition can bind its own.
- **The policy.** `GovernancePolicy` (L6's name) is folded by `foldPolicy` from the store's own system stream: its version, each class's days with the deciding record, the ceilings, the restrictions and, for a restored store, the recovery hold (ADR-278). The first version is the digest of the defaults and ceilings. Each change's version is the digest of the version it was decided on and the change.
- **One body, one kind.** `data.policy.changed` is stated over `heniochos/ledger/policy-changed@1` (contracts 0.32.3, additive; audit, C0, no content slot, 18,294 bytes). Its `change` is one of `retention`, `restriction`, `recovery_hold` or `recovery_release`. The kind is a `data.*` fact, so the existing one-writer rule makes the governance module its only writer, and T83's guard is unchanged.
- **Overrides and restrictions** (`Governance.override`, `.restrict`). Each first asks the injected `GovernanceAuthorize` for current authority on the registered principal action `data.policy`, naming the change kind and the scopes. A refusal appends nothing.
  - An override is refused `policy_version_required` without a version, `policy_version_stale` when the policy moved on, `retention_unbounded` unless its days are a finite whole number, and `ceiling_exceeded` above the ceiling. The version is re-read under the governance writer before the append.
  - A restriction is its own decision. The authority sees `change: "restriction"`, so a composition can review it under a separate rule. It holds one scope of the store until a finite review instant at most `RESTRICTION_REVIEW_DAYS` (90) ahead, and is refused `review_unbounded` otherwise.
- **The gate** (`createGenerationGate(ledger, { clock, ceilings })`, a `ResumeGate`). It reads the records at each check and appends nothing. In order, it refuses:
  - `request_invalid`, then `recovery_hold` while the store is held;
  - `restored_run` for a run of another store, or one whose records name another store;
  - `run_unknown`, then `head_moved` when the request's head is not the run's committed head;
  - `scope_erased`, then `erasure_hold` for the scope epochs T83's guard treats as frozen (`frozenKeys`, so the set is never widened);
  - `retention_expired`, or `restricted_pending_review` when a current restriction holds the scope.
  Expiry is computed only from the run's first record and its terminal record, under the current policy. A read, a suspension or a check changes neither, so none extends it.
- **The sweep** asks the gate at `start-up` while listing (T42), and again at `resume` just before an advance. A refusal, or a run its reader cannot read, is `gate_refused`, and the run's children wait.
- **The cascade** (`Governance.redact`). Every summary whose `context.compaction.recorded` span covers the item, or covers a compaction over it, is suppressed in the redaction's own commit. Each suppression is a `ledger.redaction.applied` with rule `heniochos/redaction/summary-suppressed@1` and no replacement, with its ciphertext deleted, so assembly renders a typed placeholder. The result's `assurance` is `{ reads: denied, ciphertext: deleted, backups: residual }`. A `claim: "backup_wide"` is refused `shared_key_retained`, appending nothing: C0 has no per-item subkeys, so the scope key retained for the other items still decrypts the item's old backup copies (L6 §6.5's partial-item limit).

## Consequences

- AC1, AC2, AC4 and AC7 are fixture-verified on both stores (packages/ledger/test/retention.test.ts). The live legs are D-T84-1 to D-T84-4, and the composition's bindings D-T84-5.
- **For REC.2** (D-T84-6):
  - `data.retention.expired` and `ledger.retention.applied` stay unstated. Expiry is enforced by the gate's refusal, the "overdue status before next access" L6 allows a stopped C0 application. Deleting expired content, the content reads' `expired` state and the whole-run expiry anchor have no C0 producer.
  - `identity.restore.held` stays unstated. The hold's terms ride `data.policy.changed`, because the hold is a governance policy (D-T71-7), `identity` names no C0 part, and only `data.*` has one writer.
  - A restriction's separate review is a separate authority decision on `data.policy`; no new principal action was added.
  - The content bound for an open run is the ceiling after creation, its earliest capture.
  - A run of another store is refused `restored_run`.
  - Principal content reads of a frozen scope stay unrefused before erasure (D-T83-4's reading). The gate's moments are start-up and resume only.
- **D-T83-4.** At `resume` the gate refuses exactly the runs T83's cancellation hold refuses (`erasure_hold`). It is not asked for T41's `cancel`, which the append guard still holds unchanged.
- **The seam gap.** T41's resumer and T78's kernel resume take no gate. The composition must ask the gate at `moment: "resume"` before `Kernel.resume`, `runs/resume` and `Resumer.resume` (D-T84-5). Neither the resumer nor the kernel changed.

## Alternatives considered

- **Record `data.retention.expired` at the gate.** Rejected. A check that appends could fabricate an expiry while the process was offline, and L6 says none is fabricated.
- **Expiry from the last access.** Rejected. L6 §6.2 computes expiry from creation and closure, never from reads.
- **A new `data.restrict` principal action.** Rejected. It would change contracts' closed `PRINCIPAL_ACTIONS` tuple, a breaking move, when the authority can already tell the change kind apart.
- **A content-free cascade that edits the compaction record.** Rejected. Recorded events are never rewritten, and a redaction record is the existing typed removal state.

## Revisit trigger

A ticket states `data.retention.expired` or `ledger.retention.applied`, or adds a maintenance service that deletes expired content. Other triggers: REC.2 rules on the readings above; the composition binds the gate at its resume moments (T94); or a store gains per-item subkeys, which would make a granular backup-wide claim provable.
