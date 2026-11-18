# ADR-127: The delivery record, the recovery plan and the key's input and exclusion rule (SD-067)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T28
- **Requirement ids:** REQ-RUN-304, REQ-RUN-310, REQ-RUN-311, REQ-RUN-312, REQ-RUN-320, REQ-RUN-321
- **Spec:** §5.2 (the `effects` part and its rows); §2.7 (the effect flow); Appendix D.2 (`effect.class@1`); R3 §3.4, §4.1–§4.4, §6.2; manifest § Decomposition decisions (A-D4, A-D6; SR-11 SCOPE-307 → RUN-320/-321)

## Context

T9 declared the effect classes and modes, `EffectSpec` and the pure `idempotencyKey(runId, effect)` (SD-032; ADR-050). T28 owns REQ-RUN-320/-321's key input and exclusion rule over that one derivation, and `RecoveryPlan` (SD-067, A-D4). The `EffectGate` and the six `effects.*` kinds, with their bodies, are T37's (SD-068). `effects.effect.intended`'s body is R3's `EffectIntent`, which needs T33's `ArtifactRef`, so T28 cannot register it. Yet REQ-RUN-304 and REQ-RUN-310 need a plan "recorded with the intent" and a class vocabulary "recorded per run". R3 §4.2 gives the doubt actions as an order of first applicability, not a caution order, and REQ-RUN-304 needs a merge "more cautious" when the current class rose. AC6 also says the key "differs when the argument digest differs", while REQ-RUN-320 fixes the key as `sha256(JCS({ runId, effect }))`.

## Decision

1. **Records in `contracts/run`.** `heniochos/recovery-plan@1` holds `delivery`, `onDoubt`, `fallback?` (present exactly when `onDoubt` is `probe`), `onUnknown` and `maxAttempts`. `heniochos/effect-delivery@1` is the slice of the intent T28 owns: `classVocabulary: "heniochos/effect-class@1"`, `class`, `idempotency`, `boundary`, `key`, `argsDigest` (a keyed content digest) and `recovery`. T37's `effects.effect.intended` body composes it, and states the kind's fields. Each run therefore records its class set as the classes of its intents, under the vocabulary id (REQ-KRN-401's "recorded with its vocabulary version on every effect intent").
2. **Vocabularies, each in caution order.**
   - `DELIVERY_MODES`: `recompute` < `at-least-once` < `at-most-once`.
   - `DOUBT_ACTIONS`: `recompute` < `reexecute` < `reexecute_keyed` < `reexecute_precondition` < `compensate` < `probe` < `surface`. `probe` ranks above `compensate` because it acts only on evidence, while a compensation changes the world on doubt. R3's `poll` is left out: a plan is derived at intent time, before any durable handle exists, and polling a recorded handle is C1 runtime.
   - `UNKNOWN_POLICIES`: `surface` < `ask` < `fail`.
   - `EFFECT_BOUNDARIES` (the inline `EffectSpec` literal, now named).
3. **`derivePlan(spec, policy)`** is pure and total. `effectiveClass` reads an unregistered class, or an `idempotent` spec without `natural`, `key` or `precondition`, as `irreversible`. Delivery is the class's `DELIVERY` entry. The doubt action is R3 §4.2's first applicable step: `pure` recomputes; `observe` and `idempotent`/`natural` re-execute; `key` and `precondition` re-execute keyed or under the recorded precondition. A `compensable` or `irreversible` spec probes if a probe is declared, with the fallback `compensate` (compensable, absence-safe, not drawn from the result) or `surface`; without a probe it takes that fallback directly. The idempotency mode enters only through an `idempotent` class, so a `compensable` or `irreversible` tool that forwards the key gets exactly the plan it would get without it (REQ-RUN-311). `onUnknown` is the policy's value for the boundary, and `maxAttempts` is the policy's cap (default 3).
4. **`mergePlans`** takes, field by field, the later value in each caution order and the smaller cap. **`resumePlan`** returns:
   - the recorded plan when the current class did not rise;
   - the merge of the recorded and the current plan when it rose;
   - for a tool the registry no longer has, `{ delivery: at-most-once, onDoubt: surface }`. Nothing is recomputed, re-executed, probed or compensated, because each of those runs the tool or one of its declared helpers.
5. **The key rule.** `effectKey` admits exactly `{ runId, effect }` and refuses any other own member, a provider call id, an attempt or a fence among them, as `key_input_excluded`; it then calls T9's `idempotencyKey`. There is no second derivation. `bindKey` binds the key to the argument digest. `checkKeyBinding` refuses a dispatch whose re-derived key differs (`key_mismatch`) or whose arguments differ (`key_args_mismatch`).
6. **AC6's "differs when the argument digest differs"** is met in the two ways REQ-RUN-320 allows. The binding refuses the recorded key with other arguments, and a re-proposal with other arguments is a new effect, with a new ordinal and a new key. The key itself never includes the arguments. SR-11 holds: REQ-SCOPE-307's call-id clause is superseded, and the call id never enters a key.
7. **`checkEffectSpec`** is the registry rule T54's registry applies: registered class, mode and boundary, and `idempotent` with `none` refused `idempotency_mode_required`. `keyForwarding` is `required` in `key` mode and `optional` otherwise. `DELIVERY` states per class the dispatch mode, `worldChange` and `observation: "once"`. No value, member or report spells an exactly-once execution claim, and a test scans every API report, committed schema and generated type for one.

## Consequences

- T37 composes `EffectDelivery` into the intent body, states `effects.effect.intended`'s kind fields, and carries the key in `DispatchPermit` (D-T28-1). T39 and T41 act on the recorded plan through `resumePlan`, and T54 applies `checkEffectSpec` and `keyForwarding`.
- Registering two types reprinted members of other generated types, which the classifier sizes as breaking. So `contracts` is 0.13.0, every `contracts` peer range is `^0.13.0`, and `CONTRACTS_MAJOR` and the reference-part literal are `0.13`.
- Each plan records its run policy's `onUnknown` and cap, so a policy change never alters an effect already intended.

## Alternatives considered

- **Register `effects.effect.intended`'s body now.** Rejected: the kinds are T37's (SD-068), and the body needs T33's `ArtifactRef`.
- **R3's step order as the caution order.** Rejected: under it, a class rise from `compensable` to `irreversible` would keep `compensate` over `probe`, a world-changing action the current class forbids.
- **The argument digest inside the key.** Rejected: REQ-RUN-320 fixes the key's input, and a key over the arguments would also change when a recovery presents the recorded arguments in another encoding.
- **A plan for `idempotent`/`none` refused rather than derived.** Rejected for totality: the registry refuses the spec, and the planner treats it as `irreversible` (never re-executed), the cautious reading of a spec whose repeat-safety rests on nothing.

## Revisit trigger

- T37 shapes `effects.effect.intended` differently from carrying `EffectDelivery`.
- A C1 slice adds durable handles (`poll`), `ask` wired to the principal, or a fork's key rule (REQ-RUN-321's C1 clause).
- A design note revises R3 §4.2's per-class actions.
