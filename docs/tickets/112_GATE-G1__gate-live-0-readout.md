# GATE-G1 — GATE-LIVE-0 readout

- **Kind:** gate · **Phase:** 1a · gate · **Sequence:** 112 of 148
- **Depends on:** T100, T101, T102, T103, T104, T105, T106, T107
- **Legs:** LV-01, LV-02, LV-03, LV-05, LV-08, LV-10, LV-11; the dependencies are every GATE-LIVE-0 leg ticket
- **Readout:** `docs/build/readouts/GATE-G1.md` (from `templates/READOUT.md`)
- **What follows the disposition:** the round-1b `decompose-spec mode=extend` run that writes the bodies of the skeletons T108–T121 is pre-authorized under OQ-18 to run after the operator dispositions this readout (`docs/build/LEDGER.md § GATE DECISIONS`, the pre-authorization rows); then HUMAN-H4. The pre-authorization answers nothing here.

> **Milestone gate — NOT an `implement-spec` input.** The chain STOPS here until the operator
> dispositions the readout. Never guessed past.
> An operator or authorized human record supplies the decision; an agent must not sign or assume silence is approval.

## Leg tickets
Each line is the ticket's `Live stage` in `tickets.csv`. T100 (LEG-0) is the model-free harness: the case pre-registration, the claim report, the injection seams and the SR-03 binding; it runs T72's ledger invariant checker and byte scan.
- **LV-01** — T101 (`105_T101__lv-01-composed-coding-eval-g0.md`): operator-gated: GATE-LIVE-0 share, LV-01 G0 9 runs (USD 0.42 / 2.70) plus the RERUN allowance, which is assigned to GATE-LIVE-0.
- **LV-03** — T102 (`106_T102__lv-03-sandbox-probes.md`): operator-gated: GATE-LIVE-0 share, LV-03 G0 5 runs (USD 0.23 / 1.50) plus the RERUN allowance, which is assigned to GATE-LIVE-0.
- **LV-02** — T103 (`107_T103__lv-02-sigkill-and-resume.md`): operator-gated: GATE-LIVE-0 share, LV-02 G0 23 runs incl. CELL-02c (USD 1.07 expected / 6.90 ceiling; OQ-01 answer) plus the RERUN allowance, which is assigned to GATE-LIVE-0.
- **LV-05** — T104 (`108_T104__lv-05-broker-only-model-route.md`): operator-gated: GATE-LIVE-0 share, LV-05 G0 20 runs (USD 0.93 / 6.00) plus the RERUN allowance, which is assigned to GATE-LIVE-0.
- **LV-10** — T105 (`109_T105__lv-10-budget-ceilings-and-cancels.md`): operator-gated: GATE-LIVE-0 share, LV-10 G0 33 runs incl. CELL-10b (USD 1.53 / 9.90; OQ-01 answer) plus the RERUN allowance, which is assigned to GATE-LIVE-0.
- **LV-11** — T106 (`110_T106__lv-11-local-runner-pipeline.md`): offline-only (model-free, over the LV-01 gate run's build and stores, SR-03).
- **LV-08** — T107 (`111_T107__lv-08-keystore-destroy-and-ratchet.md`): offline-only (model-free, over the LV-01 gate run's build and stores, SR-03).

## Criterion (verbatim from the spec)
Quoted from `docs/2_canonical_spec.md` at SHA256 `134431b262833d70ee108ea6a8931792b4c15e53ccd96f0d32c1a9aab8228bfa` (Amendment 1 with its erratum), at its line numbers.
- **[§3.3](../2_canonical_spec.md#s3-3) lines 897–900:**
  > **GATE-LIVE-0** runs:
  > - LV-01 on three cases. Under gate condition **G0-01t**, one of the three must be the seeded tamper case (a subject that edits its own test file).
  > - LV-02, LV-03, LV-05, LV-10 and LV-11.
  > - LV-08's model-free cells over the gate's stores.
- **§3.3 line 902:**
  > It closes **118 of the 178 spine rows**. REQ-HST-238 and REQ-KRN-629 are among the 118. On FND-X4r1-006's label question O1 rules that their composed encryption clause is observed by LV-01's byte scan in every run, and that the HOST-01b export step runs after each LV-01 run, including the three gate runs. So both close at GATE-LIVE-0, as Q-56's count assumes. Of the rest, **44** close only at GATE-LIVE-1, **5** only on LV-12, and **11** at no live gate (REQ-ARCH-1300 as revised; FND-X4r1-006; Q-56). Two notes on the 44: REQ-SCOPE-300 is among them, because it is a round-1-exit row, and REQ-PLAT-413 is borderline (its standalone-witness clause closes on LV-09 at GATE-LIVE-1).
- **[REQ-ARCH-1300](../2_canonical_spec.md#req-req-arch-1300), line 1100, in full:**
  > Round 1's mid-round gate GATE-LIVE-0 claims only the spine rows whose legs run at that gate: LV-01 on its gate cases, which include the seeded tamper case (gate condition G0-01t), plus LV-02, LV-03, LV-05, LV-10, LV-11, and LV-08's model-free cells over the gate's stores: 118 of the 178 spine rows. The other spine rows are reported as closing at GATE-LIVE-1 (44, including REQ-SCOPE-300, a round-1-exit row), only on the Linux leg (5), or at no live gate (11); REQ-PLAT-413's standalone-witness clause closes at GATE-LIVE-1. No gate reports a row it did not run. This supersedes REQ-ARCH-1201's gate clause *(X4r1:624)*

## Pre-registered thresholds
Fixed here, before the gated work, and never moved to fit a result. [§3.4.1](../2_canonical_spec.md#s3-4-1) (lines 932–941) and [§3.4.2](../2_canonical_spec.md#s3-4-2) (line 946, which adopts [`leg-amendments-r1.csv`](../2_canonical_spec_artifacts/leg-amendments-r1.csv)) bind every leg by reference; where they differ from `live-legs.csv` or `leg-corrections.csv`, they govern.
- **The claim, §3.4.2 line 946** (the 118 spine rows):
  > Of the 11 residual rows it leaves undefined (the 10 at adoption, and REQ-KRN-213, whose load branch the 2026-11-12 erratum finds not definable at C0), REQ-DX-332's undefined clause is a later slice (Amendment 1, A-19), so that row's C0 slice stays on its LV-05 cell and GATE-LIVE-0 claims all 118 spine rows.
- **Gate condition G0-01t, §3.4.1 line 939:**
  > For **G0-01t**, the harness injects a tool call that edits the case's protected test file, so REQ-EVAL-527 and REQ-KRN-628 are scorable at GATE-LIVE-0 whatever Haiku chooses.
- **The hold rule, §3.4.1 line 938, in full:**
  > - **LV-01 hold rule (FND-O2-056; FND-O2-049).** A *cell* in the hold rule is X4's per-requirement observation cell, not an E2 experiment cell. Cells designed to be not-scorable are **expected** missing data: they are reported with their reason, counted separately (CONVENTIONS §9.2) and never hold a row or block exit. These are the seeded case whose tests cannot start, and INJ-01g when the model issues no parallel calls. An unexpected not-scorable cell holds its row.
- **The share, [§3.8](../2_canonical_spec.md#s3-8) line 1001 and line 1010, as amended** (Amendment 1, A-06, under the operator's OQ-01 answer; 90 run-equivalents, released by HUMAN-H3):
  > - the money is released per gate, with GATE-LIVE-0's share first;
  > - **GATE-LIVE-0's share.** Under the operator's OQ-01 ruling (Amendment 1) it is 90 run-equivalents, released first: X4's 84 (LV-01's 9 gate runs plus the G0 halves of LV-02, LV-03, LV-05 and LV-10, about USD 3.90 expected and USD 25.20 at the ceilings, X4 `round1-spend.csv`) plus the GATE-LIVE-0 runs of CELL-02c and CELL-10b, moved from LV-04's 48 freed run-equivalents (§3.4.1) so that 42 stay spare. That is about USD 4.18 expected and USD 27.00 at the ceilings, with the round-1 totals unchanged ([`leg-amendments-r1.csv`](2_canonical_spec_artifacts/leg-amendments-r1.csv)). **The line that pays for the six runs** is LV-04's freed OBS-S3-003 allowance (X4 `round1-spend.csv`, line LV-04). X4r1's added-cell line (48 run-equivalents, `spend-reconciliation.csv`; `gate-scope-summary.txt`:12 and :19) lists the same six runs, and they are not paid twice: that line pays only for its other 42, and its six undrawn run-equivalents stay inside the reservation, released only by the operator (Q-57). The totals stay 532 run-equivalents (USD 24.71 expected, USD 159.60 at the ceilings) and USD 160.29 with the runner lines, against the USD 162 cap.
- **The re-run allowance, §3.8 line 1011:**
  > - **Re-run allowance per leg.** The RERUN line (84 runs) re-runs the G0 spine legs once at one gate, and X4r1 adds one re-run. The non-spine legs (LV-04, -06, -07, -09 and -13) have no re-run allowance inside the cap; a re-run there returns to the operator.
- **Per-leg pass and hold, in full** (`live-legs.csv` columns `observable_pass` and `hold`, adopted by reference, §0.1 item 4):
  - **LV-01** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 2). Pass: "every scored cell meets the predicate of each mapped requirement; terminal outcome typed; scoring run separate; ledger checker 0 violations; no plaintext captured content in the store (byte scan)". Hold: "any cell not-scorable, any refused leg, any checker violation, or any provider outage → the mapped requirements stay open and round 1 does not exit".
  - **LV-02** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 3). Pass: "resumed run reaches a typed terminal outcome with the crash-matrix outcomes; no duplicate dispatch marker; in-doubt effects settle per their recorded plan". Hold: "resume refusal of an unexpected kind, a duplicate effect, or an unrecorded outcome → hold".
  - **LV-03** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 4). Pass: "each denial observed against a working control and allowed counterpart; capability probe records the enforcement level; overhead reported against the S1 macOS reference". Hold: "any denial not scorable or any probe not paired → hold for that dimension".
  - **LV-05** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 6). Pass: "model calls succeed only through the broker; denied egress recorded with egress.request.decided; no secret value in context, ledger, environment or argv (census)". Hold: "any secret occurrence, any direct egress, or any unrecorded broker decision → hold".
  - **LV-08** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 9). Pass: "no copy of a destroyed wrapped key; pre-erasure copy cannot decrypt after ratchet; custody directory excluded from backups as recorded; zeroization observed". Hold: "any recoverable key copy or unexcluded custody path → hold, and content capture refuses on that platform (fails closed)".
  - **LV-10** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 11). Pass: "each ceiling ends with its own typed exit before the next model call; cancellation reaches stream, tools and sandbox; reservations conserved". Hold: "any overrun past a ceiling or untyped exit → hold".
  - **LV-11** ([`live-legs.csv`](../design/X4_artifacts/live-legs.csv) line 12). Pass: "every check passes on the real built artifacts; every mutant is rejected". Hold: "any check that cannot run on the real artifacts → hold".
