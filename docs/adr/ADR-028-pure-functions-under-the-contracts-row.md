# ADR-028: Pure contract functions under the contracts row of package-graph.csv

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T3
- **Requirement ids:** REQ-ARCH-113, REQ-DX-158, REQ-PLAT-226; SD-175
- **Spec:** §2.4 invariant 1; `package-graph.csv` row `contracts` (Amendment 1); manifest § Decomposition decisions, "Functions in `contracts` and spec §2.4 invariant 1"; U1 §3.5

## Context

§2.4 invariant 1 says `contracts` holds only inert types, schemas and the contract registry. The normative `package-graph.csv` row allows "pure contract functions (canonicalize, digest, idempotency key, type guards); no I/O". This ticket puts functions in `contracts`: `canonicalize`, `digest`, `keyedDigest`, `check`, and the credential matching and fixture functions.

## Decision

Each function is placed under the row's "pure contract functions". Each is total, synchronous and deterministic. Each does no I/O: only `node:crypto`'s hash and HMAC, no file, network, environment, clock or randomness access, which the ambient-denial test shows. Each takes no callback. Each is of the row's kinds: a digest primitive, a validation over the one engine (a type guard's general form), or matching over versioned contract data. None decides policy. `arch-113.contracts-boundary` enforces the no-I/O half with an import allowlist (ADR-022).

## Consequences

- No reading of invariant 1 is left pending: the manifest's decomposition record and this ADR agree.
- A later function in `contracts` meets the same tests, or it belongs in a part.

## Alternatives considered

- A separate package for the functions: every part would need it, and it would duplicate the `contracts` dependency edge for no isolation gain.

## Revisit trigger

A function proposed for `contracts` needs I/O, a callback or policy.
