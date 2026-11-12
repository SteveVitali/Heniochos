# HUMAN-H7 — Any cell beyond the cap

- **Kind:** human · **Phase:** 1a · human · **Sequence:** 103 of 148
- **Blocks:** only the instance it is raised for: the paid leg ticket that needs the unfunded cell, the re-run or the spend. It is scheduled for every paid leg ticket and is never a hard dependency: no `tickets.csv` row lists it.
- **Owner:** operator   **Scheduled:** trigger ticket T100 (LEG-0), re-checked at every leg ticket dispatch. The plan named two first instances: the OQ-02 leg-table amendment and any re-run outside the allowance. Amendment 1 adopted the OQ-02 amendment with no model run and no cell added (spec [§3.4.2](../2_canonical_spec.md#s3-4-2), line 946), so that instance draws nothing
- **Withheld until done:** claims on rows that need an unfunded new cell, a re-run outside the allowance, or spend beyond USD 162.
- **Deferrals so far:** 0   <!-- a second deferral stops the chain for an explicit operator choice -->
- **Readout:** `docs/build/readouts/HUMAN-H7.md` (from `templates/READOUT.md`)
- **Source:** Q-57; spec [§3.8](../2_canonical_spec.md#s3-8) line 1006 and line 1012; hand-off [§6](../decomposition-prompt.md#budget-r1), the last row.

> **Operator work — NOT an `implement-spec` input.** These are actions only the operator can
> take (account registration, procurement, outreach, a credential).
> An operator or authorized human record supplies the decision; an agent must not sign or assume silence is approval.
> Code tickets may proceed past this row only by opening D-rows that cite it and name the claims
> they withhold. The row itself is never skipped by default. Deferring it again needs the
> operator's explicit words: keep with a new date, amend the spec, or waive by ADR.

## Checklist
- [ ] At each leg ticket dispatch, check whether the leg needs a cell beyond the cap: a new cell (for example one for §3.4's recall residual, unfunded under §3.8 line 1012); a re-run outside the allowance (§3.8 line 1011: any re-run on LV-04, -06, -07, -09 or -13, and any GATE-LIVE-1 re-run, because the RERUN line is assigned to GATE-LIVE-0); or any spend beyond USD 162. <!-- tick with `date -u +%F` + evidence pointer when done -->
- [ ] Put each instance to the operator as one focused question: the leg, the cell or re-run, its run count, and its expected and ceiling cost against the reservation bound (§3.8 line 1009). No paid call is made for it before the answer; `STOP-PAID` stays.
- [ ] Record each answer verbatim in `docs/build/LEDGER.md § GATE DECISIONS` and append it to the readout.

## Exit criterion
Every instance raised up to GATE-G2 has the operator's recorded answer, or the readout records at GATE-G2 that none was raised. A declined instance withholds its claim: the row is reported from the runs that did happen and is never passed on a run that did not ([REQ-ARCH-1212](../2_canonical_spec.md#req-req-arch-1212)).

## DEFERRALS rule for tickets that run before this completes
A ticket that depends on this row but runs before it is ticked opens a `D-<TICKET>-<n>` row
(kind `P`) in `DEFERRALS.md` — why deferred = "H7 pending · withholds: <claim>", unblocked by =
"H7 · owner: <who> · trigger: <date -u +%F | ticket id>", how to verify — and reports "gate
pending": never a failure, never a fabricated pass, never a claim this row withholds (DEFERRALS
rule 5).
