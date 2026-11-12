# ADR-025: canonicalize, digest and keyedDigest

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T3
- **Requirement ids:** REQ-DX-158 (SD-025); supports REQ-RUN-208
- **Spec:** §4.1; §12.6 REQ-DX-158 (U1:1406); U1 §3.5 and §5.5 (U1:337, :721); R2 F14 and §10(b); manifest § Decomposition decisions (gap MAP-RUN G-1)

## Context

Every part that hashes (plan digests, the ledger chain, dataset digests, cell keys, idempotency keys) must produce the same bytes. U1 names RFC 8785 (JCS) over I-JSON, `sha256:` digests and `hmac-sha256:` keyed digests. The functions must be total, synchronous and deterministic, using `node:crypto` at most. A value outside I-JSON must be refused, not rounded.

## Decision

- `canonicalize(value)` returns `Result<string, Refusal>`. It first runs `checkIJson` (T2). The first violation becomes the refusal: its code (`unsafe_integer` for an integer at or above 2^53 in magnitude, `non_finite_number`, `bigint`, `implicit_absence` and the rest), its content-free reason and its path. A valid value is serialised per RFC 8785: members sorted by UTF-16 code units, ECMAScript number and string serialisation (so `-0` is `0`), no whitespace. A value too deep for the stack is refused as `too_deep`, not thrown.
- `digest(value)` is `sha256:` plus the lower-case hex of SHA-256 over the canonical UTF-8. `keyedDigest(key, value)` is `hmac-sha256:` plus HMAC-SHA-256 under a `Uint8Array` key of at least 32 bytes (`MIN_KEY_BYTES`), refused as `key_too_short` otherwise.
- **Evidence.** Golden vectors are committed in `packages/contracts/test/fixtures/canonical-vectors.json`: RFC 8785's §3.2.2 and §3.2.3 samples, numbers, nesting and escapes. Their digests were computed outside Node, with Python's `hashlib`/`hmac`, and cross-checked with `shasum`. The §3.2.2 sample drops its `1E30`, which is an integer past 2^53 − 1 that this function refuses. Seeded property tests cover key order, stability, losslessness and refusal at the planted path. LV-11's `dx-158.canonical-vectors` re-runs the vectors over the built package.
- The large-integer layering stays the owners'. A quantity past 2^53 − 1 is encoded as a decimal string before hashing (R2 F14), and T23 records the ledger's encoding (gap MAP-RUN G-1).

## Consequences

- One digest primitive for the whole build. `idempotencyKey` and `planDigest` (U1 §3.5) are built on it by their tickets.
- Callers handle a refusal as a value. Nothing is silently coerced.

## Alternatives considered

- Accepting `1E30` as JCS does: REQ-DX-158 and I-JSON refuse it.
- Web Crypto: asynchronous, and the functions must be synchronous.
- A third-party JCS library: `contracts` keeps TypeBox as its one runtime dependency.

## Revisit trigger

A part needs digests over raw bytes or another algorithm, or a JCS conformance vector disagrees.
