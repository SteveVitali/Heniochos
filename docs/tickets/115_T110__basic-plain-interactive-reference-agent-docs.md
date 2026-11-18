# T110 — Basic plain interactive; reference-agent docs

- **Sequence:** 115 of 148 · **Phase:** 1b · measurement+surfaces · **Kind:** skeleton
- **base_branch:** current checkout
- **Depends on:** T96, GATE-G1
- **Gate status:** none
- **Live stage:** offline-only
- **Size budget:** 1170 changed lines excl. generated/fixtures (the plan's value; the extend round re-checks it)

> Skeleton only — the body is written after **GATE-G1**. Do not implement this file until
> then; it carries no run line. The round-1b `decompose-spec mode=extend` run writes the body
> after the operator dispositions GATE-G1's readout (pre-authorized under OQ-18).

## Scope (one line)
run kept open between turns, plain renderer with keyboard parity, approval UI, reconnect and replay, terminal sanitising, no-colour/no-motion, accessibility; reference-agent docs page

## Spec §§
- [§12.1](../2_canonical_spec.md#s12-1) — `reference-agent`
- [§13.7](../2_canonical_spec.md#s13-7) — Build-process and program requirements

## REQ coverage
7 ids, exactly as `req-index.csv` indexes them to T110 (role in brackets):
- [REQ-DX-306](../2_canonical_spec.md#req-req-dx-306) [impl]
- [REQ-DX-308](../2_canonical_spec.md#req-req-dx-308) [impl]
- [REQ-DX-310](../2_canonical_spec.md#req-req-dx-310) [impl]
- [REQ-DX-313](../2_canonical_spec.md#req-req-dx-313) [impl]
- [REQ-DX-314](../2_canonical_spec.md#req-req-dx-314) [impl]
- [REQ-POS-1404](../2_canonical_spec.md#req-req-pos-1404) [impl]
- [REQ-SCOPE-321](../2_canonical_spec.md#req-req-scope-321) [a-ac]
