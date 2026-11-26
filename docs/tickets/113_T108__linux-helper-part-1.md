# T108 — Linux helper part 1

- **Sequence:** 113 of 148 · **Phase:** 1b · model+compute · **Kind:** skeleton
- **base_branch:** current checkout
- **Depends on:** T15, T61, GATE-G1
- **Gate status:** none
- **Live stage:** offline-only
- **Size budget:** 1270 changed lines excl. generated/fixtures (the plan's value; the extend round re-checks it)

> Skeleton only — the body is written after **GATE-G1**. Do not implement this file until
> then; it carries no run line. The round-1b `decompose-spec mode=extend` run writes the body
> after the operator dispositions GATE-G1's readout (pre-authorized under OQ-18).

## Scope (one line)
helper exec-boundary protocol, Rust build with digest provenance, digest and protocol check before first use, partial-mode mechanisms, TypeScript Linux backend with refusals and process-group teardown

## Spec §§
- [§7.1](../2_canonical_spec.md#s7-1) — `sandbox`
- [§13.1](../2_canonical_spec.md#s13-1) — Runtime and toolchain (L1; Q-46; Q-3; ADR-02)

## REQ coverage
7 ids, exactly as `req-index.csv` indexes them to T108 (role in brackets):
- [REQ-ARCH-1302](../2_canonical_spec.md#req-req-arch-1302) [impl]
- [REQ-PLAT-107](../2_canonical_spec.md#req-req-plat-107) [impl]
- [REQ-PLAT-108](../2_canonical_spec.md#req-req-plat-108) [impl]
- [REQ-PLAT-109](../2_canonical_spec.md#req-req-plat-109) [impl]
- [REQ-SEC-109](../2_canonical_spec.md#req-req-sec-109) [impl]
- [REQ-SEC-900](../2_canonical_spec.md#req-req-sec-900) [impl]
- [REQ-SEC-901](../2_canonical_spec.md#req-req-sec-901) [impl]

> Amended 2026-11-26: by the coordinator's ruling 1 for T82 of 2026-11-26 (`2026-11-26-T82-ruling-1.txt`, a gitignored work file, SHA256 `a6fd158e6540a05cc6e1971ff3f38aca1c242a3f56ca82ed2021b61175a915cc`), the run-time insert T82a (chain row 83a of `00_MANIFEST.md`, `083a_T82a__macos-sessions-and-tools-mcp-kit.md`) implements T82's additive `contracts` session seam, `InteractiveExec` (start, stdin write, streamed stdout and stderr, exit and kill), in the macOS backend this skeleton mirrors. It also passes the seam through the sandbox core's handle behind the checks a command passes. The `tools-mcp` client starts every stdio MCP server through that seam (REQ-SEC-300, REQ-KRN-441). The round-1b extend that writes this body reads T82's and T82a's ADRs. It either has the Linux backend implement the seam, or records that the Linux backend refuses a session at C0 and holds REQ-SEC-300's Linux claim. D-T61-5's placement question covers the macOS session too. This skeleton's dependencies and size budget are unchanged.
