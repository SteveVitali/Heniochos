# L3 native adapter licence evidence

Read window: 2026-10-26T18:14:33Z–2026-10-26T18:25:54Z. This is an artifact licence screen; no native package was built or executed. Public metadata and local hashes only, USD 0.

## Temporal

The published `@temporalio/core-bridge@1.24.0` archive has SHA-1 `c5373ad16a9573e46f4271e29d7573c59e4b06c6` and its SHA-256 is in `package-evidence.json`. The release tag `v1.24.0` resolves to `temporalio/sdk-typescript@1fd1c81a0383f5f5c7923dd735472c7d1ffdc867`. Reading `.gitmodules` and the `packages/core-bridge/sdk-core` gitlink at that tag associates the published SDK's source with `temporalio/sdk-rust@db635f0f21b0168a01f993e0f1b6c0f1983ec2bc`.

The source [LICENSE.txt](https://raw.githubusercontent.com/temporalio/sdk-rust/db635f0f21b0168a01f993e0f1b6c0f1983ec2bc/LICENSE.txt), L1–21, is MIT. Its bytes equal the published `sdk-core/LICENSE.txt`; both SHA-256 values are `cf8fe04521deeb6f99f644570bc8bee71c11dc410dbb72bccfb3a51829860c7b`. The published package's package.json L1–25 and Cargo.toml L1–44 were read. This verifies the source licence association, **not** that each platform `.node` binary was built from that source or that all Cargo dependencies are MIT. Full native closure and build attestation remain a pre-release gate.

Reproduction: `git ls-remote https://github.com/temporalio/sdk-typescript refs/tags/v1.24.0`; single-file `git -c gc.auto=0 show <tag-commit>:.gitmodules`; `git ls-tree <tag-commit> packages/core-bridge/sdk-core`; SHA-256 comparison of the published licence and the pinned raw licence. No clone HEAD was moved.

## Restate

The exact `restate-sdk-shared-core-8.1.0.crate` archive was independently hashed and checked against the public [crates.io record](https://crates.io/api/v1/crates/restate-sdk-shared-core/8.1.0) at **2026-10-26T18:25:54Z**. Both checksums are `508098a994e131960dfa3ba4306a50605fdc1cc281875dfef28926c5b88c3b9b`; machine-readable result is `restate-crate-evidence.json`. The archive LICENSE L1–21 is MIT; Cargo.toml L12–35 supplies package/version and features, and `.cargo_vcs_info.json` records `50788ca1f234d96d89d3bc0967e5c6063d6d946c`.

`restatedev/sdk-typescript@b1080a11984b35419e0e825a0e82bc17c656a22d:sdk-shared-core-wasm-bindings/Cargo.toml` L1–16 selects version 8.1.0 with `request_identity`, `rust_crypto` and `tracing_pretty`; those features' dependencies still require a full closure audit. The **crate was uploaded 2026-10-20T17:55:53.384924Z**, so it remains inspection-only until **2026-10-27T17:55:53.384924Z**, with fresh time/digest evidence at admission. No Q-47 exception is claimed. Server BSL terms are separate from the SDK.

Reproduction: Python `urllib.request` to the public version API with a non-secret User-Agent; `hashlib.sha256` of the exact archive; single-file git show of the binding manifest. The archive was inspected but never executed or built.

## DBOS

Published `@dbos-inc/dbos-sdk@5.3.0` SHA-1 `b4635c33885bd044d8c7001cffdcc6029a247b07`: LICENSE L1–13 MIT, package.json L106–119 ordinary dependencies and optional peer. The ordinary dependency list is commander, pg, serialize-error, superjson and yaml. The optional enterprise peer is `@dbos-inc/dbos-enterprise` at `~5.3.0`, marked optional. Therefore the SDK does not pull Conductor through an ordinary dependency, but the enterprise path must be excluded and absence-tested rather than described as nonexistent.

[Conductor licence](https://www.dbos.dev/conductor-license) read at 2026-10-26T18:05:09Z: production and redistribution have separate conditions from development/testing. This screen does not admit the proprietary peer. A Heniochos SDK-only satellite must work with that peer absent and refuse its unavailable features explicitly.

## Limits and obligation result

OBS-R6-003's requested exact licence texts, Conductor terms and published dependency list have been read. The source grants permit proceeding with SDK-only design; they do not admit a production binary closure. Missing native provenance, transitive notice inventories, target-specific binaries and proprietary-peer absence fixtures are retained as OBS-L3-003 for L7, with legal distribution decisions in L4.
