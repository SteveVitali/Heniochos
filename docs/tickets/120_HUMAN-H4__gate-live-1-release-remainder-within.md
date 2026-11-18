# HUMAN-H4 — GATE-LIVE-1 release (remainder within the cap)

- **Kind:** human · **Phase:** 1b · human · **Sequence:** 120 of 148
- **Blocks:** T115–T119 and T121, the paid GATE-LIVE-1 legs. T115, T116, T117 and T118 list it directly (`tickets.csv`); T119 and T121 wait through them. T120 is model-free (HUMAN-H5, HUMAN-H6).
- **Owner:** operator   **Scheduled:** before the paid GATE-LIVE-1 leg tickets (T115), after the operator dispositions GATE-G1
- **Withheld until done:** every GATE-LIVE-1 live claim; LV-04, -06, -07, -09 and -13 have no re-run allowance.
- **Deferrals so far:** 0   <!-- a second deferral stops the chain for an explicit operator choice -->
- **Readout:** `docs/build/readouts/HUMAN-H4.md` (from `templates/READOUT.md`)
- **Source:** Q-57; spec [§3.8](../2_canonical_spec.md#s3-8) lines 1001–1006, 1011 and 1013; hand-off [§6](../decomposition-prompt.md#budget-r1).

> **Operator work — NOT an `implement-spec` input.** These are actions only the operator can
> take (account registration, procurement, outreach, a credential).
> An operator or authorized human record supplies the decision; an agent must not sign or assume silence is approval.
> Code tickets may proceed past this row only by opening D-rows that cite it and name the claims
> they withhold. The row itself is never skipped by default. Deferring it again needs the
> operator's explicit words: keep with a new date, amend the spec, or waive by ADR.

## Checklist
- [ ] Release the remainder within the cap for the GATE-LIVE-1 legs (hand-off §6), against the reservation bound (§3.8 line 1009). <!-- tick with `date -u +%F` + evidence pointer when done -->
- [ ] The release covers these leg lines (`tickets.csv` live stages): T115 LV-04, 166 run-equivalents reserved (160 + CELL-04b and CELL-04e) and 118 used (of the 48 freed, 6 moved to GATE-LIVE-0 under the OQ-01 answer and 42 stay spare; `leg-amendments-r1.csv` line 123); T116 LV-06, 30 run-equivalents at the USD 0.90 envelope (USD 1.39 / 9.00; §3.8 line 1013); T117 LV-07, 14 runs (0.65 / 4.20); T118 LV-09, 9 runs (0.42 / 2.70); T119 LV-13, 1 run (0.05 / 0.30); T121, the G1 halves, 132 runs (LV-01 36, LV-02 32, LV-03 5, LV-05 20, LV-10 39; USD 6.12 / 39.60; CELL-02c's and CELL-10b's GATE-LIVE-0 runs are in the 90-run share, §3.8).
- [ ] Record that re-runs are manual and drawn from the allowance, with failed attempts counted (§3.8 line 1002). These legs have no re-run inside the cap (the RERUN line is assigned to GATE-LIVE-0), so any re-run returns to the operator (HUMAN-H7).
- [ ] Before each paid job, the reservation bound holds and HUMAN-H2 is ticked; only then is `STOP-PAID` lifted for that job (manifest § Operating rules, project rule 4).

## Exit criterion
The operator's release words, naming the remainder, are recorded verbatim in `docs/build/LEDGER.md § GATE DECISIONS` and in the readout. The release answers no gate: GATE-G2 stays the operator's.

## DEFERRALS rule for tickets that run before this completes
A ticket that depends on this row but runs before it is ticked opens a `D-<TICKET>-<n>` row
(kind `P`) in `DEFERRALS.md` — why deferred = "H4 pending · withholds: <claim>", unblocked by =
"H4 · owner: <who> · trigger: <date -u +%F | ticket id>", how to verify — and reports "gate
pending": never a failure, never a fabricated pass, never a claim this row withholds (DEFERRALS
rule 5).
