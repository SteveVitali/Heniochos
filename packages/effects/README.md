# @heniochos/effects

The effects part records and recovers every action a run takes on the world. It holds the
vocabulary (the effect classes and the delivery table, the registry rule for idempotency modes, the
recovery plan recorded with every intent, the idempotency key's input and exclusion rule, the
failure classes, and the attempt cap over a durable attempt count) and the `EffectGate`, the one
path from a tool call to a durable effect. The one dependency is `@heniochos/contracts`; the ledger
arrives through the injected `RunWriter`, `LedgerReader` and `RunLease` seams. The replay part's C0
slice is the `@heniochos/effects/replay` subpath. The recovery procedure, the full docs page with the
adoption example and the crash matrix come with later slices.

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

## The gate

`createEffectGate(config, { writer, reader, lease, decide, decisionDrafts, cancel? })` refuses to
exist without its decision point: every tool call that passes intake becomes an effect, and no
setting skips the journal.

- `begin` gives the call a run-local ordinal, asks the decision point, and commits
  `effects.effect.intended` with the decision's own authority drafts in one group. A deny settles in
  that group. An immediate permit of a `pure`, `observe` or `idempotent` (not precondition) call
  folds its first marker into the group.
- `dispatch` re-checks an approved call (`recheck_required`, `digest_mismatch`, `input_invalid`,
  `authorization_mismatch`, `recheck_denied`), takes the next attempt from the durable count, runs
  the stage-C hook, re-checks the run's cancellation and, for an at-most-once class, the last third
  of the lease (`lease_low`). Only then does it commit the marker and hand out the permit.
- `settle` and `resolve` commit once each. The store's unique slots refuse a second marker for an
  attempt, a second settle and a second resolve. A settle about an earlier writer's attempt records
  `mediation: 'reconstructed'`.
- `run` does all four. A `pure` call that completes before any other effect is intended commits as
  one group.
- `view` is the fold (`foldEvent`, `viewOf`) over committed events. Until a settle commits, the
  outcome is `unknown`.

An effect cut off after its marker reads `in_doubt`, and `dispatch` refuses it
(`effect_in_doubt`): only the recovery procedure sends it again. A lost lease stops the gate. Each
permit's `signal` is aborted, then its `kill` signal after `graceMs`, and every later call is
refused `superseded` or `ledger_unavailable`. `GATE_REFUSALS` lists the codes, and
`EFFECT_EVENT_SCHEMAS` names the four committed bodies.

## Replay (`@heniochos/effects/replay`)

`REPLAY_MODE_TABLE` publishes `heniochos/replay-mode@1`. Each of the six modes, and the hosted row,
states what is served, what is recomputed or re-executed, which effect classes may run, what is
guaranteed identical, its typed divergence or refusal codes, what erased content does, and its tier
(ADR-157).

- **C0 admission.** `admitReplay({ mode })` admits `inspect` and `resume` (the Resumer serves
  `resume`). It refuses `verify`, `fork`, `counterfactual` and `counterfactual-gated` with
  `replay_mode_not_served`, a restart from a step with `restart_not_served`, time travel with
  `time_travel_not_served`, and anything else with `replay_mode_unknown`. Each of those makes a new
  run linked to its source from C1, and no mode rewrites a source record.
- **Never re-executed.** Inside a recorded run nothing is re-executed against the world, except
  in-doubt recovery during resume. A recorded model response and a recorded effect outcome are
  served from the record, never sent again. Durability means event reconstruction, not a
  deterministic re-run of a model call.
- **`inspect(deps, run, { at, content })`** folds the run to position `at` (default its head). It
  first checks the chain through `deps.verify`, the ledger's `verify`, and refuses `chain_broken` at
  or after the first bad position. It also refuses `run_unknown` and `position_unavailable`. The view
  holds the effect table (`EFFECTS_PROJECTION`, the effect-state fold on the projection contract) and
  each injected projection: state, transcript, handles and budget. It also lists every content
  reference up to `at`. With `content: true`, each reference is read through `deps.content`, the
  ledger reader's content read with its injected `Keystore` port. A reference that cannot be read is
  its typed placeholder (`erased`, `redacted`, `expired`, `missing`, `corrupt` or `unavailable`).
  Without `content: true`, the view is metadata-only. It reads the same on every call, appends
  nothing, and holds no model client, tool or gate. `REPLAY_REFUSALS` lists the codes.

