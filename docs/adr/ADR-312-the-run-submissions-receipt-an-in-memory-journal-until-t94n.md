# ADR-312: The run submission's receipt: an in-memory journal until T94n

- **Status:** Accepted
- **Date:** 2026-12-01
- **Ticket:** T94h
- **Requirement ids:** none stamped. REQ-DX-204 and REQ-POS-306 (T77) are bound over this ticket's in-memory journal within an engine's life; their durable binding is T94n's.
- **Spec:** §9.6 (REQ-DX-204: an operation recorded "on the event the operation produces"), R4 §3.2. Records the cut of deliverable 4. Builds on ADR-256 decisions 5 and 6, and ADR-311 decision 1. Amends no decision.

## Context

T94h's deliverable 4 was the run submission's durable receipt (D-T77-4). It had four parts:
- the run's operation and the engine's request commitment on its header, as an optional `CreateRunOptions` member recorded in `heniochos/ledger/run-created@2`;
- `ledger` 0.17.0, approved by ruling 2 for T94h, point 5;
- a `ledger` export implementing `ReceiptJournal` over the store;
- the commitment carried to `launch`.

The plan check sized the whole ticket at about 2,345 raw against a read budget of about 1,750. The coordinator's worker ruling 1 for T94h (`docs/planning/work/_coordinator/2026-12-01-T94h-worker-ruling-1.txt`, SHA256 `c0ea56c726b054df919323f0dad5caa1d8ccd6e74b9692c662ab3441f853bf37`, point 1.1) took the contract's first conditional cut: deliverable 4, to T94n, the shared overflow (ruling 0 for T94n, point 1). Worker ruling 2 for T94h (`2026-12-01-T94h-worker-ruling-2.txt`, SHA256 `bbb2251a3c93167bd353cfdf7e87fc4815e105cdeb4e3459135e702c7683d157`, point 5) lists it in D-T94h-1.

## Decision

1. **The engine's `receipts` seam is an in-memory journal, T94n's seam.**
   - It lives in `startEnginePlane` (`sdk/src/defaults/composed-engine.ts`): `record` keeps each receipt and `load` returns them.
   - It is exempt from deliverable 1's no-stand-in clause and from AC1 (the contract's Notes, "Size").
   - Within one engine's life, a retry of the same operation is answered from the engine's index with `replayed: true`. A `runs/send` retry is admitted once: the kernel's input record keys the operation. After a restart, a `runs/start` retry reaches the handler as a new call.
2. **What moves to T94n with the cut, unchanged** (D-T94h-1, with D-T77-4 kept OPEN):
   - the additive header form (ruling 0 for T94h, point 4; ruling 1, point 2): `run-created@2` as a new `contracts` export registered after every other source, a patch of 0.35, and `kind-fields.json` at `[1, 2]`;
   - the `CreateRunOptions` member, sized `signature-changed`: `ledger` 0.17.0, with `sdk`'s range following;
   - the journal export over the store, with its `load` and `record`;
   - how `load` rebuilds the original receipt;
   - the receipts' REC.2 readings (`runs/send`, `runs/unpark`, `runs/resume`'s operation, `runs/cancel`, `approvals/answer`, `content/export`).
3. **How the commitment reaches `launch` (left for T94n, found here).** `EngineCall.request` already carries the engine's commitment (`contracts/src/engine/seams.ts:59`). The composition's `runs/start` entry can pass it to `launch` with no `kernel` change, so the stop rule's "a rebuilt receipt cannot carry the engine's commitment without a `kernel` change" does not fire.
4. **No version moves for this deliverable.** `contracts`, `ledger`, `compose` and `kind-fields.json` are unchanged, and `sdk`'s range on `ledger` stays `^0.16.0`.

## Consequences

- AC4 reads "Moved to T94n". D-T77-4 takes a dated note and stays OPEN.
- A receipt does not survive an engine restart. REQ-POS-306's retry after a restart is shown by T94n.
- T94n starts from decision 2's form and decision 3's path, with no `kernel` change.

## Alternatives considered

- **Landing the durable receipt here:** about 440 lines raw, which put the ticket over its read budget with margin (worker ruling 1).
- **No journal at all:** the engine requires `receipts`, and the in-memory journal keeps receipts within an engine's life.

## Revisit trigger

T94n binds the durable journal: this ADR is then superseded by that insert's record.
