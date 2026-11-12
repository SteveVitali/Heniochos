# T113 — Docs tooling and cross-part docs

- **Sequence:** 118 of 148 · **Phase:** 1b · platform · **Kind:** skeleton
- **base_branch:** current checkout
- **Depends on:** GATE-G1, T112
- **Gate status:** none
- **Live stage:** offline-only
- **Size budget:** 1090 changed lines excl. generated/fixtures (the plan's value; the extend round re-checks it)

> Skeleton only — the body is written after **GATE-G1**. Do not implement this file until
> then; it carries no run line. The round-1b `decompose-spec mode=extend` run writes the body
> after the operator dispositions GATE-G1's readout (pre-authorized under OQ-18).

## Scope (one line)
census join (supplement governs), version binding, references from the public registry, snippet compile-and-execute on packed tarballs, llms.txt and Markdown alternates, evidence labels, per-entry oracles, version routes, example freshness, identity docs

## Spec §§
- [§8.5](../2_canonical_spec.md#s8-5) — `identity`
- [§13.6](../2_canonical_spec.md#s13-6) — Documentation, examples and onboarding (U6)

## REQ coverage
11 ids, exactly as `req-index.csv` indexes them to T113 (role in brackets):
- [REQ-DX-600](../2_canonical_spec.md#req-req-dx-600) [impl]
- [REQ-DX-601](../2_canonical_spec.md#req-req-dx-601) [impl]
- [REQ-DX-603](../2_canonical_spec.md#req-req-dx-603) [impl]
- [REQ-DX-604](../2_canonical_spec.md#req-req-dx-604) [impl]
- [REQ-DX-605](../2_canonical_spec.md#req-req-dx-605) [impl]
- [REQ-DX-606](../2_canonical_spec.md#req-req-dx-606) [release]
- [REQ-DX-615](../2_canonical_spec.md#req-req-dx-615) [impl]
- [REQ-DX-621](../2_canonical_spec.md#req-req-dx-621) [impl]
- [REQ-DX-622](../2_canonical_spec.md#req-req-dx-622) [release]
- [REQ-DX-625](../2_canonical_spec.md#req-req-dx-625) [impl]
- [REQ-PLAT-534](../2_canonical_spec.md#req-req-plat-534) [impl]
