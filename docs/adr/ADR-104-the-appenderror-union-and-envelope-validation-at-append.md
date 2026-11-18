# ADR-104: The `AppendError` union, the envelope's producer, scope and correlation members, and validation at append

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T21
- **Requirement ids:** REQ-RUN-200, REQ-RUN-111, REQ-RUN-216, REQ-RUN-223, REQ-RUN-211, REQ-POS-1407, REQ-RUN-212 (SD-056)
- **Spec:** §5.1; R2 §3.1, §3.3 (`EventDraft`, `ProducerRef`, `AppendError`), §3.5; ADR-034's consequence (T21 adds its envelope fields under the same id); ADR-050

## Context

ADR-034 left the envelope's run-local ordinals, correlation attributes and the producer reference's detail to T21, under the same schema id. R2 §3.3 sketches `AppendError` with five codes and a refusal reason set. The kernel (T78), hosting adapters and `effects` consume it without depending on `ledger`, so it is a `contracts` type. The ledger validates the envelope at append, not the payload's meaning (R2 §3.1). An extension kind's body is opaque (REQ-RUN-215).

## Decision

- **The event envelope** (`heniochos/event-envelope@1`, extended):
  - `producer` is `ProducerRef` (`heniochos/producer-ref@1`): `part` (a part id or `_<owner>`), and optionally `instance` (the K7 component instance), `version` and `participant`. It replaces the bare `part-instance` id.
  - `scope` is `EventScope` (`heniochos/event-scope@1`): the run's `conversation` and the optional run-local `turn`, `step` and `effect` ordinals and `childRun`.
  - `correlate` is `EventCorrelation` (`heniochos/event-correlation@1`): optional `principal`, `experiment`, `cell`, `trial` and `case`.
  - The envelope stays closed, so an event carries no id of its own. Its identity is its stream and `seq`.
  - `EventDraft` gains the optional `scope` ordinals. The conversation, producer and correlation keys come from the writer, never from the draft.
- **Media** (REQ-POS-1407). `MediaRef` (`heniochos/media-ref@1`) is a media type and a `ContentRef`. The model plane's message parts gain a `media` part carrying one, so a later multimodal part needs no envelope change.
- **`AppendError`** (`heniochos/append-error@1`, `contracts/run`). It has five members:
  - `superseded` {fence, current};
  - `conflict` {expected, actual};
  - `closed` {terminal};
  - `refused` {reason, index, detail};
  - `unavailable` {cause}.

  `reason` is one of `APPEND_REFUSAL_REASONS`: R2's eight plus `owner_mismatch` and `envelope_invalid`. `detail` is a `Refusal` naming the rule and the field.
- **Validation** (`validateDraft`, `validateGroup`):
  - **The writer's context.** The producer, the conversation and the correlation keys are well formed.
  - **The draft's members.** The draft has only the envelope's members, so a random id is refused `member_unknown`. Its schema reference is a registered schema id and its digest.
  - **The kind.** It is admitted by exact entry and loaded (`unknown_kind`), durable (`ephemeral_kind`), under its owner (`owner_mismatch`) and at a registered version (`version_unsupported`, detail `version_newer` or `version_unlisted`).
  - **Envelope fields.** Ordinals are integers from 1, causes are record references and the attributes are the three reserved ones.
  - **The body.**
    - It is I-JSON, so inline binary is refused `content_inline`/`inline_binary`.
    - A declared slot holds a `ContentRef` or `MediaRef`, and a reference sits only in a declared slot.
    - For a first-party kind, an error body, command line, path, argument or output field (`CONTENT_FIELDS`) or a base64 data URI held inline is `content_inline`.
    - Its canonical bytes stay within the kind's cap (`body_too_large`).
  - **Provider ids** (REQ-RUN-200; R2 §3.5: tool-call, thread, session and generation ids) are allowed only inside a `surface` object, and their values are never reused as a correlation key, the child run, or a body's `callId` or `correlationId`.
  - **Groups.** The first refusal refuses the group.
- **An extension body is opaque at append.** For an extension kind, only the structural rules and the adopter's own declared slots apply. `checkMetadataBody` runs the full check, field names included, for the conformance kit, which fails a kind whose metadata body carries a content field (REQ-RUN-223).
- **`createValidatingSink(config, deps)`** puts the validation in front of any `EventSink`, throwing `RefusedError` with the refusal's reason as its code. It is the standalone adoption before T23's writer, and the kit's construction.
- **Versions.** `contracts` moves to 0.6.0, a breaking change under ADR-052. Every `contracts` peer range moves to `^0.6.0`, `CONTRACTS_MAJOR` to `0.6`, and `testkit` to 0.3.0 with `KIT_VERSION`. The `testkit` fake ledger records a `ProducerRef` and a scope, and its golden transcript is regenerated.

## Consequences

- REQ-RUN-212's T21 slice is the refusal of `kernel.directive.issued`: T5's admission refuses it as a `rejected_event`. The executing events' directive payloads are their producers'.
- The commit path's reasons (`header_order`, `intent_duplicate`, `ref_unresolved`) are in the union but checked by T23 and T33. T23 decides how a writer surfaces an `AppendError`.
- **The UUIDv7 rule.** It is enforced where ids are minted (ADR-106), not on every append, because a store's run ids are minted at creation.

## Alternatives considered

- **`AppendError` in `ledger`.** The kernel and hosting do not depend on `ledger`.
- **Inspecting extension bodies by field name at append.** It contradicts REQ-RUN-215's opaque storage. It would also refuse the bare loop's own records.
- **A second producer member beside the bare id.** That would be a parallel declaration: T6's census refuses it, and ADR-034 forbids it.

## Revisit trigger

- T23 defines the writer's error surface.
- A producer needs a correlation key beyond the five.
- A first-party kind needs a content field name outside `CONTENT_FIELDS`.
- A body needs media inline (never at C0).
