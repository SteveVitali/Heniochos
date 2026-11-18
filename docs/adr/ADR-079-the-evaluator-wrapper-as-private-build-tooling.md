# ADR-079: The evaluator and its wrapper as private, dependency-free build tooling

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T14
- **Requirement ids:** REQ-PLAT-218, REQ-PLAT-208 (OQ-06 A; gap MAP-PLAT G3)
- **Spec:** §13.2 (REQ-PLAT-218, -208); L3 §5.2 and F10; S6 §7.4; OQ-06 A (manifest § Decomposition decisions); ADR-002, ADR-025, ADR-059

## Context

OQ-06 A makes `evaluate(evidence, policy)` private build tooling for round 1: outside the product package graph and the composition census. Round 2's `trust` part adopts it as the one verifier. T11 declared the types (ADR-059). REQ-PLAT-208 also asks for an independent evaluation of the frozen lock before any dependency executes. That rules out loading anything a dependency provides, the TypeScript compiler that builds `contracts` included.

## Decision

- **Where it lives.** The admission tooling is plain ES modules under `tooling/admission/`, as ADR-002 places all build tooling. It has no `package.json`, so it is never a workspace member, never packed, and has no graph or census row.
- **Dependency-free.** The import closure of the entry point `tooling/admission/admit.mjs` is `node:` built-ins and tooling files only. Its `gate` command therefore runs from a bare checkout, before `pnpm install` and before any build.
- **Two small readers.** Being dependency-free needs two of them:
  - `tooling/lib/canonical.mjs` gives RFC 8785 canonical JSON and its `sha256:` digest. It is held byte-for-byte to `contracts`' `canonicalize` and `digest` (ADR-025) by T3's golden vectors and by a test against the built functions. It is a second implementation of the same bytes, never a different digest.
  - `tooling/admission/yaml.mjs` reads the YAML subset pnpm writes. A test holds it equal to the `yaml` package on the committed and fixture lockfiles and workspace files. Anything outside the subset throws, so the gate fails closed.
- **Where the T11 types meet.** `evaluate` takes T11's `verification-evidence@1` list and a `trust-policy/project@1` or `/extension@1` policy, and returns a `trust-verdict@1`. The wrapper's materialization is a `trust-materialization@1`. Tests validate each shape with T2's engine against the generated schemas.
- **The LV-11 check.** `plat-218.evaluator-placement` fails three things: an admission-tooling `package.json`; a workspace member inside `tooling/admission/`; and any product package file that imports a path inside `tooling/` or the workspace root package.

## Consequences

- T15, T16 and T112 extend this tooling in place. Round 2's `trust` adopts `evaluate` and its T11 types, and leaves the wrapper behind.
- A change to `contracts`' canonical form must also land in `tooling/lib/canonical.mjs`. T3's vectors catch drift on either side.
- Tests use the `yaml` package only to cross-check the subset reader. Product code never imports tooling.

## Alternatives considered

- **Importing the built `contracts`.** The gate would then need TypeScript to have run first, and REQ-PLAT-208 forbids that.
- **A private workspace package.** It would be packed and censused, as ADR-002 already argued.
- **Hashing raw file bytes instead of canonical JSON.** Decisions would then not share T3's content addresses.

## Revisit trigger

Round 2's `trust` part adopts the evaluator. Other triggers: `contracts` gains a dependency-free build output that the gate can load before install; or pnpm writes YAML outside the subset.
