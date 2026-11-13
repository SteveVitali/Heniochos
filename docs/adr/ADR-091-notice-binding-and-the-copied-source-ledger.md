# ADR-091: Notice binding per packed artifact and the copied-source ledger (SD-014)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T16
- **Requirement ids:** REQ-PLAT-203 (spine), REQ-PLAT-204
- **Spec:** §13.2 ("Copying", Q-35); L3:475–476 and L3 §3.2–§3.3; L4 Part C (L4:236); ADR-021 (the vendored Standard Schema interfaces); SD-006 (T1's pack harness)

## Context

Notices, attribution and any source or relink materials must be bound to each shipped artifact and verified after extraction. Copied OSI source must be tracked by upstream commit and path, grant, notices, modifications and destination. The repository already ships one copy. `packages/contracts/src/standard-schema.ts` vendors the Standard Schema interfaces from `@standard-schema/spec` 1.1.0 `dist/index.d.ts` (MIT) and keeps the upstream notice in a leading block comment, which tsc carries into the shipped `.d.ts`.

## Decision

- **`notice-binding@1`.** One record per packed artifact (name, version, artifact digest) listing its materials:
  - the project LICENSE, by the pinned Apache-2.0 digest;
  - the root NOTICE, by its file digest;
  - for each ledger entry whose destination is this package, each retained notice, by path and notice digest.

  Kinds `source` and `relink` exist in the schema. At C0 no material needs them, because copies under such grants are refused or reviewed (below).
- **Verified after extraction.** `extractArtifact` runs `tar -xzf` on the packed tarball into a fresh temporary directory, reads every file and removes the directory. `verifyBinding` checks each material on the extracted files, never on the source tree: `notice-missing.<kind>` or `notice-differs.<kind>`.
- **The retained-notice digest.** It is SHA-256 over the whitespace-collapsed text of either a licence or notice file whole, or the first block comment that carries the grant's licence text. The same notice therefore hashes the same in the source file and in tsc's output.
- **`copied-source-ledger@1`** at `tooling/admission/copied-source.json`, a living, committed file. Each entry records:
  - its `id`;
  - its `upstream`: an https repository, plus a full 40-hex `commit` or an exact published `artifact` (name, exact version, hex integrity), plus `path`;
  - its `grant`, an optional `review` digest, `notices`, `modifications`;
  - its `destination`: the package, the files with their SHA-256, and the shipped paths.
- **The `plat-204.copied-source` check.** It fails on:
  - an incomplete entry;
  - a shipped copy with no bound notice;
  - a non-OSI or unrecognised grant;
  - a copyleft grant (GPL, AGPL and LGPL families): a copy conflicts with the Apache-2.0 package (§13.2);
  - another non-permissive grant with no committed `licence-review@1`;
  - a missing destination, a destination whose bytes changed, or one that no longer retains the notice;
  - any product or packed file with a third-party mark that no entry lists as a destination. A mark is an SPDX header naming another licence, a copyright line of a holder other than the root NOTICE's, or a recognised licence text. The project's own LICENSE and NOTICE copies are exempt.
- **The first entry.** `standard-schema-interfaces`, with grant MIT and modifications "one leading block comment added". Its upstream is the exact artifact `@standard-schema/spec@1.1.0`, with its integrity, and the path `dist/index.d.ts`.

## Consequences

- **Deviation (MET-DIFFERENTLY), the upstream identity.** REQ-PLAT-204 says "upstream commit/path". A copy taken from a published artifact is bound by that artifact's exact identity and integrity instead. Those bytes (`dist/index.d.ts`) are build output that no git commit holds, and the registry metadata cached offline carries no `gitHead`. An entry still needs one of the two immutable pins. A commit can be added when a live read finds the right one.
- A destination's digest pins its bytes. Editing a copied file fails the check until the entry's digest and `modifications` are updated, which records the change for review.
- T112 consumes the bindings for the release manifest's notices digest (REQ-PLAT-616) and the per-target inventories.

## Alternatives considered

- **Verifying notices on the source tree.** pnpm's packing rules decide what ships; for example, pnpm adds the workspace root's LICENSE to a package that has none (ADR-092). Only the extracted tarball shows what a recipient gets.
- **Separate notice files per copy** (for example `THIRD-PARTY-NOTICES`). The vendored file already carries its notice. A second copy adds a nested licence-like file, which REQ-POS-101 would then have to exempt.
- **Requiring a git commit for every copy.** It cannot be met offline for an artifact copy, and the commit would identify the source rather than the bytes copied.

## Revisit trigger

A copy needs source or relink materials (for example an LGPL relink route, REQ-PLAT-606), a second upstream kind appears, or T112 changes the binding's consumer shape.
