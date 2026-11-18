# ADR-163: The C0 persisted wait: its record, deadlines as instants, the C0 trigger kinds and the start-up sweep

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T42
- **Requirement ids:** REQ-RUN-601, REQ-RUN-603, REQ-RUN-606, REQ-RUN-610, REQ-RUN-615, REQ-RUN-633, REQ-ARCH-220, REQ-POS-805, REQ-PLAT-315, REQ-PLAT-316 (shared decision SD-074; consumers T57, T78, T95; consumes SD-057, SD-061, SD-062, SD-066, SD-073)
- **Spec:** §5.1 (the C0 persisted wait record lives in `ledger`, with manual resume through the Engine); §5.2; §13.4; Appendix A's part column for the ids above; Amendment 1 item A-17 (OQ-19 item 1; R39a, R39b); R5 §2.2–§2.5, §3.3, §4.1–§4.5; K1 §7.1; L5:493–494; X1:894

## Context

R5 places waits in the run's existing record: a wait is an unresolved condition, never a suspended stack, a Promise or a queue. Several facts constrain the C0 slice.
- **No scheduler at C0.** `package-graph.csv` lists `scheduler` as C1, and its census kinds (`scheduler.wait.*`, `scheduler.timer.*`) are owned by that part. ADR-103 lets a first-party part append only its own kinds, and the census owner names a part, so `ledger` may not take those kinds over.
- **Spec §5.1** places the C0 persisted wait record in `ledger`. `ledger.run.suspended` is a census kind owned by `ledger`, with K1's `driverStop`.
- **Amendment 1, A-17.** REQ-ARCH-220's C0 slice is run-local waits only: the target acceptance TTL is the approval deadline (REQ-RUN-336), and otherwise the wait is held.
- **The sweep's home.** Appendix A names `platform` for REQ-PLAT-315 and -316. That part's package, `deployment`, is T85's and not yet built. The start-up sweep needs the store's lease rows, which only `ledger` holds, and the resume, which is `effects`' (T41). `effects` has no `ledger` edge.
- **Pending approvals.** A pending approval (REQ-POS-805) was already a durable effect state (T37's fold). T39's recovery leaves it pending, and nothing resolved it once its creating process was gone.

## Decision

1. **The wait record is `ledger.run.suspended`** (`heniochos/ledger/run-suspended@1`, stated in `kind-fields.json`, `maxBodyBytes` derived as 25,487). Its body has these members:
   - `waits`: at most 16 `heniochos/wait-record@1`, each with an `id`, a C0 `source` (a `timer` at an instant; a `hitl_response` naming the approval, its effect and the request's position; an `input` by operation id), a `tier`, a `ttl` (`{ kind: 'deadline', at }` or `held`) and optional captured `content` by reference;
   - `counters` (`heniochos/wait-counters@1`: active milliseconds, steps, model calls, effects and the accumulated spend by account dimension);
   - `clock: { confirmedAt, uncertain? }`, `driverStop?` and `reconstructed?`.

   A driver appends it at a durable boundary and releases the lease. `suspendedDraft` builds it, refusing a later source or tier, a duplicate id, more than 16 waits, and a TTL on any wait but an approval. `approvalWait` builds an approval wait from the committed request.
2. **Deadlines are instants, read from their owner's record.** `readWaits(reader, run, now)` folds the run's committed events at the caller's instant:
   - a timer is `due` from its instant;
   - an approval is `expired` from its request's recorded deadline, and `resolved` once its effect is dispatched or settled — a wait record can neither move nor extend that deadline;
   - an input is `resolved` once a later `ledger.input.received` names it;
   - a held wait has no instant, and no clock expires it.
3. **The C0 trigger kinds.** `heniochos/trigger@1` (`TriggerSpec`) has a source, an explicit `target` (`{ kind: 'run', run }`) and an explicit `tier`.
   - The source vocabulary is R5 §2.2's catalogue: `timer`, `hitl_response`, `input`, then the C2 `cron`, `interval` and `source`.
   - `admitTrigger` admits only the C0 sources, on the `wait` and `manual` tiers, targeting the run itself.
   - Every refusal is typed: `unsupported_source`, `tier_unsupported`, `target_unsupported`, and `ttl_unsupported` for a wait.
4. **The reconstructed stop.** `recordStop(writer, reader)` runs after a takeover from a holder that died, or whose lease expired, without recording a boundary. It appends `ledger.run.suspended { driverStop: 'crashed', reconstructed: true }`, with the last suspension's waits and counters carried unchanged and `uncertain: { from, to }`, which runs from the last committed record to the takeover. A clean release reconstructs nothing.
5. **The listing, advance and sweep live in `ledger`.**
   - `RunLedger.open()` lists the open runs with their lease standing: `live`, `released`, `holder_dead` or `expired`.
   - `createSweeper({ ledger, resume, bound?, gate? })` lists every open run's standing with no client: `parked`, `lineage_parked`, `live`, `engine_bound`, `unproven`, `gate_refused`, `waiting` or `actionable`.
   - `advance` hands an actionable run to the injected resume. That is T41's resumer, which takes the lease and raises the fence by compare-and-set (T25). A loser of the fence or a live holder appends nothing.
   - `sweep({ limit })` visits roots before children and stops at its bound. A child whose parent was held, skipped or did not resume is never advanced on its own.
   - A parked run holds its whole lineage, ancestors and descendants, until an authorized unpark (T41's `ledger.run.unparked`) or cancel.
   - An `expired` lease is `unproven` and never resumed: only a release or an observed dead holder is stop evidence.
   - Engine bindings come through `bound`. C2's `engine.binding.*` kinds have no stated fields, so C0 records none.
   - The start-up and resume gate (SD-195; T84) is consulted at `moment: 'start-up'`.

   The pinned bindings are the resumer's code check (T41).
6. **The pending-approval answer is `EffectGate.answer`.** It resolves a `pending_approval` effect from the run's record alone, after any process loss:
   - the call presented again must match the recorded arguments (`digest_mismatch`, with nothing written);
   - its authority is the revalidate seam's decision over `recorded: { kind: 'pending-approval', approval, binding, deadline }` — `ask` keeps it pending, `deny` settles it `denied`, `permit` dispatches attempt 1 and settles it;
   - at or past the deadline, the answer takes the typed default deny `abandoned{approval_expired}`.

   A wake, a sweep or a resume never authorizes it.
7. **Content** in a wait is a content reference in the kind's `content` slot, sealed from its first write through the run's content writer (T33). A wake carries only the stream and its head.
8. **The adoption example** is `examples/ledger/waits.ts`, importing `@heniochos/ledger` alone. The indexed `examples/ledger/registry.ts` runs it, so R9 runs it on the bare loop. The ledger kit's S2 adoption runs the wait seams, and its S3 stage runs `WAIT_CASES`.

## Consequences

- C0 keeps no private queue: a static test finds no timer and no module-level collection in the wait and sweep modules, and every standing is read from committed records and lease rows at call time.
- T57 consumes the record and `approvalWait`; T78 the fold and `recordStop`; T95 the listing.
- REQ-PLAT-315's and -316's functions live in `ledger`, not in `deployment`. T85 (the deployment supervisor) and T77 (the Engine) compose them; the Engine interface stays T77's.
- `readWaits` repeats T41's progress rule for when a park stops holding. A change to that rule changes both places.
- `advance` lists the whole store per call. That is acceptable at C0's scale; REQ-RUN-634's bounded scans are C1/C2.
- Breaking bumps: `contracts` 0.23.0 (every peer range `^0.23.0`), `ledger` 0.8.0 and `effects` 0.5.0.

## Alternatives considered

- **Override `scheduler.wait.*` to `ledger`'s ownership.** Rejected: the census owner names a part (T36's rule allows an override only for an owner that names none), and C1's scheduler would then inherit a body it did not write.
- **Create the C1 `scheduler` package for C0 code.** Rejected by the coordinator's rule and T27's precedent.
- **Build `deployment` for the sweep.** Rejected: it is T85's package and scope.
- **Resolve pending approvals inside `recover`.** Rejected: T39 and T41 hold that recovery leaves an approval pending, and that a resume never authorizes. An explicit answer keeps both.
- **A wait-specific kind per transition** (created, resolved). Not available: the census has none owned by `ledger`, and resolution is already recorded by its owners (the approval's effect records, `ledger.input.received`).

## Revisit trigger

Reopen when:
- the C1 `scheduler` part lands, and its `scheduler.wait.*` and `scheduler.timer.*` kinds take over durable waits;
- C2's `engine.binding.*` kinds are stated, so the sweep reads bindings from the run stream;
- T85 or T77 needs the sweep's home moved;
- REQ-RUN-634's bounded scans apply.
