# HUMAN-H14 — OBS-L3-004: release-gate register row

- **Kind:** human · **Phase:** release-gate · human · **Sequence:** 137 of 148
- **Blocks:** the first public release only, never the build. No chain row depends on it; round 1 publishes nothing ([REQ-ARCH-1210](../2_canonical_spec.md#req-req-arch-1210)).
- **Owner:** operator   **Scheduled:** trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit)
- **Withheld until done:** any publication the row governs.
- **Deferrals so far:** 0   <!-- a second deferral stops the chain for an explicit operator choice -->
- **Readout:** `docs/build/readouts/HUMAN-H14.md` (from `templates/READOUT.md`)
- **Source:** hand-off [§7.5](../decomposition-prompt.md#release-gate) and [§8.5](../decomposition-prompt.md#obl-by-round); [`build-owned-rows.csv`](../decomposition-prompt_artifacts/build-owned-rows.csv) line 554 (OBS-L3-004: the first public release gate, and before any alternate installer support).

> **Operator work — NOT an `implement-spec` input.** These are actions only the operator can
> take (account registration, procurement, outreach, a credential).
> An operator or authorized human record supplies the decision; an agent must not sign or assume silence is approval.
> Code tickets may proceed past this row only by opening D-rows that cite it and name the claims
> they withhold. The row itself is never skipped by default. Deferring it again needs the
> operator's explicit words: keep with a new date, amend the spec, or waive by ADR.

## Checklist
- [ ] At the release gate, the evidence the register row OBS-L3-004 requires is presented, for the first release and before any alternate installer support. <!-- tick with `date -u +%F` + evidence pointer when done -->
- [ ] The operator dispositions OBS-L3-004, and the readout records the words.

## Exit criterion
Before any publication the row governs, the operator's disposition of OBS-L3-004 is recorded verbatim.

## DEFERRALS rule for tickets that run before this completes
A ticket that depends on this row but runs before it is ticked opens a `D-<TICKET>-<n>` row
(kind `P`) in `DEFERRALS.md` — why deferred = "H14 pending · withholds: <claim>", unblocked by =
"H14 · owner: <who> · trigger: <date -u +%F | ticket id>", how to verify — and reports "gate
pending": never a failure, never a fabricated pass, never a claim this row withholds (DEFERRALS
rule 5).
