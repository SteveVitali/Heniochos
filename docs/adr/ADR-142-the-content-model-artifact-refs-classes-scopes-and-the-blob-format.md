# ADR-142: The content model: artifact refs, content classes, erasure scopes, digests and the blob format

- **Status:** Accepted
- **Date:** 2026-11-14
- **Ticket:** T33
- **Requirement ids:** REQ-RUN-208, REQ-RUN-210, REQ-RUN-220, REQ-RUN-221, REQ-RUN-224, REQ-RUN-229, REQ-RUN-108, REQ-RUN-219 (shared decision SD-062; consuming SD-036, SD-055, SD-057, SD-060, SD-122, SD-175)
- **Spec:** §5.1 (content row and table); §2.5 invariant 3 (Q-48); R2 §3.3, §4.3–§4.5, §8.4; hand-off §4.9 (REQ-RUN-220's settled wording)

## Context

SD-062 is this ticket's: `ArtifactRef`, `ContentResult`, `ContentInput`, the content classes, the erasure-scope choice, the blob format and the `hmac-sha256:` digest. Its consumers (T34, T37, T42, T44, T52, T69, T71) depend on `contracts` only, so the types live there and `ledger` implements them. R2 §4.3 sketches `ArtifactRef { d, n, t, e? }`. T11 already declared X1's keyed `ContentRef` (`origin`, `erasureScope`, `epoch`, `digest`, `digestDomain`, `byteLength`, ADR-058), and every content slot of every registered body is typed with it. The stores already commit blobs with their records, but no writer sent any (T23). D-T23-5 names this ticket for the run's task by content reference on `ledger.run.created`.

## Decision

- **Refs.** `ArtifactRef` (`heniochos/artifact-ref@1`) is `ContentRef | StructuralRef`. Captured content keeps X1's `ContentRef` unchanged. A structural artifact is `StructuralRef` (`heniochos/structural-ref@1`): `{ digest: sha256:…, digestDomain: "structural@1", byteLength }`. A blob is keyed in the store by its ref's digest.
- **Deviations from R2's sketch.**
  - R2's media type `t` is not on the ref. It is in the blob header, `ContentResult.ok.mediaType`, and `MediaRef` for media (REQ-POS-1407).
  - R2's `e: 'manifest'` flag is the request manifest's media type (ADR-143).
  - Changing `ContentRef` would have reprinted every body that holds one.
- **Classes.** `ContentClass` is `content | structural`. Only an explicit `structural` is structural: an absent or unknown class is captured content (REQ-RUN-224), on capture and on read.
- **Digests (REQ-RUN-208).**
  - Captured content is the keystore's `hmac-sha256:` under the scope's MAC key, computed by `Keystore.seal` (T32), never an unkeyed hash.
  - A structural artifact is `sha256:` over its bytes. For a JSON value, those bytes are its JCS text, so the address equals T3's `digest`.
  - `encodeForDigest` spells every bigint, unsafe integer and non-finite number as a decimal string, and `structuralDigest` is `digest` after it. A producer calls it explicitly. ADR-114 still holds: the ledger never converts a body at append.
- **Erasure scopes (REQ-RUN-221).**
  - `ErasureScope` is `{ kind: conversation | principal | dataset | export, id }`, and its `ContentRef.erasureScope` id is `<kind>:<id>`.
  - A run's scope is its conversation's. A child run (`header.parent`) takes its parent's scope, through at most 64 parent links, read from each parent's `ledger.run.created`.
  - `content.copy(ref, { kind: dataset | export })` re-encrypts the bytes under the new scope. It returns a `ScopeProvenance` (`heniochos/scope-provenance@1`): the target scope, the source scope and both digests. T71 records that provenance in the index.
  - Principal keys wrapping conversation keys are C1.
- **First-write encryption (REQ-RUN-220, Q-48).** Captured bytes are sealed through the injected `Keystore` port (one port, or one per scope for T32's single-scope port) before they are staged. No code path stages or writes them in plaintext. Without a port, or on a port refusal, the capture is refused (`keystore_unavailable` or the port's code) and nothing is written. A task-bearing header that cannot be sealed writes no header.
- **The blob format (`heniochos/blob@1`).**
  - The blob is `JCS(header) ‖ LF ‖ body`. The header is `{ format, class, mediaType, losses?, retention? }`. The body is the keystore's sealed bytes for captured content, or the bytes themselves for a structural artifact.
  - The header holds no captured content.
  - With dedupe, the first committed capture's header stands. A loss entry is fully determined by the stored bytes (ADR-144), so identical bytes carry identical entries.
- **Reads (`ContentResult`).**
  - The states are `ok` (bytes, media type, losses), `erased`, `redacted` and `expired` (each naming its system-stream record), and `missing`.
  - Two states are added to R2's list: `corrupt` (R2 §4.5's authentication or digest failure) and `unavailable` (a typed refusal, such as no port).
  - C0 produces `ok`, `missing`, `corrupt` and `unavailable`. The removal states are T71's.
