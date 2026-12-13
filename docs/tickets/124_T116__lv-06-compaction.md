# T116 — LV-06 compaction

- **Sequence:** 124 of 148 · **Phase:** 1b · legs · **Kind:** skeleton
- **base_branch:** current checkout
- **Depends on:** HUMAN-H1, T84, T100, HUMAN-H2, GATE-G1, HUMAN-H4
- **Gate status:** none
- **Live stage:** operator-gated: GATE-LIVE-1 share, LV-06 30 run-equivalents at the USD 0.90 envelope (USD 1.39 / 9.00); no re-run allowance
- **Size budget:** 700 changed lines excl. generated/fixtures (the plan's value; the extend round re-checks it)

> Skeleton only — the body is written after **GATE-G1**. Do not implement this file until
> then; it carries no run line. The round-1b `decompose-spec mode=extend` run writes the body
> after the operator dispositions GATE-G1's readout (pre-authorized under OQ-18).

## Scope (one line)
summarize-oldest on threshold and on overflow, state block and handles, resume after compaction; long cases at the USD 0.90 envelope

## Spec §§
- [§3.3](../2_canonical_spec.md#s3-3) — The spine and the two live gates (SR-02)
- [§3.4](../2_canonical_spec.md#s3-4) — Live legs (X4 §5.1 as corrected by X4r1 §4)
- [§3.4.1](../2_canonical_spec.md#s3-4-1) — O3 amendments to the adopted leg tables
- [§3.8](../2_canonical_spec.md#s3-8) — Round-1 budget (Q-57; outside the Q-17 research cap)
- [§3.4.2](../2_canonical_spec.md#s3-4-2) — OQ-02 amendments to the leg tables (added by Amendment 1; it adopts [`leg-amendments-r1.csv`](../2_canonical_spec_artifacts/leg-amendments-r1.csv) by reference beside §3.4.1)
- Leg table: LV-06, [`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 7, adopted by reference (§0.1 item 4)

## REQ coverage
None: `req-index.csv` indexes no requirement id to T116. As a leg ticket it produces the live evidence for the rows its leg observes, each owned by its part ticket (hand-off [§5.5](../decomposition-prompt.md#row-mapping)).

> Amended 2026-12-13: FIX.6, the fix at chain row 100d of `00_MANIFEST.md`, after T99b (`100d_FIX.6__flow-context-fan-in.md`; see that manifest's `## Plan extensions` line of 2026-12-13T01:19:18Z; ADR-391), by the coordinator's ruling 1 on the NFT-1 growth finding (`2026-12-13-nft1-ruling-1.txt`, a gitignored work file, SHA256 `7aba1253d16f8b8924b027f6867b34fb5910bc2019eafa12e8aba22fe9f9d954`): a `flow.context.bound` names as inputs only the segment facts no earlier context of its run's chain joined, with the previous context as `prior`, and its sealed label is unchanged. Where LV-06's leg of REQ-SEC-704 (D-T70-6) checks that the run's input labels appear on the assembled context, the retained state and the compaction summary, read the context's label (its `derived.label`, under current read authority) or follow `prior`, never the record's `inputs` alone; a `retained-state` derivation appears only when a request's new facts pass 32. Nothing else here changes.
