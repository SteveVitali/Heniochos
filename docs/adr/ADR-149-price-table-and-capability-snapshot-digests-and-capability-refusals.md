# ADR-149: Price-table and capability-snapshot digests, and capability refusals

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T35
- **Requirement ids:** REQ-KRN-332, REQ-KRN-328, REQ-DX-152 (its C0 slice: cache facts and the strict echo) (shared decision SD-083; consumers T51, T94)
- **Spec:** §6.1; K4 §3.6 (sources and refresh), §3.7 (K4:534–549) and §8 (price table and capability snapshot, K4:919); U1:1400; Amendment 1 §3.4.2 (HOST-01i); `PlanBinding.bindings` (T12, T26)

## Context

K4 §8 makes the price table and the capability snapshot plan bindings, recorded by digest before the first model call. T12's `PlanBinding.bindings` already has `priceTable` and `capabilities` digests, which `compose.plan.bound` carries. A run keeps the table it started with, and a refresh is a new table with a new digest (K4 §3.6). K4 §3.7 makes the capability record the way the model part refuses instead of degrading. HOST-01i's admission step needs that refusal over the recorded snapshot.

## Decision

- **Digests.** `capabilitySnapshotDigest` is the digest of the snapshot's records, in order. The table's digest is ADR-148's.
- **`bindSnapshots(prices, capabilities)`.**
  - It refuses a table whose digest is not its entries', an ambiguous table, and a snapshot with two records for one model (`capability_snapshot_ambiguous`).
  - It returns `bindings`, the two digests in `PlanBinding.bindings`' shape, which the composer (T51, T94) records in `compose.plan.bound` before the run's first model call.
  - It also returns deep-frozen clones of both. The run prices and checks against these, so a later change to either source changes nothing in the run, and its recorded digests stay true for its lifetime. `capabilitiesOf` returns the bound record for a model, or `undefined`: no record means unknown capabilities, never assumed ones.
- **`checkNeeds(capabilities, needs)`.** It refuses the first need whose fact is `false` with `capability_unsupported`, naming the capability in the reason and the path. A fact that is `unknown` is returned in a list, neither refused nor assumed. The needs are capability paths: tools, forced choice, strict schemas, freeform, deferral, cache, native compaction, mid-conversation system, sampling fields and reasoning modes.
- **`checkRequest(request, capabilities)`.** It refuses a record for another model (`capabilities_mismatch`). It derives the request's needs and checks them, then checks the reasoning effort and display, the cache directives against `maxBreakpoints` and the TTL classes, and the output cap against the known limit.
  - It returns the strict mode, requested and applied (REQ-DX-152's C0 strict echo). Applied is `true` when the record says strict schemas are supported, and `unknown` when the record does not say.
  - A request needing a capability the record marks unsupported is refused; it is never sent downgraded.
- **No real snapshot ships.** The fixtures declare a fictitious model's capabilities (`source.declared`). The real Claude Haiku 5.5 snapshot is D-T35-3's: it records only what a cited source, probe or declaration states, and leaves the rest `unknown`.

## Consequences

- T51 and T94 record `bindings` in the header group, and T64's admission calls `checkNeeds` over the bound snapshot for HOST-01i's run settings.
- The refusal code is `capability_unsupported`, not K4's `invalid_request` class. A refusal here happens before dispatch and is no provider error, and K1's admission maps it to `refused/unsupported_requirement`.

## Alternatives considered

- **Record the digests inside `model.call.requested`.** X1 §8.4 keeps them in the plan bindings for plan runs. A call's estimate already names the price record it used.
- **Treat an unknown fact as unsupported.** That would refuse every model whose catalogue is silent. REQ-KRN-328 keeps unknown unknown.
- **Treat an unknown fact as supported.** That is the silent downgrade the requirement forbids, once the provider ignores it.

## Revisit trigger

A profile (C1, REQ-KRN-324) states capability predicates. Other triggers: an offline plan (REQ-KRN-330) binds snapshots from a store; a probe result format lands (T44, T45); or T64 needs a need this list lacks.
