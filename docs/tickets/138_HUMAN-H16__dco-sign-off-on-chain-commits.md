# HUMAN-H16 — DCO sign-off on chain commits (REQ-PLAT-601 re-homed to the release group)

- **Kind:** human · **Phase:** release-gate · human · **Sequence:** 138 of 148
- **Blocks:** the first public release only, never the build. No chain row depends on it; round 1 publishes nothing ([REQ-ARCH-1210](../2_canonical_spec.md#req-req-arch-1210)).
- **Owner:** operator   **Scheduled:** trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit)
- **Withheld until done:** any publication; no DCO claim on the chain history (OQ-17 answer).
- **Deferrals so far:** 0   <!-- a second deferral stops the chain for an explicit operator choice -->
- **Readout:** `docs/build/readouts/HUMAN-H16.md` (from `templates/READOUT.md`)
- **Source:** the OQ-17 answer, verbatim in [`a1-operator-answers.md`](../2_canonical_spec_artifacts/a1-operator-answers.md) line 10; Amendment 1, A-05 ([`a1-operator-answers.md`](../2_canonical_spec_artifacts/a1-operator-answers.md) line 15); [REQ-PLAT-601](../2_canonical_spec.md#req-req-plat-601) (§13.3; [§3.6](../2_canonical_spec.md#s3-6), the release group; [REQ-ARCH-1502](../2_canonical_spec.md#req-req-arch-1502) (3)).

> **Operator work — NOT an `implement-spec` input.** These are actions only the operator can
> take (account registration, procurement, outreach, a credential).
> An operator or authorized human record supplies the decision; an agent must not sign or assume silence is approval.
> Code tickets may proceed past this row only by opening D-rows that cite it and name the claims
> they withhold. The row itself is never skipped by default. Deferring it again needs the
> operator's explicit words: keep with a new date, amend the spec, or waive by ADR.

## Checklist
- [ ] At the first public release gate, the operator decides how DCO sign-off applies to the chain's commits before anything is published. The OQ-17 answer, verbatim: "Defer to release gate (Recommended)" — option text: "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history." <!-- tick with `date -u +%F` + evidence pointer when done -->
- [ ] Amendment 1 re-homed the row under the operator's confirmation, verbatim: "Re-home to release group (Recommended)" — option text: "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit."
- [ ] [REQ-PLAT-601](../2_canonical_spec.md#req-req-plat-601) is reported `release-gate` until then and never blocks round-1 exit (§3.6; [REQ-ARCH-1502](../2_canonical_spec.md#req-req-arch-1502) (3)). Its owner in the index, T16, is unchanged.
- [ ] The decision is recorded verbatim in the readout.

## Exit criterion
Before any publication, the operator's DCO decision for the published history is recorded verbatim.

## DEFERRALS rule for tickets that run before this completes
A ticket that depends on this row but runs before it is ticked opens a `D-<TICKET>-<n>` row
(kind `P`) in `DEFERRALS.md` — why deferred = "H16 pending · withholds: <claim>", unblocked by =
"H16 · owner: <who> · trigger: <date -u +%F | ticket id>", how to verify — and reports "gate
pending": never a failure, never a fabricated pass, never a claim this row withholds (DEFERRALS
rule 5).