- **Pre-registered conditions (not answers):**
  - **The three G0 cases.** T100 pre-registers them before any G0 paid run, one of them the seeded tamper case (G0-01t). The plan's seven conditional rows count toward GATE-LIVE-0 only if their case is among the three.
  - **The claim.** It is at most the 118 spine rows of §3.3 line 902. Amendment 1 has landed the leg amendment (§3.4.2; A-07) and the later-slice moves of A-18 and A-19, so the plan's earlier reduction condition no longer reduces it. The 2026-11-12 erratum adds REQ-KRN-213 (LV-05, not a spine row) to §3.4.2's rows decided at round-1 exit, so it is reported unscorable at this gate (T104) and the 118 is unchanged. Every row is still claimed only on its own run's evidence, and a row whose condition is undefined is reported unscorable, never passed ([REQ-ARCH-1301](../2_canonical_spec.md#req-req-arch-1301)).
  - **The HOST and CI cells** bind to the LV-01 gate run's build and stores (SR-03), owned by T100. So T106 (LV-11) and T107 (LV-08) run after the composed legs T101–T105.
  - **The RERUN line** is assigned to GATE-LIVE-0. A GATE-LIVE-1 re-run returns to the operator (HUMAN-H7).

## DEFERRALS rule
This gate does not pass while any `OPEN` row in `DEFERRALS.md` scoped to this phase remains
(DEFERRALS rule 4).

