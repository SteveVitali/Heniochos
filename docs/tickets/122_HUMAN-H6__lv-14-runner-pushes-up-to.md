# HUMAN-H6 — LV-14 runner pushes (up to 3), one focused question each

- **Kind:** human · **Phase:** 1b · human · **Sequence:** 122 of 148
- **Blocks:** T120, its LV-14 half. It never blocks round-1 exit ([REQ-ARCH-1502](../2_canonical_spec.md#req-req-arch-1502) (2)).
- **Owner:** operator   **Scheduled:** before each LV-14 run, up to three
- **Withheld until done:** Windows refusal evidence (OBS-X4-004).
- **Deferrals so far:** 0   <!-- a second deferral stops the chain for an explicit operator choice -->
- **Readout:** `docs/build/readouts/HUMAN-H6.md` (from `templates/READOUT.md`)
- **Source:** Q-58; OBS-X4-004; [REQ-ARCH-1306](../2_canonical_spec.md#req-req-arch-1306); spec [§3.7](../2_canonical_spec.md#s3-7); hand-off [§6](../decomposition-prompt.md#budget-r1) and [§7.1](../decomposition-prompt.md#linux-windows); the OQ-22 answer, verbatim in [`a1-operator-answers.md`](../2_canonical_spec_artifacts/a1-operator-answers.md) line 35.

> **Operator work — NOT an `implement-spec` input.** These are actions only the operator can
> take (account registration, procurement, outreach, a credential).
> An operator or authorized human record supplies the decision; an agent must not sign or assume silence is approval.
> Code tickets may proceed past this row only by opening D-rows that cite it and name the claims
> they withhold. The row itself is never skipped by default. Deferring it again needs the
> operator's explicit words: keep with a new date, amend the spec, or waive by ADR.

## Checklist
- [ ] Push 1: the same per-push question as HUMAN-H5, for the Windows typed-refusal job (hand-off §6): model-free, no secrets, at most 5 minutes, on its own runner branch, used once (manifest § Operating rules, project rule 2). The post-run checks are recorded in the readout. <!-- tick with `date -u +%F` + evidence pointer when done -->
- [ ] Push 2, only if the operator is asked again: the same question on a new, never-used branch.
- [ ] Push 3, only if the operator is asked again: the same question on a new, never-used branch.
- [ ] Record any engine start failure on the Windows runner as the OQ-22 answer directs, verbatim: "Record 'refusal unverified' (Recommended)" — option text: "A start failure is recorded as 'refusal unverified'; Windows stays a declared lower tier; no extra jobs."

## Exit criterion
Each push the operator was asked about is answered and recorded verbatim. Without a passing run, Windows stays a declared lower tier with refusal unverified (`live-legs.csv` line 15, the LV-14 hold).

## DEFERRALS rule for tickets that run before this completes
A ticket that depends on this row but runs before it is ticked opens a `D-<TICKET>-<n>` row
(kind `P`) in `DEFERRALS.md` — why deferred = "H6 pending · withholds: <claim>", unblocked by =
"H6 · owner: <who> · trigger: <date -u +%F | ticket id>", how to verify — and reports "gate
pending": never a failure, never a fabricated pass, never a claim this row withholds (DEFERRALS
rule 5).
