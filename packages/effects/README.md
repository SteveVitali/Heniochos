# @heniochos/effects

The effects part records and recovers every action a run takes on the world. This first slice is
its vocabulary: the effect classes and the delivery table, the registry rule for idempotency modes,
the recovery plan recorded with every intent, the idempotency key's input and exclusion rule, the
failure classes, and the attempt cap over a durable attempt count. The one dependency is
`@heniochos/contracts`; the ledger arrives through the injected `LedgerReader` seam. The
`EffectGate` that uses this vocabulary, and the full docs page with the adoption example and the
crash matrix, come with later slices.

This package contains no third-party proprietary material.

## Classes and delivery

`effects` adopts `heniochos/effect-class@1` (`pure`, `observe`, `idempotent`, `compensable`,
`irreversible`) and the idempotency modes from `@heniochos/contracts/run` unchanged. Every intent
records its class under `EFFECT_CLASS_VOCABULARY`, so each run records the class set it ran under.
`DELIVERY` is the per-class table:

| class | dispatch | world change | outcome seen |
|---|---|---|---|
| `pure` | recompute | none | once |
| `observe` | at least once | none | once |
| `idempotent` | at least once | at most once | once |
| `compensable` | at most once | at most once | once |
| `irreversible` | at most once | at most once | once |

No part promises that an external action ran a single time: an attempt may run again across a
crash, and only the declared mode bounds what it does to the world.

`checkEffectSpec` is the registry rule: an `idempotent` tool declares `natural`, `precondition` or
`key`, and `none` is refused `idempotency_mode_required`. A `compensable` or `irreversible` tool may
declare `key` to forward the effect's key (`keyForwarding`), and its recovery never relies on it.

## The recovery plan

`derivePlan(spec, policy)` gives one intent's `RecoveryPlan`: its delivery, its doubt action (with a
fallback after an indeterminate probe), its `unknown` policy for the spec's boundary and its attempt
cap (default 3). It is pure and total over the class, mode, probe, compensation and boundary.
`effectDelivery` builds the `EffectDelivery` record an intent carries: the class, mode and boundary,
the key bound to the argument digest, and the plan. On resume, `resumePlan` keeps the recorded plan,
makes it more cautious through `mergePlans` only when the tool's current class rose, and surfaces,
never re-executes, an effect whose tool the registry no longer has. `planPolicy` checks a run's
policy (`unknown_policy_invalid`, `max_attempts_invalid`, `effect_boundary_unknown`).

## Keys

`effectKey({ runId, effect })` is the default idempotency key, `sha256(JCS({ runId, effect }))`,
through the one derivation in `contracts`. It is the same across every attempt, writer, takeover and
recovery of an effect. Any other member of the input, a provider call id, an attempt number or a
fence among them, is refused `key_input_excluded`. `bindKey` binds the key to the intent's argument
digest, and `checkKeyBinding` refuses a dispatch with other arguments (`key_args_mismatch`).

## Failures and the attempt cap

`classifyFailure` puts every failed attempt in one of `FAILURE_CLASSES`: `fatal`,
`retryable-after-delay` or `transient`. `attemptCount` reads an effect's attempts from its committed
`effects.effect.dispatched` markers, so an attempt killed before it records an outcome still counts.
`nextAttempt` and `admitAttempt` give the next attempt, or `capped` once the plan's cap is reached.
