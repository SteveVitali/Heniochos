# ADR-051: The effect lifecycle types, StopEvidence, ComputeFence, the three receipts and the idempotency key

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T9
- **Requirement ids:** REQ-ARCH-209, REQ-DX-153, REQ-ARCH-800 (shared decision SD-032)
- **Spec:** §4.1 (REQ-ARCH-209, -800), §12.6 (REQ-DX-153); §2.5 invariant 1; X1 §5 (X1:252–338), X1:883; U1 §3.5 and §5.9 (U1:333–355, :772–775), U1:1401; R3 §4.1–§4.6 (R3:591–674), §5.8; K3's `EffectSpec` (K3:596–602); X2:892

## Context

`effects`, `tools`, `authority`, `sandbox`, `hosting` and recovery all speak the effect lifecycle: its five classes, its idempotency modes, its closed state fold, the tool's `EffectSpec`, observed stop and the compute fence. They also share the key a keyed tool forwards. REQ-DX-153 asks for the types in `contracts`, with K3's `EffectSpec` extended by R3's additions, and for the key derivation as a pure function. REQ-ARCH-209 asks for the holder generation, descendants and key release proof, and forbids treating a deadline as a stop. REQ-ARCH-800 asks that acceptance, performance and stop stay separate records.

## Decision

- **Vocabularies** (`src/run/vocabulary.ts`, each spelled once):
  - `EFFECT_CLASSES`, in caution order. Its schema is `heniochos/effect-class@1`, R3 §4.1's id, and its values equal the registry's `effect.class@1` domain.
  - The idempotency modes `natural`, `key`, `precondition` and `none` (the riskier classes' mode).
  - X1's 13 effect states, with `awaiting_input`, `in_doubt` and `settled_unknown` distinct. A generic displayed `unknown` is not one of them.
  - The four stop mechanisms: `process-tree`, `provider-stop`, `target-expiry` and `target-generation`.
- **`EffectSpec`** (`heniochos/effect-spec@1`). It has K3's `class`, `idempotency` and `boundary`. It adds R3's `probe` (`tool`, `by` key, handle or args, `consistency`) and `compensation` (`tool`, `from` a pre-image, the result, the key or a snapshot, and a required `absenceSafe`). `absenceSafe` means compensating a never-applied effect is a no-op. It is never an absence proof.
  - K3's per-call `classify` is a function, so it stays on T54's tool definition.
  - The two registry rules stay with the registry (U1 §5.9; T28, T54): an `idempotent` class needs a mode other than `none`, and no non-idempotent compensation runs automatically.
- **Identity.** `EffectRef` (run and ordinal) and `AttemptRef` (effect and attempt), both from 1.
- **The three receipts (REQ-ARCH-800).** Three record types, none with a member that states or is typed as another:
  - `OperationReceipt` records acceptance (ADR-050).
  - `EffectSettlement` records performance, as a pointer to the settle record. It is `settled` or `settled_unknown` with the attempt for a dispatched effect, or `settled_denied` or `abandoned`, with no attempt, for one never dispatched. T37's `EffectOutcome` is the body that record carries.
  - `StopEvidence` records the stop.

  A type test fails if any of them gains another's fact keys.
- **`StopEvidence`** (`heniochos/stop-evidence@1`, X1 §5). It records the observed subject (placement, holder and holder generation), the mechanism, `observedAt` and at least one proof record. It also records the covered descendants, the key holders with `keyReleaseProof`, the residual holders with reasons, and the external effects. The schema enforces three rules:
  - **A release needs its proof.** Either no key holder was released, or the proof is non-empty. This is an `anyOf`, chosen so that the engine's issue names `keyReleaseProof`; `if`/`then` would report only a bare `if` at the root.
  - **A settled external effect cites the effect's own proof.** An external effect listed as `settled` must carry that effect's proof records; otherwise it stays `unknown`.
  - **No mechanism is a deadline.** The mechanism set has no timeout, deadline, cooperative abort, lease expiry, disconnect or not-found member, so a stop derived from one fails the schema and the type.
- **`StopResult`.** It is `confirmed` (with no residual holder), `held` (with at least one reason) or `unsupported`.
- **`ComputeFence`** (`@heniochos/contracts/compute`, its ADR-022 home). `stop(previous: HolderGeneration, target: FenceTarget, options)` resolves a `StopResult`.
  - It follows X1's signature, not R3's `{ stopped }`.
  - Reaching `target.deadline` ends the attempt, and never confirms a stop.
  - AC1's "sits in the `run` subpath" reads as the run seams of deliverable 1. `ComputeFence` is a Compute-plane seam whose home T3 already set (U1 §3.5), and `compute` enters the export map with it. T10 adds `ExecHandle` beside it.
- **`EffectClass` in `run`.** U1 §3.5's `/authority` row lists `EffectClass` as an example. T9 owns the type (SD-032; T28 and T54 consume it), and its one declaration is in `run`, with the lifecycle.
- **The key.** `idempotencyKey(runId, effect)` is `sha256:` plus the hex of `SHA-256(JCS({ runId, effect }))` (R3 §4.4), through T3's `digest`.
  - The attempt and the fence are not inputs, so the key is stable across attempts, writers, takeovers and recoveries.
  - A malformed run id or an ordinal below 1 is a typed refusal.
  - Golden vectors were hashed outside Node, with `shasum`, and LV-11 `dx-153.idempotency-vectors` reproduces them over the built `run` entry.
  - The key input and exclusion rule (REQ-RUN-320, -321) is T28's, applied over this function with no second derivation.

## Consequences

- T28 records classes and modes over these types. T37 folds the state set and owns `EffectOutcome`. T54 adds the classifier. T61 implements the local `ComputeFence`. Recovery (T39) accepts `StopEvidence`. None of them declares a second type.
- The receipts' separation is structural: a later field that let one record imply another would fail the type test.
- `StopEvidence` is stricter than X1's prose in two places: the release proof, and a `settled` external effect's own proof. Both are readings of "observed, never inferred".

## Alternatives considered

- **A per-holder release record.** A `{ holder, proof }` entry for each key holder would bind proof to holder more tightly, but it would rename X1's members. The flat `keyHolders` and `keyReleaseProof` pair is X1's, and the schema's `anyOf` still refuses a release without proof.
- **A `deadline` or `timeout` mechanism marked "weak".** X1 rules that none of them proves a stop, and a weak member invites the inference.
- **Including the attempt in the key.** R3 F4's mutant per-attempt key was killed by 15 cells. A key per attempt defeats target deduplication.
- **Declaring `ComputeFence` in `run`.** That would fail `arch-113.contracts-boundary` against T3's home map, for no gain.

## Revisit trigger

X1 or a later ruling adds a stop mechanism or an effect state. Or T28's REQ-RUN-320 and -321 rule needs a key input beyond `{ runId, effect }`; T37's `EffectOutcome` needs the settlement record to carry more than a pointer; or a remote `ComputeFence` (C1) needs a target field this shape lacks.
