# ADR-113: `ledgerConformance`, its case registry, and the producer action-boundary check

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T23
- **Requirement ids:** REQ-RUN-203, REQ-RUN-204, REQ-RUN-245 (the suite T24 shares) (SD-060)
- **Spec:** §5.1; R2 §3.5 ("Commit groups"), §3.11 (AC-R2-1 to AC-R2-5, "on every store adapter"); X3 §5.1 SP-1 and SP-2; ADR-101, ADR-111

## Context

R2's acceptance criteria hold "on every store adapter". T24's SQLite store, the C1 Postgres store and any adopter's store must pass one suite that the memory store passes first. A case such as "an injected failure at any point commits none" needs a fault inside the store's own transaction. REQ-RUN-204 is a producer rule, not a store rule: events that precede an external action are durable before it starts, and the events between two actions are one group. The contract asks for a harness case that fails producers which break it.

## Decision

- **The harness.** `ledgerConformance(open, cases = STORE_CASES)` runs each case against fresh stores from `open` and returns `StoreCaseResult`s: the case, each named check and whether it holds. A case that throws fails with one check. It imports no test framework, so a store package's tests, a kit's scenario or CI can call it.
- **The fault hook.** `open({ fault })` gives the store a hook it calls before writing record or blob `point` of each transaction (0, 1, …). A throw from the hook aborts that transaction. Each store wires the hook into its own transaction: the memory store into its staging, and SQLite between its statements.
- **The case registry.** `STORE_CASES`, each case with its requirement ids:
  - `commits-a-group-atomically`: dense positions, a fault at every point, a stale head, blobs and wake-ups;
  - `fences-every-append`: superseded writers, including a takeover between the ledger's read and its commit, fencing keys, and the multi-worker refusal;
  - `collapses-duplicate-intents`;
  - `commits-streams-of-one-scope-together`: run and control streams in one transaction, a torn transaction, two scopes, a conditional control append, the recovery binding and `StoreProfile` refusals;
  - `orders-the-header-group`;
  - `keeps-committed-events-immutable`: no update or delete surface, frozen reads, corrections by reference, the closed run, and a projection rebuilt from a fresh reader;
  - `checks-action-boundaries`;
  - `hashes-only-encoded-values` (ADR-114).

  A store that lacks a capability is simulated by a delegating wrapper over the store under test, so the refusal cases run on every store. T24 and later stores pass `[...STORE_CASES, ...their own]`.
- **The action-boundary check.** `traceActions(sink)` records each append's start and durable return around any `EventSink`, and the producer's `action(name)` calls. `checkActionBoundaries(trace)` reports `action_before_durable` and `group_split`. The rule is REQ-RUN-204 as written: between two external actions, and before the first and after the last, a producer appends at most one group. R2 §3.5's per-step example shows two groups between a model call and a tool dispatch. That is an illustration, and the requirement governs (§0.1 precedence). T51's kernel groups meet it.
- **The kit.** The `ledger` kit now constructs `createLedger` over the memory store. Its adoption commits the bare loop's groups through a real run writer, and one scenario runs this suite. S4 runs two knobs, `workers` (the start-time fence refusal) and `extensions` (which kinds append), and one limit, `maxEventsPerGroup` at boundary 3. S6 stays blocked until the disk store's live leg (T24, then the live tickets).

## Consequences

- The memory store is the reference: a store that disagrees with it on any case fails.
- The kit's S2, S3 and S4 pass, so `krn-221.conformance-kits` waits only on S6 for `ledger`.
- A producer's kit (T51 and others) can run `traceActions` over its loop to check REQ-RUN-204.

## Alternatives considered

- **A vitest suite exported from the package.** It would tie the shipped harness to one test framework.
- **Faults by monkey-patching the store.** That cannot reach inside a real database transaction. The hook is the store's to call.
- **Checking REQ-RUN-204 inside the ledger.** The ledger does not see a producer's external actions, so the rule needs the producer's trace.

## Revisit trigger

- A store cannot call the fault hook inside its transaction.
- A case needs a capability the memory store does not have.
- REQ-RUN-204 or R3's commit-group rules (CG-1 to CG-6) change the boundary rule.
