# ADR-080: The candidate closure, admission and evidence-bundle records

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T14
- **Requirement ids:** REQ-PLAT-206, REQ-DX-510, REQ-PLAT-208, REQ-ARCH-1105 (shared decision SD-010)
- **Spec:** §13.2; L3 §4.1–§4.2 (`CandidateClosure`, `DependencyAdmission`) and §5.2 (`DistributionEvidenceBundle`); OQ-07 #1

## Context

SD-010 owns four record shapes and the `supply_chain.*` payloads. Their consumers are T15 (provenance and feeds), T16 (licences) and T112 (release collection). L3 sketches the four shapes. Two parts are left open: what the closure enumerates, and how each artifact is categorised.

## Decision

- **Schemas.** Each record has a JSON Schema 2020-12 document in `tooling/admission/schemas.mjs`, under the `heniochos/supply-chain/*` ids. The exception is the bundle, which keeps L3's literal `heniochos/distribution-evidence@1`. Every record carries its `schema` id and may list `attachments` (ADR-083).
- **`candidate-closure@1`.** The closure records:
  - `lockDigest`, the sha256 of the committed lockfile bytes;
  - `resolver`: pnpm's exact version from `packageManager`, the verified archive's integrity from the toolchain manifest, and `floorMinutes`;
  - `targets`, the advertised targets from `tooling/pack/targets.json`;
  - `artifacts`, `edges` (`prod`, `dev`, `optional` or `peer`), `direct` (every importer pin and config pin) and `selectedExtras`.
- **Artifacts.** Each artifact has an `id` (`npm:<name>@<version>` or `toolchain:<kind>@<version>`), its ecosystem, name, version and integrity, its `categories`, its `platform` constraints, and the targets that select it.
- **Digests in hex.** Every digest in a record is lower-case hex (`sha512:<128 hex>` or `sha256:<64 hex>`). An SRI's base64 is converted on reading, and an SHA-1 or unknown digest counts as no digest.
  - Base64 hash values chance-match the confidentiality terms, as the first closure record did. The sweep exempts hash values in lockfiles only, by the operator's ruling (ADR-032), and that exemption is not extended to audit files.
- **What the closure enumerates.** Every lock `packages` entry, every `configDependencies` pin, and every toolchain archive, the pnpm tarball included.
- **Categories.** An artifact may carry several:
  - `runtime`: reached from a product importer, meaning a graph row;
  - `dev`: reached through any `devDependencies`;
  - `build`: reached from the root or a tooling importer, and every toolchain archive;
  - `optional`: pnpm's `optional: true` snapshot, or an importer's optional dependency;
  - `peer`: the target of a resolved peer, read from the snapshot key's suffix;
  - `native`: an artifact with `os`, `cpu` or `libc` constraints, and every Node or Rust archive;
  - `config`: a config pin.
- **Completeness.** It is checked against an enumeration of the inputs that is independent of the traversal. The check fails:
  - a missing artifact or a dangling edge;
  - an artifact without an integrity, or with no category (unreached);
  - an inexact third-party pin (a workspace link is `workspace:`);
  - an unpinned or unverified package manager, or a floor that is absent or below 10080 minutes.
- **`dependency-admission@1`.** It holds the closure, policy and bundle digests, the explicit `evaluatedAt`, the scope and the `decision`. The decision is `admit`, `consent`, `reject` or `hold`; `hold` is S6's operational state, not a verdict of `evaluate`. It also holds the reasons, `expectationsDigest`, the applied `reviewRefs`, and per-artifact results with `publishedAt`, `floorClearsAt`, `ageSeconds` and `exception`. It reports `newerInFloor`, and may name what it `supersedes`.
- **`distribution-evidence@1`.** The bundle embeds the closure it was collected for. It also holds `policyDigest`, `evaluatedAt`, the `publish-reading@1` evidence, `expectationsDigest`, the referenced reviews by digest, and `collectorVersions`.
- **The `supply_chain.*` payloads at C0.** They are not ledger events (OQ-07 #1). Each payload is its audit record, addressed by content digest:
  - `candidate.resolved` is the closure;
  - `evaluation.completed` is the bundle;
  - `admission.recorded` is the admission.

  `update.proposed`, `admission.revoked` and the `release.*` kinds belong to later owners (T112 and round 2).

## Deviations from L3's sketch (for REC.2)

- `expectations: ProvenanceExpectations` became `expectationsDigest`. The expectations themselves are T15's.
- `evidenceRefs` became one `bundleDigest`, and `reviewRefs` are digests.
- `resolver: ToolIdentity` became the pinned-pnpm record above, and `dependencyEdges` became `edges` with a kind.
- `direct`, per-artifact `categories`, `platform` and `targets`, and the `hold` decision were added.

## Consequences

- T15 adds provenance, signature and feed evidence to the same bundle and records, and T16 adds licence evidence. T112 builds `DistributionEvidenceBundle`s for releases.
- A change to a record's shape takes a new schema id. Committed audit records stay valid against the schema they were written under.

## Alternatives considered

- **TypeBox sources in `contracts`.** Only build tooling uses these types, so `contracts`' entry rule (ADR-041) refuses them. They would also make the gate depend on a build.
- **Categories as exclusive classes.** One artifact can be optional, native and dev at once (for example a platform binary of a dev tool).

## Revisit trigger

T112 needs a field in a record; a new ecosystem enters the closure (Python wheels at C1, OCI layers); or the lockfile format changes.