- **Inline cap and truncation (REQ-RUN-108, -210).**
  - `content.place(value, { cap })` keeps a member inline when its canonical bytes fit the cap (default 16 KiB). Above the cap it stores the member as an artifact, captured unless the producer says it is structural.
  - `capture(…, { maxBytes })` keeps a prefix and returns the original's size and digest. That digest is keyed for captured content.
  - Captured content inline in a slot stays T21's `content_inline` refusal at any size.
- **Dedupe (REQ-RUN-219).**
  - Each writer stages its captures. A group's commit carries the staged blobs that its records reference, a request manifest's chunks included, and no others.
  - A digest is confirmed only by that commit, or by a blob the store already holds, which only a committed append can have written. A refused or failed group confirms nothing, and its blobs are sent with the next group that references them.
  - A writer that takes over (`acquire`) gets fresh staging, so it starts from the store's committed set.
  - One writer stages at most 64 MiB, and a group's blobs stay within the store's `maxEncryptedContentBytesPerGroup`.
  - Whether every reference in a group resolves is T72's invariant check (REQ-RUN-207). Fixture refs in earlier suites still append.
- **Continuation data (REQ-RUN-229).** `capture(…, { retention: "replay" })` stores the data as captured content in the conversation scope, with `retention: "replay"` in the blob header. C0 has no retention job (REQ-RUN-228 is C1), so nothing removes it while its run can continue.
- **The task (D-T23-5).**
  - `RunCreatedBody` gains `task?: ContentRef`, and `ledger.run.created` gains the `task` content slot. Its `maxBodyBytes` is regenerated as 2511.
  - The `Ledger` seam's `createRun` takes `content?: RunContent` (`{ task?: ContentInput }`). The task is sealed into the run's scope and committed in the header's own transaction.
  - This is a breaking change, so `contracts` moves to 0.14.0, with every peer range, `CONTRACTS_MAJOR` and the reference-part literal.
- **Epoch.** C0 seals at custody epoch 1 (`CONTENT_EPOCH`). T50's ratchet moves it.

## Consequences

- T37's intent body and T44's request can reference content through `ArtifactRef` without a second declaration site. D-T28-1's dependency on this type is met.
- `compose`'s `PlanStore` returns a keyed `ContentRef`, while R2 makes a plan structural. A composed run needs an adapter over `content.capture({ class: "structural" })`, as ADR-120 foresaw. Retyping the plan slot is T51's or T94's call.
- Reading a blob decrypts in the reading process, under the reader's port. Who may read content is S3's (T55, T71).

## Alternatives considered

- **R2's `{ d, n, t, e }` as a second ref type.** That would be a parallel declaration of the content commitment T11 already owns (chain notes: extend, never declare a parallel type).
- **Content on `EventDraft`** (R2's `content` member with `{ slot }` placeholders). It changes the append seam every sink and fake implements, and T21's member check, for no gain over a capture call that returns the ref.
- **Blob = sealed bytes only, losses returned and never stored.** That would not record the loss entry the requirement asks for.

## Revisit trigger

- T50's ratchet changes epochs.
- T71 adds the removal states or the provenance index.
- A store needs a blob key other than the digest.
- C1's object tier takes large blobs out of the transaction.
- A consumer needs the media type on the ref itself.
