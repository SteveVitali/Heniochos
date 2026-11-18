# O3r1 — requirement-map proposals

Generated 2026-11-11T00:02:33Z by `O3R1_STAMP=2026-11-11T00:02:33Z node docs/planning/work/O3r1/registers.mjs` (repository root). There is one row for each requirement whose text O3r1 changed, for the coordinator to apply to `docs/planning/registers/requirement-map.csv`. The header equals that register's. Every field is copied from the register's current last row for the id, with `disposition` set to `revised`. Both rows are marked `revised` in the spec body and in Appendix A.

- **Rows:** 2, both `revised`. No new ids, and no tier, acceptance-layer or part change.
- **REQ-ARCH-1201:** identical to the current last row. The text changed but no register field did, because the register has no text column and the row is already `revised`. Applying it is a no-op the coordinator may skip.
- **REQ-ARCH-1504:** disposition `adopted` → `revised` (text narrowed by O3r1); every other field is unchanged.

```csv
req_id,unit_id,outline_ids,decision_ids,note_anchor,spec_anchor,tier,acceptance_layer,disposition
REQ-ARCH-1201,X4,OL-017;OL-023;OL-050;OL-055;OL-122,Q-22;SR-02,docs/design/X4_tier_ladder_live_core.md#L943,docs/2_canonical_spec.md#req-req-arch-1201,spec,engineered,revised
REQ-ARCH-1504,O3,OL-011;OL-015;OL-016;OL-019;OL-020;OL-074;OL-075,Q-60,docs/2_canonical_spec.md#appx-e,docs/2_canonical_spec.md#req-req-arch-1504,C0,fixture-verified,revised
```
