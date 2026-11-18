# ADR-016: The contracts major: caret-major peers and the version-mismatch refusal

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T2
- **Requirement ids:** REQ-DX-108 (shared decision SD-149)
- **Spec:** §12.6 REQ-DX-108 (LV-11 CI); `package-graph.csv` (`kind`, `part`, `deps`); U1:1364

## Context

An install must hold one copy of `contracts`, and one of each satellite's core package. A part loaded against an incompatible `contracts` major must refuse with `contracts/version_mismatch`.

## Decision

- **The CI check.** `dx-108.contracts-peers` (`tooling/peers/contracts-major.mjs`) is registered in the LV-11 registry (ADR-007). It runs over the workspace manifests and over the composed build's packed manifests. For each graph-row package except `contracts`:
  - `peerDependencies["@heniochos/contracts"]` must be a caret range covering the whole current major: `^0` or `^0.x` while the major is 0, and `^M`, `^M.m` or `^M.m.p` above it;
  - `contracts` must not appear in `dependencies` or `optionalDependencies`.

  A `workspace:*` dev dependency, which pnpm needs to link the peer, is allowed.
- **Satellites.** A satellite must peer the same way on its core package, the core row of its part, wherever its graph `deps` lists that package. `documents-yaml` (C0, under the C1 `documents`) and `engine-client` (under the `server` composition) list none, so the check asks neither of them.
- **The runtime half.** `contracts` exports `CONTRACTS_MAJOR` (a test holds it equal to the package version's major) and `requireContractsMajor(part, builtAgainst)`. A part calls it first in its factory. Another major throws `RefusedError` with code `contracts/version_mismatch` and part `contracts`. The check runs at construction, not at import, which keeps imports free of effects.

## Consequences

- Every part ticket adds the peer (`^0` today) and a `workspace:*` dev dependency, and calls `requireContractsMajor` in its factory.
- `requireContractsMajor` must stay in every future major: it is how an old part learns that the new `contracts` is not its own.
- The check reads the graph as the normative edge source. T8's graph gate checks the edges themselves.

## Alternatives considered

- `workspace:^` in `peerDependencies`: pnpm rewrites it to `^0.0.0` at pack time, which for major 0 covers only 0.0.x.
- Checking the major at import: that is a side effect at import.

## Revisit trigger

`contracts` reaches 1.0.0, a satellite's graph row changes its edges, or T6's semver classifier defines the major differently for 0.x.
