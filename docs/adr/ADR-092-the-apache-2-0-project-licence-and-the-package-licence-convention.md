# ADR-092: The Apache-2.0 project licence and the package licence convention (SD-015)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T16
- **Requirement ids:** REQ-PLAT-600, REQ-POS-101, REQ-POS-100
- **Spec:** §13.3; §9.6 (REQ-POS-100, -101); P1:637–638; L4:436; hand-off §4.5 (Q-61) and the settled-wording table (Q-68: Apache-2.0 final)

## Context

The project's original work uses Apache-2.0. Q-68 settles Q-11's working hypothesis, so the spec's "O5-ratified licence recommendation" reads as Apache-2.0, and the spec is not edited. Third-party grants are preserved and no trademark licence is implied. Every published package declares exactly one licence, with no directory-scoped dual licensing; a non-OSI component ships as a separately named package. No artifact copies or derives from the non-OSI incumbent code REQ-POS-100 names, and interop uses documented wire formats only. Published text names no prior project and uses only the neutral phrase (Q-61). SD-015 is consumed by every later package (T17 to T121).

## Decision

- **Root `LICENSE`** is the Apache License 2.0 text exactly as `https://www.apache.org/licenses/LICENSE-2.0.txt` serves it. Its SHA-256, `cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30`, is pinned in `rules.licence.project.licenceSha256`.
  - Offline, the text was produced from an installed dependency's copy of the GitHub template variant: `{}` placeholders became `[]`, and the leading blank line was restored.
  - The canonical digest was recalled, not read. The produced text's digest equals it, and a recalled 64-hex value cannot match by chance, so the text is the canonical one.
- **Root `NOTICE`** names the product and "The Heniochos Authors", with no person. It states the licence and that the product "contains no third-party proprietary material", the only provenance statement Q-61 allows. It says that third-party material keeps its own licence and notice in the files that contain it, and that the licence grants no permission to use the project's name or marks (section 6). `noticeRequires` holds the two required phrases.
- **The package convention**, which every later package follows from the template:
  - `"license": "Apache-2.0"`, a single SPDX id: no expression, no `WITH`, no `licenses` list;
  - byte copies of the root `LICENSE` and `NOTICE` at the package root, both listed in `files`;
  - no licence or notice file, and no nested `package.json` with another `license`, below the package root, except a retained notice the copied-source ledger binds.

  `node tooling/admission/project-licence.mjs --write` refreshes the copies. pnpm adds the workspace root's LICENSE to a package that lacks one, but never the NOTICE, so each package carries both.
- **REQ-POS-100's locations** are policy data (`rules.licence.incumbents`). They cover an `ee` path segment and `packages/connect/src/providers/` (with the incumbent's repository for ledger upstreams), and any path or upstream naming VoltOps. They are matched against every product path, every packed entry and every ledger upstream. The match is by location, so Heniochos uses no `ee` directory at all. The OSI-licensed parts of that repository remain copyable through the ledger.
- **Published text.** `scanPublishedText` checks NOTICE, `CONTRIBUTING.md`, `GOVERNANCE.md`, `SECURITY.md`, and each package's manifest and README, by location only. It flags an address or handle, provenance wording ("inspired by", "successor to", "ported from our previous codebase" and the like), and a trademark claim. LICENSE is held to its digest instead. The term-list confidentiality sweep (T4) remains the primary control.
- **Checks.** `plat-600.project-licence` (the root files, each package's field, copies and `files`, and published text), `pos-101.one-licence` and `pos-100.incumbent-code`. Each runs over the source tree and the composed build's extracted artifacts.

## Consequences

- Each package directory carries two copies of standard text. They are byte copies, checked against the root, and refreshed by one command.
- The name "Heniochos" appears in NOTICE and the manifests as the working name, with no trademark claim. The trademark and common-law review stays the operator's before any publication (HUMAN-H8; D-T16-6).
- The governance artifacts restate the non-OSI rule generically ("source-available, enterprise-edition and proprietary terms"). Only the private tooling policy names the incumbent's locations.

## Alternatives considered

- **Symlinked or build-time copies of LICENSE and NOTICE.** pnpm's packing of symlinks is not a contract. A copy written at build time would make the shipped notices depend on a build step the pack harness does not run.
- **A per-file copyright header convention.** The repository uses no headers. The copied-source check treats a copyright line as a third-party mark unless it names the root NOTICE's holder.
- **Naming the incumbent in published text.** The published surfaces stay generic. The precise locations are tooling data.

## Revisit trigger

The operator changes the licence or the name (HUMAN-H8), a package needs a non-OSI component (it becomes a separately named package), or the Apache text's served bytes change.
