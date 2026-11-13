# ADR-117: The durable profile at admission: `durableCommit`, the `sqlite-wal-normal` mode, and `contracts` 0.9.0

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T24
- **Requirement ids:** REQ-PLAT-303, REQ-RUN-205; supports REQ-ARCH-902
- **Spec:** §13.4; L5:481 and §4.1; X3 §5.1 (`StoreCapabilities`, `FeatureRequirement`); R2 §5.2 (the memory tier refuses effect-dispatching runs); ADR-052, ADR-111

## Context

REQ-PLAT-303 says durable profiles read back and enforce SQLite WAL and FULL, with `fullfsync` on macOS, before admitting effect-capable runs. L5 adds that a claimed durable tier is refused when it is not supported. A model-only run is unaffected. REQ-RUN-205 makes `synchronous=NORMAL` an explicit `durability: 'process'` mode. T23's `StoreCapabilities` had no way to say that a store's settings meet a durable profile, and its durability modes had no NORMAL mode. A store never claims a mode it lacks (ADR-111). `StoreProfile.admit` refuses with `store_capability_missing`, naming capabilities from one closed list.

## Decision

- **`durableCommit`.** `heniochos/store-capabilities@1` gains a required boolean, `durableCommit`: the store's settings, read back now, meet its durable profile. `STORE_CAPABILITY_NAMES` gains `durableCommit`, so a `FeatureRequirement` can need it. `admit` then refuses with the existing typed refusal, `store_capability_missing`, which names `durableCommit`. No new refusal shape is needed.
  - SQLite reports it through `durabilityOf(settings, platform)`. It is true only with WAL, `synchronous` FULL or EXTRA, and foreign keys on, plus `fullfsync` on macOS.
  - The memory store reports false: memory is never durable (R2 §5.2).
- **`sqlite-wal-normal`.** The durability modes gain `sqlite-wal-normal`, the `process` mode at `synchronous=NORMAL`. On macOS, FULL without `fullfsync` reads back as `sqlite-wal-full` with `durableCommit` false. The mode describes the settings, and `durableCommit` says whether they meet the host's durable profile.
- **Read back at each admission.** `RunLedger.admit` now reads the store's descriptor afresh on every call, instead of using the one taken at start. The SQLite store's `describe()` re-reads its pragmas, so the settings are read back before each admission.
- **The requirement.** `EFFECT_CAPABLE_RUN` (`ledger`) is `{ feature: "run.effect-capable", needs: ["atomicFencedAppend", "durableCommit"] }`, for run admission (T64) to use. A model-only run needs `atomicFencedAppend` only, and is admitted on a `process` store and on the memory store.
- **The version.** This adds a required property and widens two closed value sets, which sizes as breaking. `contracts` moves to 0.9.0. `CONTRACTS_MAJOR` moves to `"0.9"`, with the reference-part literal, and every `contracts` peer range (`ledger`, `compose`, `testkit`) moves to `^0.9.0` (ADR-052). `ledger` moves to 0.3.0.

## Consequences

- Every store states whether it is durable, and a feature that needs durability is refused by name on a store that is not.
- A test or fixture that runs an effect-capable run on the memory store must ask for a requirement without `durableCommit`. The ledger never weakens a requirement by itself.
- `process` durability is visible in three places: the capability (`sqlite-wal-normal`, `durableCommit` false), the run's row (`synchronous: "NORMAL"`, `durability: "process"`) and the refusal.

## Alternatives considered

- **A new refusal variant (`store_durability_unmet`) and a `durability` member on `FeatureRequirement`.** That means two schema changes where one capability name gives the same typed refusal.
- **A `durability` capability name whose check reads the mode.** The mode alone cannot say whether `sqlite-wal-full` is durable on macOS: that turns on the host, and only the store knows its host.
- **Checking the settings only at open.** REQ-PLAT-303 asks for the read-back before admission. The settings belong to the connection and can change after open.
- **Calling `process` mode `sqlite-wal-full`.** That claims a mode the store lacks.

## Revisit trigger

- The Postgres store (C1) defines its durable profile (`fsync`, `synchronous_commit`).
- Run admission (T64) needs a durability requirement finer than this one boolean.
- A deployment profile wants to admit effect-capable runs under `process` durability. That needs an operator ruling, not a weaker check.
