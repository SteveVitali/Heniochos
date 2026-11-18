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
