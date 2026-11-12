# ADR-005: Toolchain archive verification

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T1
- **Requirement ids:** REQ-PLAT-112 (shared decision SD-005)
- **Spec:** §13.1 (REQ-PLAT-112); §13.2 (the Q-47 exception); settled wording: REQ-PLAT-112's "exception from Open question 2" is Q-47; the operator's 2026-11-12T04:54:39Z toolchain ruling (pnpm verified against its registry-published integrity)

## Context

REQ-PLAT-112: runtime archives and toolchain binaries come from official release assets, are verified against the published checksums before use, and respect the release-age floor, with any exception recorded.

## Decision

`verifyAsset` refuses, in this order, before any byte is written:
1. **Not official** (`not-official-asset`, nothing fetched). The archive name must match, and fetches refuse redirects. The URL must be the project's own host and naming for its kind and version:
   - Node: `https://nodejs.org/dist/v<v>/node-v<v>-<platform>.tar.{gz,xz}`, with `SHASUMS256.txt`;
   - Rust: `https://static.rust-lang.org/dist/rust-<v>-<target>.tar.{gz,xz}`, with `<url>.sha256`;
   - pnpm: `https://registry.npmjs.org/pnpm/-/pnpm-<v>.tgz`, with the registry version document `https://registry.npmjs.org/pnpm/<v>`.
2. **Checksum.** The published checksum must exist and equal the manifest's `checksum` pin, and the downloaded bytes must hash to it. For Node and Rust that is the sha256 entry; for pnpm it is the document's sha512 `dist.integrity`, read only when the document's name and version are the asset's.
3. **Floor**: the publish instant is the later of the manifest's recorded instant and the host's Last-Modified (the younger reading governs); unknown or future instants refuse. An asset younger than 604800 s passes only with a complete exception in `tooling/release-age/exceptions.json` for that exact archive and sha256 (artifact, integrity, advisory, releaseNotes, reviewedBy, reviewedAt).

On success the record carries the asset, checksum and floor clearance; the LV-11 check `plat-112.toolchain` re-verifies each install record against the pin, runs each binary's `--version`, and puts the records in the check-result record.

## Consequences

Tests run on a recorded stand-in archive (`tooling/fixtures/toolchain`, `capture_kind: stand-in`) through a fixture fetcher, never the network. Release signatures (Node's `SHASUMS256.txt.sig`) are not checked: REQ-PLAT-112 asks for the published checksums, and no `gpgv` is installed; §3.7's `gpgv` check belongs to the Linux runner's Node (LV-12).

## Alternatives considered

- Trusting the manifest pin alone: it would not detect a changed published checksum.
- The release index date (Node `index.json`, the Rust channel manifest) as the instant: day-granular, so the Last-Modified instant is used.

## Revisit trigger

A signature-verification tool is admitted, an official host changes its layout, or T14's authenticated-age work offers a stronger publish instant.
