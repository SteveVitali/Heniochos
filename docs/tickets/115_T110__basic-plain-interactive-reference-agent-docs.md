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

> Amended 2026-12-10: by the coordinator's ruling 3 for T96 of 2026-12-10 (`2026-12-10-T96-ruling-3.txt`, a gitignored work file, SHA256 `5df3a53a7eca422de3c9918538b167a69e605648fb8e7aa8789279a1d3d5d4e5`) and its ruling 5 for the T96 split (`2026-12-10-T96-split-ruling-5.txt`, SHA256 `6863b320eb5c1a7dc155c1ba22a177cef4f301cf2edf1fba3fbd4c6da1abe76b`), T96 was split four ways, so this ticket also depends on T96a, T96b and T96c, the run-time inserts at chain rows 97a, 97b and 97c of `00_MANIFEST.md` (`097a_T96a__headless-run-path.md` and `097b_T96b__live-controls-and-gates.md`, see that manifest's `## Plan extensions` lines; T96c is inserted at T96b's close). The headless renderer of T62's `ApprovalView` is T96b's (ADR-377) and passes testkit's `approvalViewSuite`; this ticket's plain renderer runs the same suite (D-T62-2). The headless run path, its framing and its replay from the cursor are T96a's (ADR-376, whose cursor rules are its decision 6, as ADR-377's errata section states). The headless `presentation@1` gate is T96c's (ADR-378). Nothing else here changes.
