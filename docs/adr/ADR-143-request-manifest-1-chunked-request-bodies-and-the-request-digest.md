# ADR-143: `request-manifest@1`: chunked request bodies, and the request digest as the manifest's

- **Status:** Accepted
- **Date:** 2026-11-14
- **Ticket:** T33
- **Requirement ids:** REQ-RUN-218 (shared decision SD-063; consumers T41, T44)
- **Spec:** §5.1 (REQ-RUN-218: "ordered message-level chunks plus a manifest under the conversation's erasure scope"); R2 §4.3 `RequestSegments`, §8.4 (K4 open question 4; F7)

## Context

R2 renders a request as ordered segments and stores each segment as a chunk. The request digest on `model.call.requested` is the digest of a manifest that commits to every chunk and their order. R2 sketches the manifest as `JCS({ v, chunks: [[digest, size], …] })` and gives each segment a class, structural for the plan-rendered prefix. The contract's AC6 requires every chunk to be in the conversation's scope. REQ-RUN-210 lists request bodies as captured content. The glossary admits no bare "manifest" (A3:616), and the spec itself writes the qualified "request-body manifest" (REQ-KRN-502).

## Decision

- **The record.** `RequestManifest` (`heniochos/request-manifest@1`) is `{ v: "heniochos/request-manifest@1", chunks: [{ digest: hmac-sha256:…, byteLength }] }`, with 1 to 4096 chunks. The chunks are objects rather than R2's pairs, so the schema names each field. Each chunk is in the request manifest's own scope and epoch.
- **Writing.** `content.request(segments)` captures each segment as content under the run's conversation scope, redactor included. It then captures the request manifest's JCS bytes as content under the same scope, with media type `application/vnd.heniochos.request-manifest+json` (`REQUEST_MANIFEST_MEDIA_TYPE`), and returns the request manifest's ref.
- **The request digest.** The returned ref is what `model.call.requested.request` holds, so the request digest is the request manifest's keyed digest. It commits to every chunk and their order.
- **Every chunk is captured content, whatever R2 calls the segment.** A rendered request body is captured content (REQ-RUN-210), and AC6 puts every chunk in the conversation's scope. This deviates from R2's per-segment class: a structural prefix is sealed in each conversation rather than shared across runs. Dedupe still makes a repeated prefix cost one blob per conversation.
- **One commit.** The request manifest's blob is staged with its chunks as children. The group that references it commits the request manifest and every unconfirmed chunk together. A chunk already confirmed, for example a response that reappears as a later request's segment, is not sent again.
- **Rebuilding.** `reader.request(ref)` reads the request manifest, which must carry its media type, and reads each chunk in order under the request manifest's scope and epoch. It returns the concatenation, byte-identical to the rendered body. A chunk that does not read `ok` refuses the rebuild and names its index.
- **Redaction.** It applies to chunks before they are written. A credential in a rendered request is stored replaced, and that body's rebuild differs from the rendered bytes by exactly its loss entries. Credentials enter requests only as handles (S4), so this is defence in depth (R2 §7.1).
- **The glossary.** The lint's `bare-manifest` rule now also admits the qualified "request manifest" and "request-body manifest" forms, hyphenated or spaced, the spec's own spelling (`tooling/glossary/lint.mjs`). A bare "manifest" is still refused.

## Consequences

- T44 renders segments and appends `model.call.requested` with the returned ref. T41 rebuilds a resumed request from the ledger alone.
- A call costs its new chunks plus the request manifest (F7's linear growth), within the store's per-group content limit.

## Alternatives considered

- **R2's `[digest, size]` pairs.** They are terser, but a schema cannot name their members, and REQ-DX-158's vectors read objects more plainly.
- **Plan-rendered segments as structural chunks.** That contradicts AC6 and REQ-RUN-210, and it would put plain digests of request text in a captured record.
- **Renaming around the glossary** (for example `RequestChunkList`). SD-063 and the contract name `request-manifest@1`, so a rename would leave the reserved schema id unmatched.

## Revisit trigger

- K4 or T44 needs per-segment classes, or compaction (F7) needs a segment-list link between request manifests.
- A request outgrows 4096 chunks or the per-group content limit.
- The glossary adds or removes qualified manifest forms.
