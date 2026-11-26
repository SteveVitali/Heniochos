# T119 — LV-13 docs and examples on tarballs

- **Sequence:** 127 of 148 · **Phase:** 1b · legs · **Kind:** skeleton
- **base_branch:** current checkout
- **Depends on:** T73, T81, GATE-G1, T114, T118
- **Gate status:** none
- **Live stage:** operator-gated: GATE-LIVE-1 share, LV-13 1 run (USD 0.05 / 0.30); no re-run allowance
- **Size budget:** 700 changed lines excl. generated/fixtures (the plan's value; the extend round re-checks it)

> Skeleton only — the body is written after **GATE-G1**. Do not implement this file until
> then; it carries no run line. The round-1b `decompose-spec mode=extend` run writes the body
> after the operator dispositions GATE-G1's readout (pre-authorized under OQ-18).

## Scope (one line)
docs snippets and examples against packed tarballs, plain-terminal walk, CI-13a construction refusals

## Spec §§
- [§3.3](../2_canonical_spec.md#s3-3) — The spine and the two live gates (SR-02)
- [§3.4](../2_canonical_spec.md#s3-4) — Live legs (X4 §5.1 as corrected by X4r1 §4)
- [§3.4.1](../2_canonical_spec.md#s3-4-1) — O3 amendments to the adopted leg tables
- [§3.8](../2_canonical_spec.md#s3-8) — Round-1 budget (Q-57; outside the Q-17 research cap)
- [§3.4.2](../2_canonical_spec.md#s3-4-2) — OQ-02 amendments to the leg tables (added by Amendment 1; it adopts [`leg-amendments-r1.csv`](../2_canonical_spec_artifacts/leg-amendments-r1.csv) by reference beside §3.4.1)
- Leg table: LV-13, [`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 14, adopted by reference (§0.1 item 4)

## REQ coverage
None: `req-index.csv` indexes no requirement id to T119. As a leg ticket it produces the live evidence for the rows its leg observes, each owned by its part ticket (hand-off [§5.5](../decomposition-prompt.md#row-mapping)).

> Amended 2026-11-26: this skeleton also depends on T81a, the run-time insert at chain row 82a of `00_MANIFEST.md` (`082a_T81a__instructions-kit-matrix-and-docs-page.md`; see that manifest's `## Plan extensions` line of 2026-11-26T06:58:49Z). By the coordinator's ruling 1 for T81 of 2026-11-25 (`2026-11-25-T81-ruling-1.txt`, a gitignored work file, SHA256 `ea5cc14112795f169d8f070056bffe60b02d0d72c96c8cf0abb05989fda1da13`), the `instructions` docs page, its Agent Skills conformance matrix and its adopter moved from T81 to T81a, with the LV-13 CI rows of REQ-KRN-706 and REQ-KRN-736, against the packed tarballs. T81a opens the `DEFERRALS.md` row for those rows at its close. The round-1b extend that writes this body reads T81a, not T81, as their source. The page's adopter snippet is `test/adopter.ts`, which imports only `@heniochos/*` entries and `node:` built-ins, or T81a's ADR lists each relative import it keeps, for this leg; `examples/index.csv`'s `instructions` row stays planned. T81 keeps its constructor's refusals at construction, which CI-13a reads.
