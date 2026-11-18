# T112 — Release evidence (unsigned, unpublished)

- **Sequence:** 117 of 148 · **Phase:** 1b · platform · **Kind:** skeleton
- **base_branch:** current checkout
- **Depends on:** GATE-G1, T111
- **Gate status:** none
- **Live stage:** offline-only
- **Size budget:** 1040 changed lines excl. generated/fixtures (the plan's value; the extend round re-checks it)

> Skeleton only — the body is written after **GATE-G1**. Do not implement this file until
> then; it carries no run line. The round-1b `decompose-spec mode=extend` run writes the body
> after the operator dispositions GATE-G1's readout (pre-authorized under OQ-18).

## Scope (one line)
release collection through the shared evaluator, release-manifest@1 generator and verifier, per-target SPDX 2.3, inventory bound to notices, trust-root rotation, publishing-credential isolation and signing procedures

## Spec §§
- [§4.4](../2_canonical_spec.md#s4-4) — `testkit`
- [§13.3](../2_canonical_spec.md#s13-3) — Licence, governance, releases, versioning and naming (L4; Q-11; Q-15)

## REQ coverage
9 ids, exactly as `req-index.csv` indexes them to T112 (role in brackets):
- [REQ-PLAT-422](../2_canonical_spec.md#req-req-plat-422) [release]
- [REQ-PLAT-605](../2_canonical_spec.md#req-req-plat-605) [release]
- [REQ-PLAT-614](../2_canonical_spec.md#req-req-plat-614) [impl]
- [REQ-PLAT-616](../2_canonical_spec.md#req-req-plat-616) [release]
- [REQ-PLAT-617](../2_canonical_spec.md#req-req-plat-617) [release]
- [REQ-PLAT-618](../2_canonical_spec.md#req-req-plat-618) [release]
- [REQ-PLAT-619](../2_canonical_spec.md#req-req-plat-619) [release]
- [REQ-PLAT-620](../2_canonical_spec.md#req-req-plat-620) [release]
- [REQ-PLAT-621](../2_canonical_spec.md#req-req-plat-621) [release]