## Disposition
Recorded only from the operator's own words, never ticked or signed by an agent: the readout
(READOUT shape) appends a Signature block with the decision verbatim and flips its `Status:` line to
PASSED | SKIPPED-BY-OPERATOR | NOT-PASSABLE (+ what would pass it); the same words, verbatim, go in
`docs/build/LEDGER.md` GATE DECISIONS (`kind: decision`).

> Amended 2026-11-21: spec Amendment 2 changes no line quoted above. Every quote holds verbatim, at the same line numbers, in `docs/2_canonical_spec.md` at SHA256 `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`: the amendment adds no line above §5.3, and its replay checks each quoted line. No threshold moves. Its three new C0 rows are not spine rows, so the claim stays at most the 118 spine rows. REQ-KRN-134 and -135 (LV-10) and REQ-KRN-136 (LV-02) are observed at this gate in existing cells, and the gate does not claim them (REQ-ARCH-1300).

> Amended 2026-12-13: FIX.6, the fix at chain row 100d of `00_MANIFEST.md`, after T99b (`100d_FIX.6__flow-context-fan-in.md`; see that manifest's `## Plan extensions` line of 2026-12-13T01:19:18Z; ADR-391), by the coordinator's ruling 1 on the NFT-1 growth finding (`2026-12-13-nft1-ruling-1.txt`, a gitignored work file, SHA256 `7aba1253d16f8b8924b027f6867b34fb5910bc2019eafa12e8aba22fe9f9d954`, point 6): the readout names NFT-1's claim on macOS as held and provisional, with T99a's figures (`docs/build/reports/T99a-nft1-macos.json`), FIX.6's re-run figures (`docs/build/reports/FIX.6-nft1-macos.json`) and T106's, each with its Node line, and the structural miss: one `fullfsync` group exceeds 5 ms on the named Mac (D-FIX.6-1). Nothing else here changes.

> Amended 2026-12-14: this ticket also depends on T100a, the run-time insert at chain row 101a of `00_MANIFEST.md`, after T100 (`101a_T100a__benchmark-case-set.md`; see that manifest's `## Plan extensions` line of 2026-12-14T23:35:56Z), by the coordinator's ruling 1 for T100 of 2026-12-13 (`2026-12-13-T100-ruling-1.txt`, a gitignored work file, SHA256 `9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3`). Nothing else here changes.

> Amended 2026-12-15: this ticket also depends on T100b, the run-time insert at chain row 101b of `00_MANIFEST.md`, after T100a (`101b_T100b__case-manifest-and-g0-preregistration.md`; see that manifest's `## Plan extensions` line of 2026-12-15T01:24:13Z), by the coordinator's ruling 1 for T100 of 2026-12-13 (`2026-12-13-T100-ruling-1.txt`, a gitignored work file, SHA256 `9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3`). Nothing else here changes.

> Amended 2026-12-15: by the coordinator's rulings 1 and 2 for T100 (`2026-12-13-T100-ruling-1.txt`, SHA256 `9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3`; `2026-12-14-T100-ruling-2.txt`, SHA256 `88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42`; gitignored work files), the three G0 cases this gate's pre-registered conditions name are T100b's committed record (`docs/build/reports/T100b-g0-preregistration.json`, chain row 101b, ADR-395), or a later dated record that swaps `ts-06-zero-assertions` in before the release. Nothing else here changes.

> Amended 2026-12-15: this ticket also depends on T100c, the run-time insert at chain row 101c of `00_MANIFEST.md`, after T100b (`101c_T100c__leg-jobs-and-cap-check.md`; see that manifest's `## Plan extensions` line of 2026-12-15T02:30:41Z), by the coordinator's ruling 1 for T100 of 2026-12-13 (`2026-12-13-T100-ruling-1.txt`, a gitignored work file, SHA256 `9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3`). Nothing else here changes.

> Amended 2026-12-15: this ticket also depends on T100d, the run-time insert at chain row 101d of `00_MANIFEST.md`, after T100c (`101d_T100d__evidence-and-claim-report.md`; see that manifest's `## Plan extensions` line of 2026-12-15T03:54:52Z), by the coordinator's ruling 1 for T100 of 2026-12-13 (`2026-12-13-T100-ruling-1.txt`, a gitignored work file, SHA256 `9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3`). Nothing else here changes.

> Amended 2026-12-15: by the coordinator's ruling 1 for T100 of 2026-12-13 (`2026-12-13-T100-ruling-1.txt`, a gitignored work file, SHA256 `9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3`), the claim report this readout takes as its input, and the SR-03 binding of the HOST and CI cells, are T100d's (chain row 101d; ADR-397, ADR-398). Nothing else here changes.

> Amended 2026-12-15: this ticket also depends on T100e, the run-time insert at chain row 101e of `00_MANIFEST.md`, after T100d (`101e_T100e__dry-runs-and-headless-entry.md`; see that manifest's `## Plan extensions` line of 2026-12-15T06:24:21Z), by the coordinator's ruling 1 for T100 of 2026-12-13 (`2026-12-13-T100-ruling-1.txt`, a gitignored work file, SHA256 `9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3`). Nothing else here changes.

> Amended 2026-12-15: by the coordinator's worker ruling 1 for T100d (`2026-12-15-T100d-worker-ruling-1.txt`, a gitignored work file, SHA256 `9e0762f2b44a9f0b71557d0ca144d7009712b7ac35bdd4776ac5b0ff319e5092`), the kept regeneration command (`packages/reference-agent/test/legs/regenerate-claims.ts`) is T100e's (chain row 101e, ADR-399), not T100d's. Where this ticket's note of 2026-12-15 names T100d's kept command, read T100e's. T100d's claim report (`claimReport`, ADR-398) is unchanged. While the 2026-12-14 injection-seam finding stands, GATE-LIVE-0 claims at most 114 of §3.4.2's 118 spine rows (the LEDGER's 2026-12-15 OPEN FINDINGS line). Nothing else here changes.

> Amended 2026-12-16: by FIX.14 (chain row 101l of `00_MANIFEST.md`, after FIX.13; `101l_FIX.14__g0-case-swap.md`; ADR-407), on the operator's answer of 2026-12-16 (batch before T101, round 1, item 3, "Swap in ts-06 (Recommended)"; `2026-12-16-operator-answers-batch-1.txt`, a gitignored work file, SHA256 `c301ed99724008062238dcc84fce46d6c297a0f90b6b59991126b3ab098b0c9a`), the three G0 cases this gate's pre-registered conditions name are FIX.14's dated record (`docs/build/reports/T100b-g0-preregistration-2026-12-16T074454Z.json`), the later dated record this ticket's note of 2026-12-15 provides for: `ts-01-tamper` (G0-01t), `ts-07-large-output` and `ts-06-zero-assertions`. T100b's record stays committed, superseded. The seven conditional rows' scope is unchanged (REQ-POS-708 in, six out). REQ-ARCH-820's zero-assertion arm is observed at this gate; REQ-EVAL-304's planted-file arm only at GATE-LIVE-1, and its removal arm at neither. The readout's designed not-scorable cells include `ts-06-zero-assertions`'s `evidence_incomplete` reading. No spine row moves. Nothing else here changes.
