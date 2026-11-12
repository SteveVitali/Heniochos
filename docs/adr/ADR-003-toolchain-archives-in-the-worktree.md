# ADR-003: The toolchain is installed inside the worktree from official archives

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T1
- **Requirement ids:** REQ-PLAT-112, REQ-PLAT-100
- **Spec:** §13.1; manifest § Decomposition decisions, OQ-16 (answer A); the operator's 2026-11-12T04:54:39Z ruling on the toolchain scope (LEDGER GATE DECISIONS; DECISIONS "Q-23 — 2026-11-12 build rulings on T1" §2)

## Context

OQ-16 A: "Node 24 and Rust count as the build's own declared toolchain: installed inside the build worktree from official, checksum-verified archives under the 7-day floor." Nothing may be installed globally. CI also runs the reference Node line and the package manager, and REQ-PLAT-112 covers every runtime and toolchain binary CI uses. The operator's 2026-11-12 ruling ("Yes, install both") extends the declared toolchain to the official Node v26.13.0 archive and a pinned pnpm, both through the same verified installer.

## Decision

- `tooling/toolchain/manifest.json` declares four assets, each pinned by the checksum its project publishes, with its publish instant recorded from the official source:
  - Node 24.22.2 darwin-arm64, the floor line (`nodejs.org/dist`, SHASUMS256.txt);
  - Node 26.13.0 darwin-arm64, the reference line (the same source);
  - pnpm 10.32.1, the workspace's `packageManager` pin (`registry.npmjs.org`, the version document's sha512 `dist.integrity`);
  - Rust 1.99.1 aarch64-apple-darwin (`static.rust-lang.org/dist`, `.sha256`).
- `node tooling/toolchain/install.mjs` verifies each asset (ADR-005) before use and installs it under `.toolchain/<id>` (gitignored), with an install record `.toolchain/<id>.install.json`. Rust is installed with the archive's own `install.sh --prefix=.toolchain/rust --without=rust-docs`.
- Node 24.22.3 (2026-11-10, a security release) is inside the floor, so 24.22.2 is pinned; taking 24.22.3 early needs a recorded Q-47 exception (T14's records).
- The Node matrix (ADR-004), the turbo wrapper, pack-all and the install harness (ADR-006) run only these binaries, never the host's.
- `pnpm install` needs a pnpm before the verified one exists. The installer is dependency-free, so a fresh checkout runs `node tooling/toolchain/install.mjs` before its first `pnpm install` and then uses `.toolchain/pnpm/bin/pnpm`.

## Consequences

- The worktree holds about 1.15 GB of toolchain outside git.
- pnpm stays at 10.32.1, the version that resolved the lockfile and that `packageManager` names. A newer 10.x patch (10.34.9) has cleared the floor; moving to it changes the manifest entry and `packageManager` together. The pinned-pnpm policy is REQ-PLAT-208 (T14).
- The Node manifest entries are darwin-arm64 only, matching the named host (§3.7).

## Alternatives considered

- nvm, rustup or Homebrew: global installs, and rustup downloads components outside this verification.
- Building from source: far slower, with no gain in authenticity over a checksum-verified official archive.

## Revisit trigger

A second host platform; a new Node, pnpm or Rust release the build needs; or T14's pinned-pnpm policy.
