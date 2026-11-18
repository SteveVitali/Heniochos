# ADR-115: The per-stream hash chain, `sha256(prev ‖ JCS(record))`, and the verify report

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T24
- **Requirement ids:** REQ-RUN-230; supports REQ-RUN-245 and REQ-RUN-214 (SD-059; consumers T25, T71, T72, T100)
- **Spec:** §5.1 (tamper evidence); R2 §3.5 (`hash`), §7.5, §7.6 and F16; ADR-111, ADR-114

## Context

REQ-RUN-230 says each run is hash-chained. Every event stores `sha256(prev ‖ JCS(record))` over the envelope fields of the run's spec version and its metadata body, with artifact references included and content bytes excluded. `verify` recomputes the chain from the start or from a recorded anchor and reports the first bad position, and the live C0 leg verifies at run end. T23 chained each record as the plain digest of the record with its `previous` member, and left the format and `verify` to this ticket, to refine in the ledger so that every store keeps one chain (ADR-111). R2 §7.5 warns that a verifier which hashes every stored column breaks when a migration adds a column. It must select the spec version's field set.

## Decision

- **The link.** `hash = "sha256:" + hex(SHA-256(P ‖ B))`.
  - `P` is the 32 bytes of the previous record's digest. For a stream's first record, it is the genesis head `emptyHead(stream)` that every store reports.
  - `B` is the UTF-8 of the RFC 8785 canonical JSON (T3's `canonicalize`) of the record.
- **The record.** The record is the event envelope at `heniochos/ledger@1`, picked field by field (`CHAIN_FIELDS`): `schema`, `kind`, `stream`, `seq`, `commit`, `at`, `producer`, `scope`, `correlate` when present, `causes`, `evidence`, `attrs` and `payload`.
  - `previous` and `hash` are not part of it. `previous` enters through `P`.
  - An absent optional field stays absent, and any other member is ignored. A store that adds a column, or a reader that adds a member, never moves a hash.
  - The payload is the metadata body, so the artifact references in it are covered. Content bytes are in the content store and are never part of a record.
- **Hash after encoding.** The record is hashed only once it is canonical I-JSON (ADR-114). `chainHash` refuses a `previous` that is not a `sha256:` digest (`chain_previous_invalid`), and a record with no canonical form. It never hashes a coerced value.
- **No built-in in the root entry.** Hashing uses the Web Crypto global (`crypto.subtle.digest`), so `@heniochos/ledger`'s root entry still imports no `node:` module. The link is therefore asynchronous, and `chainHash` and `verifyChain` are declared async exports.
- **The verify report.** `verifyChain(records, anchor, head?)` walks records after `anchor` in position order. It returns one of two reports:
  - `{ kind: "verified", from, head, checked }`;
  - `{ kind: "broken", from, firstBad, reason, checked }`, where `reason` is one of `position_gap`, `link_broken` (a `previous` that is not the prior hash), `hash_mismatch`, `record_unreadable` (a stored row that does not decode), `head_mismatch` (the records do not end at the stored head) and `scope_mismatch`.

  `firstBad` is the first position that fails. `checked` counts the records that held. It never repairs anything.
- **The run-end call.** `RunLedger.verify(stream, { anchor })` reads the stream through its store, from genesis or from the anchor, and checks it against the store's committed head. A live leg calls `verify` on its run at run end. A stream of another scope is reported `scope_mismatch`, never read.
- **An anchor trusts its prefix.** Verifying from `(seq, hash)` checks only the records after it. That is the snapshot rule of R2 §7.3 and REQ-RUN-228.
- **One chain on every store.** The suite gains `verifies-the-chain`. It checks:
  - verification from genesis and from an anchor;
  - a control stream;
  - a changed body, hash or `previous`;
  - a changed artifact reference against changed content bytes;
  - a gap, a truncated head and a wrong anchor;
  - another scope;
  - an added member.

  Tampering is simulated by a store that alters what it reads back, so the case runs on every store. `hashes-only-encoded-values` now checks each hash against `chainHash`, and against a second, independent computation of the formula.

## Consequences

- Every hash the ledger writes changes from T23's plain digest to the chained link. No committed fixture held one: the suite recomputed hashes, and nothing was ever persisted.
- T72's invariant checker and T100's export can call `verifyChain` over any record sequence. T25's takeover and T71's head statements anchor on `(seq, hash)`.
- On a single-user machine the owner can rewrite the store and the chain together, so the chain gives integrity, not evidence (R2 §7.6 threat model). Signed heads are C1 (REQ-RUN-231).

## Alternatives considered

- **Keep T23's digest of the record with its `previous` member.** It is equivalent for chaining, but it is not the formula the spec states, and an external verifier written to REQ-RUN-230 would disagree with it.
- **Prepend `prev` as its `sha256:` text.** That would be unambiguous too. The raw 32 bytes are the usual construction, and they make the prefix a fixed length.
- **Hash every stored column.** A migration that adds a column would then break every old hash (R2 §7.5).
- **`node:crypto` in the root entry.** The invariant keeps built-ins on the SQLite subpath alone.

## Revisit trigger

- A second spec version adds or removes an envelope field.
- REQ-RUN-231's signed head statements land (C1).
- A store needs to verify without reading records through the adapter.
