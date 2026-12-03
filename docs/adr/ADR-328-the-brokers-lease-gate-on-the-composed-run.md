# ADR-328: The broker's lease gate on the composed run

- **Status:** Accepted
- **Date:** 2026-12-02
- **Ticket:** T94m
- **Requirement ids:** REQ-DX-110, as a part: the broker's lease gate on a fresh composed run, as `sdk` assembly code adding no mechanism (T94o closes it). Bound, not stamped: REQ-SEC-413 (T59's), for the lease gate and the fail-closed refusal only; REQ-SEC-418 and REQ-SEC-521 (T59's); REQ-OBS-319 (T43's); REQ-KRN-308 (T35's).
- **Spec:** spec:1752, :1936, :2093, :2159, :2163, :4472; S4:470, S4:471, S4:699–701. Builds on ADR-148, ADR-165, ADR-210, ADR-297, ADR-299, ADR-302, ADR-305, ADR-307, ADR-318, ADR-323, ADR-326 and ADR-327. **Amends ADR-297 decision 1** (the entry's import list) **and decision 9** (the lease log's place), and replaces ADR-305 decision 14's interim.

## Context

D-T59-5 owes the composition's lease gate. Its `leases`, `estimate` and `renew` clauses came here by ruling 0 for T94j and rulings 0 to 7 for T94m; the contract's § Load gives each cited path and SHA256. **Worker ruling 1** (`docs/planning/work/_coordinator/2026-12-02-T94m-worker-ruling-1.txt`, SHA256 364473e1b646c7f4196b8cd0f8cedc4a69fe947611d13f863c2f82c801e87ef6) took conditional cut 2, accepted the in-place reading (decision 8) and added the repeated-key refusal (decision 4). **Worker ruling 2** (`2026-12-02-T94m-worker-ruling-2.txt`, SHA256 e0d7aa01fcddf1368235fe0d6d5e80568617b892abcdba0423d55fa63ec19d3d) set the channel's form (decision 2).

The gitignored rulings are read by path in the main checkout. Every reading marked **(REC.2)** is on D-T94m-1.

## Decision

1. **The lease log is the child's** (`sdk/child/sidecar.mjs`).
   - One `createMemoryLeaseLog` per child, and one `createLeaseBroker` per broker module over it, passed to `serveBroker` as `leases`.
   - **Generations.** The first module writes under generation 1, and each later one under the next; the log's fence is raised to it at the module's start, so a stopped module's broker can no longer reserve, settle or close.
   - **The lifetime.** The log lives no longer than its child, and keeps every run's entries for the child's life. The account side is durable, through the meter's journal. So REQ-OBS-319's "durable generation fences" is read at C0 as the child's log with the journal's account (REC.2). `budget.lease.*` stays unstated (ADR-165).
   - **The imports** are ADR-297 decision 1's, plus `@heniochos/budget` and `@heniochos/model`. Each imports only `contracts` and `node:` built-ins. `placement.test.ts` holds the list.
   - **The other deps keep their production values** (ADR-297 decision 9): `network`, `trust`, `own`, `wait` and `now`. This entry is the one place the decider's 2 s deadline could be injected, and it injects nothing (REC.2). The fork options and `AUTHORITY_PLACEMENTS` are unchanged: the guard stays in the orchestrator, and the child holds only the broker's own log.
2. **The lease frames** (`sdk/src/defaults/lease-frames.ts`) carry the entry's own tag, `heniochos/custody-sidecar@1`.
   - **Requests:** `inputs` (the estimate's), `grant` and `close`, each answered by id.
   - **The meter frame.** In a `grant`, the child sends one `reserve` frame under the grant's id. The orchestrator answers it once, only while that grant is pending, with the run's meter's own outcome. The account, owner, amount, revision and operation are the ones this side asked for; only the reservation id and the binding are the child's.
   - **The estimate frame.** The child pushes each estimate it makes, ahead of the renewal ask its call may make on the same channel.
   - **The channel.** The run's broker reaches the sidecar's channel through a module-private `WeakMap` from the connected broker's `endpoint` object, set in `live.ts` after `connectBroker` and taken once in `connectRunBroker`. A second private map holds each channel's latest connection, so a later connection ends an earlier one's frames. No interface gains a member, and nothing exports either map. A caller's deps, symbol or forged endpoint reaches no channel, and a host's own `composition.egress` port is handed none.
   - **Rejected:** a `Symbol.for` member of the client deps. `Symbol.for` is a global registry, so any caller of `LiveCoreComposition.egress` could carry the key and be handed the raw channel. A scratch test showed it at the checkpoint commit, and the ticket stopped there (worker ruling 2).
   - A gone child, and a request after `stop`, answers refused `custody_unavailable`, so no wait hangs.
3. **The child's inputs.** At admission, before the model placement's `load`, `RunLeases.admit` sends the account's funded keys (ADR-305 decision 4) and the run's tariff (decision 7) for the run's one model. Before them, for a body with no `max_tokens`, and where `money:USD` is funded for a model with no handed tariff, the child has no estimate, and the call is refused `budget_unavailable`. Nothing is read from a file or the network.
4. **`estimate`, two additive exports.**
   - **`model`'s `estimateBody(dialect, body)`** answers the model named, the input tokens and the output cap, or null. It reads an Anthropic Messages body back into the parts `renderAnthropicRequest` renders, and counts them by `estimate`'s own heuristic. So a rendered body's estimate equals `estimate` for its request. A replayed reasoning block's continuation data is counted with its text.
   - **Fail closed.** A key or block no recorded source states is unreadable (D-T44-2), as are media, a tool with a `type`, non-UTF-8 bytes and an uncapped body. So is **a repeated key at any object level,** compared as its escapes spell it: `JSON.parse` keeps the last of two, and the upstream may read another (worker ruling 1, point 4). An `exec` command that sends `temperature`, for example, is refused `budget_unavailable`; a live leg for a third-party harness in the sandbox (T97, T104) would meet this (REC.2). The `count_tokens` and `models` forms of the route carry no `max_tokens`, so they are refused too.
   - **The cost** is not `model`'s here: the child holds no price table. `budget`'s **`callVector(call, funded, tariff)`** gives the estimate's account vector by the guard's own `meterCharge`, hoisted unchanged, priced at the tariff's highest rates with its price-change bound, or null where funded money has no finite tariff.
   - **The dialect** is fixed at `anthropic-messages`, C0's only model-provider preset.
5. **The charge** (REC.2). Each attempt reserves its estimate within its lease, and a forwarded call settles at it (ADR-210 decision 7). The account's charge of record stays the guard's, as `identify` names it. So a model lease's account reservation only holds capacity beside the guard's own until it closes, and a call is charged once. While a model lease is open the meter draws the guard's consumption from the oldest open reservation, which may be the lease's, and the rest is released at the settle; the committed total is the guard's charge alone.
6. **`renew`, one additive export.** `budget`'s `renewLease(guard, renewal, grant)` reaches the guard's own serial order through a `WeakMap` of the guards `createExecutionGuard` made, with no member on `ExecutionGuard`. In one step it:
   - runs `renewal.first`, which closes and settles the placement's earlier leases with no live attempt;
   - sizes the lease per key as the smaller of a tenth of `GuardView.remaining`, rounded up to a whole unit, and five calls; a key the view leaves unbounded takes five calls. A size below the call asks for no grant, so a call whose estimate passes a tenth of the remaining budget is refused (REC.2: S4:471's 10% term and its rounding);
   - fills the request. **The per-call estimate** is the asking call's own, the child's latest, read synchronously as the ask arrives. **The expiry** is the guard's clock plus `turn_wall_ms`, which C0 requires finite. The in-flight cap is `maxParallelCalls`, and the lease id `lease~<id>`;
   - grants through the given function over the run's meter, at the account's current revision. A revision conflict, read from the meter's own outcome, is retried at most seven times under the same lease id with a new operation. Any other refusal, a fault and a gone child answer null.
7. **The binding** (`sdk/src/defaults/run-leases.ts`). `BrokerClientDeps.renew` answers only for the model placement, and for the `exec` placement while a dispatch holds it. Any other ask, a refused reservation and a gone child answer null, which the broker refuses `budget_exhausted`. The broker's low-water renewal takes the same path.
8. **The close.**
   - **Ahead of the group that ends the drive** (a terminal or a suspension, `closingBefore`'s form, on every fresh run): the broker's batch is flushed, so the last call's decided record commits; every renewal answers null; one in flight is awaited; and each lease is closed in the child and its reservation settled, each step retried on a conflict.
   - **The in-place wait, against R3a's words** (worker ruling 1, point 2). An approval wait commits `ledger.run.suspended` and then continues in place. Closing renewals for good there would refuse the next model call and end the run `failed/budget_unpriced`. So a group after a suspension renews again, with the leases closed through the wait. `composed-lease.test.ts` holds both sides, with their mutants: a renewal after an in-place suspension goes through, and one after a suspended or an ended exit answers null.
   - **A model lease** is settled with the run's accounted head as proof. **An `exec` lease** is held (`lost-receipt`) and then reconciled, since the guard charges no `exec` call: what its attempts settled or hold is consumed, and only the unused rest released. It closes at its dispatch's `settled`, before the `revoke`, once its own renewals in flight have answered. A model lease with nothing accounted takes the same path.
   - **A lease with a live attempt** waits for the broker's stop, which cuts it, and closes in `RunBroker.close`. With the child gone, a model lease is settled without the close, and an `exec` one's whole vector is consumed. Nothing is written after an exit that did not end the run; that the composed path keeps this was shown with stand-in frames, not with a composed run suspended under a live lease.
   - **The edge (REC.2).** If the guard accounts a model call while an `exec` lease is open, its consumption may be drawn from that lease's reservation, and the reconciliation consumes what is left of it. No path is known that makes a model call during a dispatch; none was searched for exhaustively.
9. **A resumed run's interim, for T94n.** `connectRunBroker` serves both starts, so a resumed run's broker is lease-gated afresh, with no case. Its leases close in `RunBroker.close` on an ended exit only. An earlier child's reservation stays open after an unclean end, or after a suspended exit that could not settle it, and holds capacity and nothing else.
10. **The interim for T94m.2.** REQ-SEC-413 is bound for the lease gate and the fail-closed refusal only. No `turn` is pushed and `interrupt` is unbound, so nothing is counted per turn. The model placement's count spans the run (ADR-318 decision 9), and a third same-reason refusal writes `turnInterrupted: true` with nothing interrupted. Under an enforced `cost_usd` the first refused model call reports no usage, is priced `unpriced`, and ends the run `failed/budget_unpriced` (REC.2).
11. **The test-only option** is `BuildOptions.modelPolicy` (`routes`, `addresses`, `presets`), which replaces those members of the model placement's policy. `connectRunBroker` refuses it `config_invalid`, before anything connects, if any route is not from a model-provider preset. `startRun` alone passes it on; no public or host input, resume, engine or census start binds it, and nothing exports it. The cases name a loopback stub by IP literal under `loopback-plain`.
12. **The held-orchestrator case is moved to T94o** (worker ruling 1, point 1). REQ-OBS-319's event-loop clause rests on T43's `lease.test.ts` and the leg (D-T43-4).
13. **The census.** `renewLease` joins `REGISTERED` (41 to 42). No component, seam, run or stand-in changes: the stand-in's connection has no channel, so no frames exist and the close sends nothing but the stand-in's own `flush`.
14. **Versions.** `model` 0.7.0 (`signature-changed` on the printed `WIRE_VERSION`), with `sdk`'s and `model-aisdk`'s ranges at `^0.7.0`; `budget` 0.4.1 (`export-added`), with `kernel`'s and `sdk`'s `^0.4.0` holding. `sdk` stays 0.13.0: its API report does not change.

## Consequences

- A fresh composed run's model calls cross the real broker's gate, and no request is forwarded before its attempt's reservation on a lease the run's account funds.
- A lease holds its vector beside the guard's reservations, so a run near its ceilings is refused before they are spent whole, fail closed.
- The child's log grows with its runs, and each lease operation folds it whole.
- `flush` now runs ahead of every fresh run's drive end, so a batch that waited 100 ms commits before the terminal.
- T94m.2 binds the turn and the interrupt over this connection. T94n settles an earlier child's reservations. T94o's docs page describes it.

## Alternatives considered

- **A second log in the orchestrator,** or a structural `BrokerLeases` in `sdk`: the first puts lease state on the orchestrator's event loop, the second is mechanism in `sdk`.
- **A fresh log per module:** the fence would not bind a stopped module's broker.
- **The per-call estimate from the guard's in-flight bound:** an `exec` call has none.
- **`renew` answering null for the `exec` placement:** it re-opens settled point 7 of the contract.
- **Closing renewals at any suspension:** decision 8.

## Revisit trigger

REC.2 rules on a reading marked above; a second dialect's route is metered; a run is driven by more than one broker on one sidecar; T94n binds the restart; or a composed run's lease operations are slow enough to be measured beside its calls.
