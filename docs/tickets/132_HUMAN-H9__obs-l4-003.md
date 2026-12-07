# HUMAN-H9 — OBS-L4-003: maintainer and security staffing and the private reporting route

- **Kind:** human · **Phase:** release-gate · human · **Sequence:** 132 of 148
- **Blocks:** the first public release only, never the build. No chain row depends on it; round 1 publishes nothing ([REQ-ARCH-1210](../2_canonical_spec.md#req-req-arch-1210)).
- **Owner:** operator   **Scheduled:** trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit)
- **Withheld until done:** any publication; the security-contact claim.
- **Deferrals so far:** 0   <!-- a second deferral stops the chain for an explicit operator choice -->
- **Readout:** `docs/build/readouts/HUMAN-H9.md` (from `templates/READOUT.md`)
- **Source:** Q-74; hand-off [§7.5](../decomposition-prompt.md#release-gate); [`build-owned-rows.csv`](../decomposition-prompt_artifacts/build-owned-rows.csv) line 557 (OBS-L4-003).

> **Operator work — NOT an `implement-spec` input.** These are actions only the operator can
> take (account registration, procurement, outreach, a credential).
> An operator or authorized human record supplies the decision; an agent must not sign or assume silence is approval.
> Code tickets may proceed past this row only by opening D-rows that cite it and name the claims
> they withhold. The row itself is never skipped by default. Deferring it again needs the
> operator's explicit words: keep with a new date, amend the spec, or waive by ADR.

## Checklist
- [ ] Maintainer staffing is named by the operator. <!-- tick with `date -u +%F` + evidence pointer when done -->
- [ ] Security staffing is named by the operator.
- [ ] The private reporting route is set up, and the readout records where it is.
- [ ] The register row OBS-L4-003 is dispositioned at the release gate, in the operator's words.

## Exit criterion
Before any publication, the staffing and the private reporting route are recorded, with the operator's disposition of OBS-L4-003 verbatim.

## DEFERRALS rule for tickets that run before this completes
A ticket that depends on this row but runs before it is ticked opens a `D-<TICKET>-<n>` row
(kind `P`) in `DEFERRALS.md` — why deferred = "H9 pending · withholds: <claim>", unblocked by =
"H9 · owner: <who> · trigger: <date -u +%F | ticket id>", how to verify — and reports "gate
pending": never a failure, never a fabricated pass, never a claim this row withholds (DEFERRALS
rule 5).

> Amended 2026-12-07: The conduct reporting contact and enforcement roles join this row, the operator's answer of 2026-11-20, "Fold into HUMAN-H9 (Recommended)" (LEDGER GATE DECISIONS). The contact and roles this row names also fill `CODE_OF_CONDUCT.md`'s placeholders.

> Amended 2026-12-07: The private reporting route is answered by the operator's answer of 2026-12-07, "Enable GitHub reporting (Recommended)" (addendum 29, item 41): GitHub's private vulnerability reporting is enabled on the repository, and `SECURITY.md` names it in words. This row keeps the named security contact, the maintainer and security staffing, the start of `SECURITY.md`'s disclosure and response targets, and the readout that records the route.
