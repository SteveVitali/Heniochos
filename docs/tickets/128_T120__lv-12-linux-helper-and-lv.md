# T120 — LV-12 Linux helper and LV-14 Windows refusal

- **Sequence:** 128 of 148 · **Phase:** 1b · legs · **Kind:** skeleton
- **base_branch:** current checkout
- **Depends on:** HUMAN-H1, T100, GATE-G1, T109, HUMAN-H5, HUMAN-H6
- **Gate status:** none
- **Live stage:** operator-gated: runner pushes only (model-free, no model key): up to 3 LV-12 jobs of 30 min and 3 LV-14 jobs of 5 min (USD 0.69 worst case), each push its own question
- **Size budget:** 1000 changed lines excl. generated/fixtures (the plan's value; the extend round re-checks it)

> Skeleton only — the body is written after **GATE-G1**. Do not implement this file until
> then; it carries no run line. The round-1b `decompose-spec mode=extend` run writes the body
> after the operator dispositions GATE-G1's readout (pre-authorized under OQ-18).

## Scope (one line)
hosted-runner workflows: LV-12 on recorded ubuntu-24.04 in both modes over every dimension cell, LV-14 Windows typed refusal; model-free, no secrets; each push its own question; an engine start failure on the Windows runner is recorded as "refusal unverified" (OQ-22)

## Spec §§
- [§3.3](../2_canonical_spec.md#s3-3) — The spine and the two live gates (SR-02)
- [§3.4](../2_canonical_spec.md#s3-4) — Live legs (X4 §5.1 as corrected by X4r1 §4)
- [§3.4.1](../2_canonical_spec.md#s3-4-1) — O3 amendments to the adopted leg tables
- [§3.8](../2_canonical_spec.md#s3-8) — Round-1 budget (Q-57; outside the Q-17 research cap)
- [§3.4.2](../2_canonical_spec.md#s3-4-2) — OQ-02 amendments to the leg tables (added by Amendment 1; it adopts [`leg-amendments-r1.csv`](../2_canonical_spec_artifacts/leg-amendments-r1.csv) by reference beside §3.4.1)
- Leg tables: LV-12, [`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 13; LV-14, [`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 15, adopted by reference (§0.1 item 4)

## REQ coverage
None: `req-index.csv` indexes no requirement id to T120. As a leg ticket it produces the live evidence for the rows its leg observes, each owned by its part ticket (hand-off [§5.5](../decomposition-prompt.md#row-mapping)).
