# ADR-063: The model seam types, with `ModelError` and `heniochos/model-error@1` in `contracts/model`

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T12
- **Requirement ids:** REQ-ARCH-214 (SD-039; with REQ-KRN-301 and REQ-KRN-302 for the two closed sets, implemented by T35 and T44)
- **Spec:** §4.1 (the seam list), §6.1 (what `model` implements); X1 §8 and ruling XR-15; K4 §3.3–§3.4 (K4:445–449); U1 §3.5 (U1:347)

## Context

The loop, `budget`, `context` and `model` meet through `ModelClient`, and T13's `RetryPolicy.retryable` ranges over the error classes. X1 rules that a request option controls one model call while the cancellation options control a method's execution, and that no capability is guessed from a vendor or dialect name. The per-model facts (`ModelCapabilities`, T10) already state native compaction and mid-conversation system support as `true | false | "unknown"`.

## Decision

- **`./model`** declares `ModelClient` (`capabilities(model: ModelRef)`, a pure `estimate`, and `stream`), `ModelCallOptions`, the closed 13-kind `ModelEvent` union, and the records `ModelRequest`, `ReasoningBlock`, `CacheDirective`, `ToolDeclaration`, `StopReason`, `ModelErrorClass` and `ModelError`.
- **Two option types.** `CommonCallOptions` is the root's `CallOptions` under X1's name (`signal`, `timeoutMs`), and `ModelCallOptions` holds only per-call members (`capture`). `stream(request, call, options?)` takes each in its own parameter, so they cannot merge.
- **Schema ids.** The class set takes K4's reserved `heniochos/model-error@1` and the stop set `heniochos/stop@1`, each spelled once in `src/model/vocabulary.ts` and equal to the registered `model.error@1` and `model.stop@1` domains. The classified error record, which K4 leaves unversioned, is `heniochos/model-error-record@1`.
- **`ModelEvent` is a TypeScript union** over the sourced records it carries (`UsageRecord`, `CostRecord`, `ModelError`, `ReasoningBlock`, `ComponentIdentity`). Events are in-process stream items, and `raw` is never ledgered. A JSON Schema of the union would embed the usage and cost schemas a third time.
- **The adapter identity** is K7's `ComponentIdentity`, as K4 notes. T44 may name it.
- **`ModelCapabilities` is unchanged.** Its source is a catalogue, a probe or a declaration. It has no vendor, dialect, provider or family member, and its closed shape refuses one.

## Consequences

- T13 types `RetryPolicy.retryable` over `ModelErrorClass`. T35 maps raw stops and errors into the two sets, and T44 implements the client and normalizes streams.
- Credentials are not a member of `ModelCallOptions` yet: `CredentialHandle` is T44's (SD-086). Hand-off D-T12-3.

## Alternatives considered

- **One merged options object** (K4's `CallOptions`), against XR-15.
- **A JSON Schema for `ModelEvent`.** Schema size (chain notes: the usage and cost schemas), and no boundary carries the events at C0.
- **`heniochos/model-error@1` for the record and a new id for the class set.** That contradicts K4's reserved string, which T35's contract names exactly.

## Revisit trigger

A component host (C1) carries model events across a process boundary, or T44 needs an adapter identity distinct from `ComponentIdentity`.
