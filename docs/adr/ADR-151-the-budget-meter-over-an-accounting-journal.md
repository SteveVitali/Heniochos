# ADR-151: The `BudgetMeter` over an `AccountingJournal`, its kinds and the C0 refusals

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T36
- **Requirement ids:** REQ-OBS-306, REQ-OBS-308, REQ-OBS-310, REQ-OBS-311, REQ-OBS-316, REQ-OBS-322, REQ-OBS-323, REQ-OBS-324, REQ-OBS-325, REQ-OBS-327 (shared decision SD-066; consumers T39, T40, T43, T59, T64, T94)
- **Spec:** §5.3; §2.6 (D1, the run store's transaction); T3 §3.4, §3.5, §4.1–§4.5, §5.4; X1r1 `canonical-event-registry.csv`:42, :53, :94; T10's seam (ADR-053), T9's `evaluateClosure` (ADR-050), T34's values (ADR-146), T21's kind-field input (ADR-105)

## Context

T10 declared the `BudgetMeter` seam in `contracts/run` over its records (`ReservationRequest`, `AccountingAdvance`, `ReservationSettlement`, `FundingState`, `InFlightBound`, …), each resolving to X1's `ControlOutcome`. T36 implements it for one C0 run. T3 §4.1 gives the meter an injected `AccountingJournal` with declared capabilities. A memory journal and a ledger-backed one must pass one suite. The meter must reserve before dispatch, conserve `available = A − C − R`, move the cursor and the balance together, hold uncertain costs, and protect closure capacity. T3 §4.3's corrections, carve restore and the post-terminal stream are later slices that C0 refuses. The X1 registry already places `budget.account.opened`, `budget.account.reconciled` and `budget.reservation.held` on the control stream, with the owner `accounting/guard`, which names no part. It places `budget.reservation.made`, `.released` and `budget.usage.consumed` on the run stream, as the guard's facts (K1's taxonomy). The kind-field input cannot add a kind or change a row's streams.

## Decision

1. **The meter is a fold over the journal.** `createBudgetMeter(config, { journal, commit, reader? })` implements `contracts/run`'s `BudgetMeter` and adds no second seam declaration. The C0 operations beyond the seam are on `AccountMeter`: `open`, `reserveClosure`, `hold`, `reconcile`, `restore` and `late`. Each balance is a fold over the journal's committed entries, so a meter over the same journal in another process reports the same `FundingState`. The journal arbitrates every compare-and-set: an entry commits only at the account revision it names. Two calls at one revision get one acceptance and one `revision_stale`.
2. **Operations and replay.** Every committed record carries its `OperationRef` and a scoped `RequestCommitment`. A replay with the same request returns the first receipt (`replayed: true`); a replay with another request is refused `operation_conflict`. The commitment is a keyed digest made by an injected `RequestCommitter`, because a request digest is keyed per scope. `requestCommitter(key, epoch)` builds one over a key of at least `MIN_KEY_BYTES` bytes, and the composition binds the scope's key. Refusals change no balance and write nothing: normal work and diagnostics never spend journal capacity. A refusal's `fence` is the account's head record, the state it was decided at. A request carries its `expectedRevision` and a revision's state never changes, so re-evaluating a refused request at that revision refuses it again.
3. **Balances.** Only additive keys (counters) are reserved. `available = A − C − R − P`, where `P` is the closure capacity still in the four pools. `C` takes all recognized consumption: the part moved out of the reservations and the uncovered excess. The excess is also kept as `observedOverrun`. `balances(FundingState)` gives authorized, consumed, reserved, closure and available, with the overrun and the deficit apart, and never clips one into another. An account step whose `overrun` sits beside unconsumed reservation, or whose `consumed` exceeds the reservations, is refused `advance_split_invalid`. At C0, consumption leaves the open reservations in reservation order: one run, with no split funding.
4. **The conserved cursor.** `account` checks a contiguous suffix `(from, through]` of the owner run's stream: the positions dense, the last hash equal to `through`'s, and with an injected `LedgerReader`, every record committed as named. The cursor, the source range (the two heads, a record count and the digest of the references) and the balance transfer go in one `budget.account.reconciled` record. A range at or below the cursor is a no-op, so a duplicate range is applied once. A `from` past the cursor is `range_gap`, one before it `cursor_stale`, and a different hash at the cursor `cursor_mismatch`.
5. **Uncertain costs.** `hold` records `budget.reservation.held` with one of five causes: abort, crash, lost receipt, erased evidence, inbox expiry. The reservation stays in `R`, and `settle` refuses it `reservation_held`. `reconcile` posts the authoritative consumption and releases only the capacity it proves unused. The two must be disjoint: their sum may not exceed what is held, or it is refused `reconciliation_not_disjoint`. Any remainder stays held. `settle` of an open reservation needs proof records the cursor has already accounted (`settlement_unaccounted` otherwise), and releases the remaining amount once.
6. **Closure.** The account opens with four closure pools (failure, skip, hold, release), each sized on its own and carved out of `A`. Normal work never draws them (`budget_exhausted`). `reserveClosure` draws one pool only (`closure_capacity_exhausted`), and a release returns to that pool. `admitClosure(capabilities, profile, demand)` refuses `journal_limits_unknown` when the journal states no limits. It refuses `closure_maximum_unknown` for any declared transition with an unknown maximum, demanded or not. Otherwise it applies T9's `evaluateClosure` against the journal's limits. `closeResult` closes a post-dispatch result inline when its record fits, and otherwise by a bounded reference (the authoritative receipt, its digest and size). It takes the result, never the producer.
7. **The C0 refusals.** `transfer` is refused `transfer_unsupported`, because carves are C1 (REQ-OBS-307). `correct` is refused `correction_unsupported` (REQ-OBS-310), `restore` `carve_restore_unsupported` (REQ-OBS-311) and `late` `post_terminal_unsupported` (REQ-OBS-323). A released reservation is never re-reserved (`reservation_closed`). No journal claims `atomicTransfer` or `postTerminalEvidence`.
8. **The dimension laws.** `DIMENSION_LAWS` gives each of T3's 24 dimensions one kind:
   - a counter (calls, steps, spawns, approvals, tokens, money, instance and CPU time, bytes, requests, events, byte-time) adds;
   - a gauge (retained storage and the live slots) takes the high-water mark;
   - `depth` is a path: a child narrows strictly, and siblings take the deeper;
   - `wall_ms` is a deadline: it takes the earlier, and a child's never passes its parent's.
