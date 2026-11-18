# ADR-150: The `model.call.*` payload builders

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T35
- **Requirement ids:** REQ-KRN-317, REQ-KRN-319, REQ-KRN-320, REQ-KRN-331, REQ-DX-152 (the strict echo) (shared decision SD-084; consumers T41, T51, T86)
- **Spec:** §6.1; K4 §3.12 and §8 (K4:586–605, :907–922); X1r1 `event-body-contracts.md` (`model.call.*`); T21's kind-field input (ADR-105); ADR-120 (the plan by artifact); ADR-063

## Context

K4 §8 lists each `model.call.*` kind's payload, with `usage` and `cost` inline. T21 stated `model.call.requested` and `.completed` with the OTel mapping's fields, and left `.failed` and `.delta` unstated. Every stated body must be bounded so that the generator derives `maxBodyBytes`. T10's `UsageRecord` and `CostRecord` have unbounded arrays, and with their reference parts inlined they are tens of kilobytes. That puts them past any bound a store's 64 KiB record limit could admit, the same force that put the resolved plan in an artifact (ADR-120). T41 must write a reconstructed `model.call.failed` through `model`'s builder, so `model` stays the sole writer.

## Decision

- **Bodies (same ids, extended; `contracts` 0.16.0).**
  - `model.call.requested` adds the attempt, `endpointClass` (`ENDPOINT_CLASSES`), `product`, `dialect` (`MODEL_DIALECTS`), the adapter's kind, version and required implementation digest, the `CallEstimate` and the strict mode requested and applied.
  - `model.call.completed` adds the attempt, the raw stop beside the normalized one, the response model and routed upstream as reported, the usage and cost records, and the reasoning-block and tool-call counts.
  - `model.call.failed` (new) carries the `ModelError`, whose redacted body sits in the `body` content slot, the partial usage and cost, and T41's `reconstructed: { reason: "driver_stop" }`.
  - `model.call.delta` (new, ephemeral, retention `none`) carries one text, reasoning or tool-input frame after its committed request, at most 16,384 characters.
  - All four are stated in `tooling/registry/kind-fields.json`, with derived maxima.
- **Usage and cost by structural reference.** A terminal body names each record by a `StructuralRef`. The builder returns the records' canonical bytes as structural `ContentInput`s beside the draft, addressed exactly as the content store addresses them (plain `sha256:` over the bytes), so the caller stores them in the same commit. The records keep their one TypeBox source, and no bounded copy of them is declared.
- **Builders.**
  - `requestedDraft`, `completedDraft` and `failedDraft` return T21's `EventDraft`, with the committed schema's id and digest (`MODEL_EVENT_SCHEMAS`, held equal to the committed files by a test).
  - `deltaFrame` returns a P-live frame and never an appendable draft.
  - An abort is `failedDraft` with `abortedError()`, class `aborted`, and a pause is `completedDraft` with stop `paused`. There is no other kind.
  - A reconstruction is only an abort (`reconstruction_invalid` otherwise).
  - A missing adapter digest is refused (`adapter_digest_missing`), and so is a label beyond its bound (`metadata_out_of_bound`).
  - A cost whose purpose is not its usage's is refused (`purpose_mismatch`), and so is a cost without its usage (`usage_missing`). Every usage and cost record carries the call's purpose, so judge spend posts only to the judge call's own charge, and the subject's purpose lines are unchanged by it (REQ-KRN-331, over T34's `purposeLines`).
- **Cache markers.** The request record names no markers. `cacheMarkers` (ADR-147) shows that only a profile's directives place them, and usage and cost keep reads, writes and TTL classes apart (ADR-147, ADR-148).

## Consequences

- `contracts` moves to 0.16.0, a breaking bump, because the two existing bodies gained required fields. Every `contracts` peer range moves to `^0.16.0`, with `CONTRACTS_MAJOR` and the reference-part fixture.
- The ledger appends the usage and cost artifacts' bytes with the draft. A reader that needs the usage, such as T86's measurement or a replay, reads the structural artifact. In-process consumers (T36, T43) take the records from the `ModelEvent` terminal directly.
- `model.call.delta`'s inline text is model output in an ephemeral frame that is never stored (REQ-RUN-211's `ephemeral_kind`). Captured content in durable records stays in content slots.

## Alternatives considered

- **Inline the usage and cost records (K4 §8's sketch).** The records are unbounded, and their bounded worst case would exceed the store's record limit.
- **A bounded summary of the usage in the body.** That is a second declaration of the usage record's fields, which T6's census and the ticket's "never redeclare" rule forbid.
- **Leave `model.call.failed` unstated for T44.** The ledger loader admits only stated kinds, and T41 needs the failed builder (SD-079).

## Revisit trigger

A store's record limit grows enough to inline the records. Other triggers: T44 adds the request digest and injected content (REQ-KRN-312) and the reasoning continuation references (REQ-KRN-310) to these bodies; T86 needs usage on the event itself; or a C1 profile adds `profile {digest, rules}` to the request (REQ-KRN-324).
