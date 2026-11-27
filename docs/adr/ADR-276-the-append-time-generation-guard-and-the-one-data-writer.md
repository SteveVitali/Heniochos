# ADR-276: The append-time generation guard, its fallbacks, and the one `data.*` writer

- **Status:** Accepted
- **Date:** 2026-11-27
- **Ticket:** T83
- **Requirement ids:** REQ-PLAT-527, REQ-PLAT-528, REQ-PLAT-529, REQ-PLAT-531; gap MAP-AUTH R6 and R7 (class 2); SD-124 owned; SD-057, SD-060 (T23), SD-061 (T25) and SD-071 (T71) consumed
- **Spec:** §8.5; L6 §6.3 step 2 ("Every existing writer validates this epoch at append, not only when acquiring its handle"; the narrowly authorized bookkeeping lane) and step 3 (the durable cancellation hold); L6:469 (one governance writer); ADR-103, ADR-241

## Context

T71 records the freeze (`data.erase.frozen`) but blocks nothing with it: ADR-241 leaves "blocking new content in a frozen scope" to T83's append guard. L6 asks every writer to check the frozen generation at each append, while a metadata-only bookkeeping lane stays open for cancellation, stop and erasure. Until X3's suspended-to-cancelled transition exists, L6 says a durable cancellation hold blocks resume rather than pretending it settled. L6:469 gives the `data.*` facts one governance writer (gap MAP-AUTH R6). Any caller can take `RunLedger.system()` or call `transact`, and all system-stream records are attributed to producer `ledger`, so the producer alone cannot tell the governance module from another writer.

## Decision

- **Where the guard lives.** It is in `transact` (packages/ledger/src/ledger.ts, `guard`), with the pure rules in `packages/ledger/src/guard.ts`. It runs at every commit of every writer: run writers, `createRun`, `acquire`'s takeover, direct `transact` groups and the system writer, after the drafts are prepared and before the store commits.
  - It reads the system stream's freezes (`frozenKeys`): each freeze's scope and its copy scopes, at the scope epoch.
  - It reads them at the committed head, or for a system-stream group at the head that group expects. So a copy and a freeze serialize on that stream's compare-and-set.
- **The rules in a frozen scope.** A run group there is admitted only on the fenced bookkeeping lane (`ERASURE_LANE_KINDS`):
  - the kinds are the terminals, `ledger.run.resumed` with no resume facts, `ledger.run.suspended`, `ledger.turn.closed`, `ledger.step.closed`, `kernel.interrupt.applied`, `effects.effect.settled`, `effects.effect.resolved`, `sandbox.fence.applied` and `authority.approval.resolved`;
  - captured content is admitted only in a terminal's own slots, such as a cancel's reason.

  Everything else is refused `envelope_invalid{scope_frozen}`: content, an effect intent or dispatch, a settle carrying content, a header (a new run, child or fork), and any other kind. A `data.copy.reserved` or `data.copy.published` that names a frozen source or destination is refused the same way.
- **The fallbacks taken (gap MAP-AUTH R7).**
  1. **The check is at every append**, not only when a writer takes its handle.
  2. **The durable cancellation hold.** A takeover that carries a resume's facts, and an unpark, are refused `erasure_hold`, and `acquire` returns that as `unavailable{erasure_hold}`. The hold is derived from the freeze record, so it survives a restart. It stays until the erasure cancels the run through the lane's plain takeover. T41's resumer `cancel` passes resume facts, so it waits on the hold too; the erasure cancels every run of the scope itself.
  3. **A run group that races the freeze's commit** passes the check against the earlier head. It is covered by the freeze's holder inventory: T71's erasure re-quiesces, and destroys keys only after that holder's observed stop, so what it appended is erased with the scope.
- **The one writer (gap MAP-AUTH R6).** `data.*` kinds are admitted only from the governance module's system writer.
  - `governanceSystem(ledger)` (ledger.ts) hands it out through a per-ledger capability that `index.ts` does not export and the package's export map does not reach.
  - `governance.ts` and `erase.ts` alone take it; `test/erase.test.ts`'s census holds that.
  - Any other system writer, a `transact` group under any producer, and a hand-rolled `_<owner>` producer are refused `owner_mismatch{governance_writer_only}`. A run stream refuses the kinds already (`stream_not_allowed`, `system_stream_only`).
  - T71's stale-writer check in `governance-cases.ts` now uses `ledger.redaction.applied`, because a `data.*` draft from a stale public writer is refused by this check before its fence is.
- **Owner reading (for REC.2):** the registry's `data-governance` names no part, so the producer is `ledger` and the one writer is its governance module.

## Consequences

- A frozen scope admits no new captured content, effect or run, through any of the ledger's paths. The lane still closes runs, settles effects as unknown or abandoned, and records fence rows.
- Each commit reads the system stream's head once, and folds the stream again only when its head moved. That is the same fold content reads already use.
- REC.2 readings: a cancel's reason content is admitted in a frozen scope; the hold refuses T41's `cancel`; the race is covered by the observed stop, not by a cross-stream compare-and-set.

## Alternatives considered

- **A cross-stream compare-and-set on the system head for every run commit.** Rejected for C0. The store's commit checks one expected head per written stream, and the observed-stop rule already covers the race.
- **Refusing at `acquire` only.** Rejected. L6 requires the check at each append, and a writer taken before the freeze would otherwise write on.
- **A producer-based writer check.** Rejected. Every system-stream record is producer `ledger`, so a producer names no module.

## Revisit trigger

X3's suspended-to-cancelled transition lands. Other triggers: a store with a cross-stream conditional commit; a C1 part that must write a `data.*` fact; or T84's resume gate taking over the hold.