9. **The projection.** `accountingProjection` is the one public view: balances, reservations (held exposures and the in-flight bound), and the run's exclusive and inclusive scopes.
   - Each scope is a set of disjoint original charge identities (T34's `usageCharge` and `purposeLines`), with the served identity, purpose, per-field basis and coverage.
   - Each dimension has a typed total, `unknown` or `missing` while any charge is; an exact known subtotal; and the unresolved count.
   - At C0 the inclusive scope adds no descendants. C1's rollups use the same rule.
10. **The kinds.** `budget` states three registered control-stream kinds through `kind-fields.json` (ADR-105). It is their owner, because X1's `accounting/guard` names no part and §5.3 makes `budget` the journal's sole writer:
    - `budget.account.opened`: the account, owner, allocation and pools;
    - `budget.account.reconciled`: every compare-and-set step, as `reserve`, `account`, `reconcile` or `release`;
    - `budget.reservation.held`.

    The bodies are `contracts` sources (`heniochos/budget-account-opened@1`, `-account-reconciled@1`, `-reservation-held@1`) over a bounded account vector (24 keys, 128-digit amounts) with at most four evidence references. `pnpm registry` derives their maxima (21,396, 18,059 and 14,307 bytes), each under the stores' 65,536-byte record limit, so a closure profile can admit them. The ids are flat because `contracts`' run-seams test holds every `./run` record id flat. The reservation is a reconciled step, not `budget.reservation.made`, because the registry puts that kind on the run stream as the guard's fact (T43, T64).

## Consequences

- `contracts` goes to 0.17.0: three new exported body types, a breaking-sized minor, so every peer range moves to `^0.17.0`. `budget` goes to 0.2.0.
- The meter keeps no state the journal does not hold, so T39's in-doubt recovery and T40's run-close settlement read one source.
- Refusals are not journaled. A refused request is reproducible from its revision, but an operation id refused in one process can be re-evaluated in another. That is safe, because the request fixes its expected revision, unless it named a revision the account had not reached yet.
- The C0 account funds one run and attributes consumption in reservation order. T43's guard decides which reservation a call consumes, and C1's carves need per-reservation attribution.
- The registry tooling test now allows a stated owner only where the census owner names no part, and only as a part id.

## Alternatives considered

- **New `budget.*` kinds for reserve and release on the control stream.** Refused: the kind-field input cannot register a kind, and the registry has `budget.reservation.made` on the run stream.
- **The W3 `budget.window.*` kinds.** They are on the control stream, but they are fleet windows (W3) and would misname a C0 run's reservation.
- **Journaling refusals.** This would make them durable across processes, but any caller could spend journal capacity by provoking refusals (T3 §5.4: diagnostics cannot spend closure capacity).
- **A meter that caches balances apart from the journal.** Its state could diverge from the record a takeover reads.

## Revisit trigger

C1's child and controller carves (REQ-OBS-307, -309) or REQ-OBS-310's correction slice landing, which need per-reservation attribution and the correction body. X1 or T43 registering a control-stream reservation kind. A store whose record limit is below a body's derived maximum.
