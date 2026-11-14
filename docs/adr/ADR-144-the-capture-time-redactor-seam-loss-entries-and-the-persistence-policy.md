# ADR-144: The capture-time redactor seam, its loss entries, and the persistence policy

- **Status:** Accepted
- **Date:** 2026-11-14
- **Ticket:** T33
- **Requirement ids:** REQ-RUN-226, REQ-SCOPE-320, REQ-RUN-210 (shared decision SD-064; consumers T60, T71; consuming SD-175)
- **Spec:** §5.1 (REQ-RUN-226, REQ-RUN-210); §13.7 (REQ-SCOPE-320); R2 §7.1 item 1; manifest § Decomposition decisions, SR-11 records (SCOPE-320 → RUN-210)

## Context

REQ-RUN-226 asks for a redactor seam over content before it is written. At C0 it covers the credential patterns, with configurable PII detectors at C1. It records a loss entry for each replacement without storing the original. T60's broker scrub and T71's export redactors consume the same seam and record shape. T3 owns the one credential-pattern set and its matcher (SD-175). REQ-SCOPE-320 asks for a declared persistence policy that excludes secret values and raw streaming deltas and stores large payloads by content address. SR-11 records REQ-SCOPE-320 as superseded by REQ-RUN-210, whose design is stricter: captured content is never inline at any size.

## Decision

- **The seam.**
  - `Redactor` (`contracts/run`, a seam home) is `redact(bytes, options?) → RedactionResult | Promise<RedactionResult>`.
  - `RedactionResult` is `{ bytes, losses }`.
  - `LossEntry` (`heniochos/loss-entry@1`) is `{ rule, pattern, at, length }`: the rule's versioned id, the pattern that matched, and the replacement's offset and length in the stored bytes. It never holds the original, its length or a digest of it.
- **The C0 default.**
  - `credentialRedactor(set = credentialPatterns)` reads the bytes one byte per character and runs T3's `findCredentials` over them. Each non-overlapping match becomes `[REDACTED:<pattern id>]`, with one entry whose rule is `heniochos/credential-patterns@<set version>`.
  - Every other byte is kept exactly. The patterns are ASCII, so a match never splits a multi-byte sequence.
  - The default runs on every capture except a structural artifact's and the request manifest's own bytes. The ledger takes another redactor through `deps.redactor`.
- **Where entries live.** A capture returns its entries. The blob header records them, so a read returns them with the bytes (`ContentResult.ok.losses`). An entry is fully determined by the stored bytes, so a deduplicated blob's entries are those of every capture of it.
- **The persistence policy (REQ-SCOPE-320).** `PERSISTENCE_POLICY` declares it, and the ledger enforces it in four places:
  - **Secret values** are excluded. At capture, the redactor replaces them. At append, a metadata body whose canonical text matches the credential-pattern set is refused, with reason `content_inline` and code `secret_value_inline`, and writes nothing. This applies to extension kinds too.
  - **Raw streaming deltas** are ephemeral kinds, which append refuses `ephemeral_kind` (T21). They are never persisted.
  - **Large payloads** go by content address, through `content.place` (ADR-142).
  - **Captured content** is never inline, whatever its size (REQ-RUN-210, T21's `content_inline`).
- **SR-11.** The decomposition records REQ-SCOPE-320 as superseded by REQ-RUN-210, because the design is stricter. This ticket builds REQ-RUN-210's rule, all captured content out of line whatever its size. REQ-SCOPE-320's "large payloads by content address" is satisfied as the weaker special case. The PR records both ids.

## Consequences

- T60 adds the keyed-fingerprint half (registered secrets matched by fingerprint, not shape) as another `Redactor` over the same entries. T71's export profile composes redactors and reports their entries.
- A body that must carry a credential-shaped string cannot be appended. The string must be stored as content, where it is redacted.
- The append-time scan costs one pass of 14 patterns over at most a record's canonical bytes.

## Alternatives considered

- **Text-only redaction (UTF-8 decode).** Binary content would go unscanned, and an invalid sequence would be rewritten.
- **Entries with the original length or a keyed digest of the original.** That leaks the secret's shape and gains nothing T71 or T60 needs.
- **A new refusal reason for secrets.** The reason vocabulary is closed (`APPEND_REFUSAL_REASONS`, a reserved string set), and a secret in a body is content held inline, so the existing `content_inline` reason fits.

## Revisit trigger

- C1's configurable PII detectors land.
- T60's fingerprint redactor needs a key in the call.
- The credential-pattern set changes version.
- A kind legitimately needs a credential-shaped metadata value.
