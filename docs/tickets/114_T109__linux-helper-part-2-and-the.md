# T109 — Linux helper part 2 and the LV-12 matrix

- **Sequence:** 114 of 148 · **Phase:** 1b · model+compute · **Kind:** skeleton
- **base_branch:** current checkout
- **Depends on:** GATE-G1, T108
- **Gate status:** none
- **Live stage:** offline-only
- **Size budget:** 1190 changed lines excl. generated/fixtures (the plan's value; the extend round re-checks it)

> Skeleton only — the body is written after **GATE-G1**. Do not implement this file until
> then; it carries no run line. The round-1b `decompose-spec mode=extend` run writes the body
> after the operator dispositions GATE-G1's readout (pre-authorized under OQ-18).

## Scope (one line)
full mode namespaces and read-only-root view, inherited-descriptor relay to the broker, relay byte verification, inspection and signal denial, the LV-12 probe matrix bound by sourceSha and helper digest

## Spec §§
- [§7.1](../2_canonical_spec.md#s7-1) — `sandbox`
- [§7.2](../2_canonical_spec.md#s7-2) — `egress`
- [§13.2](../2_canonical_spec.md#s13-2) — Dependency, licence and supply-chain policy (L3; S6; U5; Q-6; Q-47; Q-35; Q22-2 A)

## REQ coverage
7 ids, exactly as `req-index.csv` indexes them to T109 (role in brackets):
- [REQ-ARCH-1204](../2_canonical_spec.md#req-req-arch-1204) [impl]
- [REQ-ARCH-1205](../2_canonical_spec.md#req-req-arch-1205) [impl]
- [REQ-ARCH-1303](../2_canonical_spec.md#req-req-arch-1303) [impl]
- [REQ-PLAT-224](../2_canonical_spec.md#req-req-plat-224) [impl]
- [REQ-SEC-103](../2_canonical_spec.md#req-req-sec-103) [impl]
- [REQ-SEC-419](../2_canonical_spec.md#req-req-sec-419) [impl]
- [REQ-SEC-902](../2_canonical_spec.md#req-req-sec-902) [impl]
