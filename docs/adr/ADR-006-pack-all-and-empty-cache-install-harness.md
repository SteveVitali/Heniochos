# ADR-006: The pack-all and empty-cache install harness

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T1
- **Requirement ids:** REQ-DX-533 (C0 slice), REQ-PLAT-103 (shared decision SD-006)
- **Spec:** §13.2 (REQ-DX-533); §3.7 (the targets C0 may advertise); §3.4 (LV-09)

## Context

REQ-DX-533 requires the actual empty-cache installer behaviour of every advertised target before distribution support is claimed. LV-09 (T118) and LV-13 reuse this harness.

## Decision

- `packAll` runs the verified pnpm's `pack` (`.toolchain/pnpm`, ADR-003) for every workspace member (pnpm rewrites `workspace:` ranges) and describes each tarball: file, sha256, entries, packed manifest.
- `checkPackedShape` (REQ-PLAT-103, also the LV-11 check `plat-103.packed-artifacts`) fails TypeScript source in a tarball, an export target that is not packed compiled JavaScript, and a missing declaration file.
- `emptyCacheInstall` builds a fresh sandbox under the OS temp directory (outside any workspace, so no parent configuration applies) with an empty HOME, npm cache, user and global npmrc, XDG config, cache, data and state, and a pnpm store, then installs the tarballs as `file:` dependencies of a consumer with no inherited environment except a minimal PATH. It then imports each package with `--no-experimental-strip-types`, failing unless `process.features.typescript === false`. It records installer, installer version, Node version, exit status and per-package import results.
- Targets (`tooling/pack/targets.json`): macOS 14.4 arm64 on Node 24 and 26 (the verified toolchain lines), each with the npm that ships inside that line's official archive and the verified pnpm. The host's binaries are never used. A target whose OS, architecture or OS version differs from the host, or whose Node line cannot be resolved, is recorded `not-run`, never `pass`.
- `node tooling/pack/harness.mjs` writes `out/pack/install-record.json` and exits 0 only when every cell passes. Installs are offline by default; `--online` lets third-party dependencies resolve from the registry.

## Consequences

The C0 slice covers the host's target only. Linux stays a declared, unverified tier until LV-12, and Windows refuses. LV-09 at GATE-LIVE-1 closes the live leg (D-T1-2).

## Alternatives considered

- Installing inside the worktree: pnpm would find the parent workspace and its settings, so the cache and config would not be empty.
- npm only: pnpm is the workspace's installer and REQ-PLAT-209's extension installer.

## Revisit trigger

C1 adds targets (REQ-DX-533's later slice), a part gains third-party dependencies (online installs), or the macOS host build changes (§3.7 host continuity).
