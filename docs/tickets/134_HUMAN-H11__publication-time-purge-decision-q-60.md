# HUMAN-H11 — Publication-time purge decision (Q-60, Q-62; FND-O4-014)

- **Kind:** human · **Phase:** release-gate · human · **Sequence:** 134 of 148
- **Blocks:** the first public release only, never the build. No chain row depends on it; round 1 publishes nothing ([REQ-ARCH-1210](../2_canonical_spec.md#req-req-arch-1210)).
- **Owner:** operator   **Scheduled:** trigger GATE-G2 (the first operator-approved public release gate follows a round's live exit)
- **Withheld until done:** any publication; the REQ-ARCH-1504 exemptions hold until then.
- **Deferrals so far:** 0   <!-- a second deferral stops the chain for an explicit operator choice -->
- **Readout:** `docs/build/readouts/HUMAN-H11.md` (from `templates/READOUT.md`)
- **Source:** Q-74; hand-off [§7.5](../decomposition-prompt.md#release-gate) and [§4.5](../decomposition-prompt.md#inv-confidentiality) item 4; spec [Appendix B.4](../2_canonical_spec.md#appx-b4).

> **Operator work — NOT an `implement-spec` input.** These are actions only the operator can
> take (account registration, procurement, outreach, a credential).
> An operator or authorized human record supplies the decision; an agent must not sign or assume silence is approval.
> Code tickets may proceed past this row only by opening D-rows that cite it and name the claims
> they withhold. The row itself is never skipped by default. Deferring it again needs the
> operator's explicit words: keep with a new date, amend the spec, or waive by ADR.

## Checklist
- [ ] The operator decides the publication-time purge (Q-60, Q-62; FND-O4-014) item by item, over the five items hand-off §7.5 lists: A1's hash record line; the landscape lines; the frozen carriers in A4 and I1; the three pre-Q-60 tracked records that REQ-ARCH-1504 exempts by location; and the digests of other local-only files in pre-Q-60 records. <!-- tick with `date -u +%F` + evidence pointer when done -->
- [ ] Each decision is recorded verbatim in the readout.
- [ ] No build context opens the term list or `local-only-docs/`, or hashes a local-only file, to prepare this decision (hand-off §4.5 item 4 and [§7.6](../decomposition-prompt.md#obs-007); manifest § Cross-cutting invariants, **confidentiality**).

## Exit criterion
Before any publication, the operator's decision on each of the five items is recorded verbatim.

## DEFERRALS rule for tickets that run before this completes
A ticket that depends on this row but runs before it is ticked opens a `D-<TICKET>-<n>` row
(kind `P`) in `DEFERRALS.md` — why deferred = "H11 pending · withholds: <claim>", unblocked by =
"H11 · owner: <who> · trigger: <date -u +%F | ticket id>", how to verify — and reports "gate
pending": never a failure, never a fabricated pass, never a claim this row withholds (DEFERRALS
rule 5).
