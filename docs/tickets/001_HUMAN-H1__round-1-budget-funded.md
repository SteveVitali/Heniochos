# HUMAN-H1 — Round-1 budget (funded)

- **Kind:** human · **Phase:** 1a · human · **Sequence:** 1 of 148
- **Blocks:** nothing: it records the funding (the plan). `tickets.csv` lists it as a dependency of T101, T115, T116, T117, T118 and T120.
- **Owner:** operator   **Scheduled:** trigger SETUP
- **Withheld until done:** none beyond Q-57: no paid job runs without its own per-gate release (HUMAN-H3, HUMAN-H4) or its own runner-push answer (HUMAN-H5, HUMAN-H6).
- **Deferrals so far:** 0   <!-- a second deferral stops the chain for an explicit operator choice -->
- **Readout:** `docs/build/readouts/HUMAN-H1.md` (from `templates/READOUT.md`)
- **Source:** Q-57; spec [§3.8](../2_canonical_spec.md#s3-8) lines 994–996; hand-off [§6](../decomposition-prompt.md#budget-r1), the round-1 budget row.

> **Operator work — NOT an `implement-spec` input.** These are actions only the operator can
> take (account registration, procurement, outreach, a credential).
> An operator or authorized human record supplies the decision; an agent must not sign or assume silence is approval.
> Code tickets may proceed past this row only by opening D-rows that cite it and name the claims
> they withhold. The row itself is never skipped by default. Deferring it again needs the
> operator's explicit words: keep with a new date, amend the spec, or waive by ADR.

## Checklist
- [ ] Record Q-57's build-round-1 funding as spec §3.8 lines 994–996 state it: the cap at list price, the run-equivalents it covers and the Q-58 runner lines, outside the Q-17 research cap. Hand-off §6 asks nothing further of the operator here. <!-- tick with `date -u +%F` + evidence pointer when done -->
- [ ] Record its conditions by reference: §3.8 lines 1001–1006 ([REQ-ARCH-1305](../2_canonical_spec.md#req-req-arch-1305)) and the reservation-bound accounting basis, §3.8 line 1009.
- [ ] State in the readout that this row releases no money and spends nothing: each share is released by HUMAN-H3 or HUMAN-H4, and each runner push by HUMAN-H5 or HUMAN-H6.

## Exit criterion
The readout records the funding and its conditions, cited to DECISIONS Q-57 and spec §3.8, and each box is ticked from the operator's words or from the ledger's record of them.

## DEFERRALS rule for tickets that run before this completes
A ticket that depends on this row but runs before it is ticked opens a `D-<TICKET>-<n>` row
(kind `P`) in `DEFERRALS.md` — why deferred = "H1 pending · withholds: <claim>", unblocked by =
"H1 · owner: <who> · trigger: <date -u +%F | ticket id>", how to verify — and reports "gate
pending": never a failure, never a fabricated pass, never a claim this row withholds (DEFERRALS
rule 5).
