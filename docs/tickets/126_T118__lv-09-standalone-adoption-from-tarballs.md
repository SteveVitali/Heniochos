# T118 — LV-09 standalone adoption from tarballs

- **Sequence:** 126 of 148 · **Phase:** 1b · legs · **Kind:** skeleton
- **base_branch:** current checkout
- **Depends on:** HUMAN-H1, T100, HUMAN-H2, GATE-G1, T111, HUMAN-H4
- **Gate status:** none
- **Live stage:** operator-gated: GATE-LIVE-1 share, LV-09 9 runs (USD 0.42 / 2.70); no re-run allowance
- **Size budget:** 1100 changed lines excl. generated/fixtures (the plan's value; the extend round re-checks it)

> Skeleton only — the body is written after **GATE-G1**. Do not implement this file until
> then; it carries no run line. The round-1b `decompose-spec mode=extend` run writes the body
> after the operator dispositions GATE-G1's readout (pre-authorized under OQ-18).

## Scope (one line)
pack-and-install harness on empty caches, hand-rolled loop adopting model, budget, sandbox, ledger, keystore port and evals from tarballs, tested trains with kernel-free examples, the H/K pairing fixture then live; owns the H/K pairing fixture with REQ-PLAT-409

## Spec §§
- [§3.3](../2_canonical_spec.md#s3-3) — The spine and the two live gates (SR-02)
- [§3.4](../2_canonical_spec.md#s3-4) — Live legs (X4 §5.1 as corrected by X4r1 §4)
- [§3.4.1](../2_canonical_spec.md#s3-4-1) — O3 amendments to the adopted leg tables
- [§3.8](../2_canonical_spec.md#s3-8) — Round-1 budget (Q-57; outside the Q-17 research cap)
- [§4.4](../2_canonical_spec.md#s4-4) — `testkit`
- [§12.6](../2_canonical_spec.md#s12-6) — `sdk`
- [§3.4.2](../2_canonical_spec.md#s3-4-2) — OQ-02 amendments to the leg tables (added by Amendment 1; it adopts [`leg-amendments-r1.csv`](../2_canonical_spec_artifacts/leg-amendments-r1.csv) by reference beside §3.4.1)
- Leg table: LV-09, [`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 10, adopted by reference (§0.1 item 4)

## REQ coverage
3 ids, exactly as `req-index.csv` indexes them to T118 (role in brackets):
- [REQ-DX-180](../2_canonical_spec.md#req-req-dx-180) [impl]
- [REQ-DX-500](../2_canonical_spec.md#req-req-dx-500) [impl]
- [REQ-PLAT-409](../2_canonical_spec.md#req-req-plat-409) [impl]
