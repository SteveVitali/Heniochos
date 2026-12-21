# HUMAN-H3 — GATE-LIVE-0 release (90 run-equivalents, USD 4.18 expected / 27.00 at the ceilings; OQ-01 answer)

- **Kind:** human · **Phase:** 1a · human · **Sequence:** 104 of 148
- **Blocks:** T101–T105, the paid GATE-LIVE-0 legs. T101 lists it directly (`tickets.csv`); T102–T105 wait through T101. T106 (LV-11) and T107 (LV-08) are model-free.
- **Owner:** operator   **Scheduled:** before the paid GATE-LIVE-0 leg tickets (T101), after HUMAN-H2
- **Withheld until done:** every GATE-LIVE-0 live claim.
- **Deferrals so far:** 0   <!-- a second deferral stops the chain for an explicit operator choice -->
- **Readout:** `docs/build/readouts/HUMAN-H3.md` (from `templates/READOUT.md`)
- **Source:** Q-57 (released per gate, GATE-LIVE-0 first); spec [§3.8](../2_canonical_spec.md#s3-8) line 1001, and line 1010 as amended (Amendment 1, A-06, under the operator's OQ-01 answer, verbatim in [`a1-operator-answers.md`](../2_canonical_spec_artifacts/a1-operator-answers.md) line 13). The plan's "line 1004" is the pre-amendment line; the amended spec states the share at line 1010.

> **Operator work — NOT an `implement-spec` input.** These are actions only the operator can
> take (account registration, procurement, outreach, a credential).
> An operator or authorized human record supplies the decision; an agent must not sign or assume silence is approval.
> Code tickets may proceed past this row only by opening D-rows that cite it and name the claims
> they withhold. The row itself is never skipped by default. Deferring it again needs the
> operator's explicit words: keep with a new date, amend the spec, or waive by ADR.

## Checklist
- [x] Release GATE-LIVE-0's share as spec §3.8 line 1010 states it: 90 run-equivalents, about USD 4.18 expected and USD 27.00 at the ceilings. It supersedes hand-off §6's 84 by the hand-off's Amendment 1 addendum. <!-- tick with `date -u +%F` + evidence pointer when done --> — ticked 2026-12-21: the operator's words in `docs/build/LEDGER.md § GATE DECISIONS` (HUMAN-H3, the row of 2026-12-16T05:45:43Z; the confirmation of 2026-12-21T16:47:29Z) and `docs/build/readouts/HUMAN-H3.md`
- [x] The release covers these leg lines (`tickets.csv` live stages): T101 LV-01 G0, 9 runs (USD 0.42 / 2.70); T102 LV-03 G0, 5 runs (0.23 / 1.50); T103 LV-02 G0, 23 runs including CELL-02c (1.07 / 6.90); T104 LV-05 G0, 20 runs (0.93 / 6.00); T105 LV-10 G0, 33 runs including CELL-10b (1.53 / 9.90). — ticked 2026-12-21: the operator's words in `docs/build/LEDGER.md § GATE DECISIONS` (HUMAN-H3, the row of 2026-12-16T05:45:43Z; the confirmation of 2026-12-21T16:47:29Z) and `docs/build/readouts/HUMAN-H3.md`
- [x] Record whether the re-run allowance (the RERUN line, §3.8 line 1011), which the plan assigns to GATE-LIVE-0, is released with this share. A re-run not released returns to the operator (HUMAN-H7). — ticked 2026-12-21: the operator's words in `docs/build/LEDGER.md § GATE DECISIONS` (HUMAN-H3, the row of 2026-12-16T05:45:43Z; the confirmation of 2026-12-21T16:47:29Z) and `docs/build/readouts/HUMAN-H3.md`
- [ ] Before each paid job: HUMAN-H2 is ticked and the reservation bound holds (§3.8 line 1009). Only then is `STOP-PAID` lifted for that job (manifest § Operating rules, project rule 4).

## Exit criterion
The operator's release words, naming the share, are recorded verbatim in `docs/build/LEDGER.md § GATE DECISIONS` and in the readout. The release answers no gate: GATE-G1 stays the operator's.

## DEFERRALS rule for tickets that run before this completes
A ticket that depends on this row but runs before it is ticked opens a `D-<TICKET>-<n>` row
(kind `P`) in `DEFERRALS.md` — why deferred = "H3 pending · withholds: <claim>", unblocked by =
"H3 · owner: <who> · trigger: <date -u +%F | ticket id>", how to verify — and reports "gate
pending": never a failure, never a fabricated pass, never a claim this row withholds (DEFERRALS
rule 5).
