# HUMAN-H2 — Provider-side spend limit on the model key

- **Kind:** human · **Phase:** 1a · human · **Sequence:** 102 of 148
- **Blocks:** every paid leg ticket: T101–T105 (GATE-LIVE-0) and T115–T119 and T121 (GATE-LIVE-1). T101, T115, T116, T117 and T118 list it directly (`tickets.csv`); the others wait through them. T120 is model-free and waits on no model-key row.
- **Owner:** operator   **Scheduled:** before the first paid leg ticket (T101)
- **Withheld until done:** every paid-leg result; without the limit each paid job is blocked ([REQ-ARCH-1305](../2_canonical_spec.md#req-req-arch-1305)).
- **Deferrals so far:** 0   <!-- a second deferral stops the chain for an explicit operator choice -->
- **Readout:** `docs/build/readouts/HUMAN-H2.md` (from `templates/READOUT.md`)
- **Source:** the Q-57 condition; [REQ-ARCH-1208](../2_canonical_spec.md#req-req-arch-1208) and [REQ-ARCH-1305](../2_canonical_spec.md#req-req-arch-1305); spec [§3.8](../2_canonical_spec.md#s3-8) line 1003; hand-off [§6](../decomposition-prompt.md#budget-r1).

> **Operator work — NOT an `implement-spec` input.** These are actions only the operator can
> take (account registration, procurement, outreach, a credential).
> An operator or authorized human record supplies the decision; an agent must not sign or assume silence is approval.
> Code tickets may proceed past this row only by opening D-rows that cite it and name the claims
> they withhold. The row itself is never skipped by default. Deferring it again needs the
> operator's explicit words: keep with a new date, amend the spec, or waive by ADR.

## Checklist
- [x] Set an external provider-side spend limit on the model key the paid legs use (hand-off §6; spec §3.8 line 1003). <!-- tick with `date -u +%F` + evidence pointer when done --> — ticked 2026-12-21: the operator's words in `docs/build/LEDGER.md § GATE DECISIONS` (HUMAN-H2, the rows of 2026-12-16T05:45:43Z, 05:49:09Z and 08:01:44Z; the confirmation of 2026-12-21T16:47:29Z) and `docs/build/readouts/HUMAN-H2.md`
- [x] Record in the readout that the limit is set: the provider, the date (`date -u +%F`) and the limit as the operator states it. The key is named by its environment variable only; no key value enters any file (manifest § Cross-cutting invariants, **secrets**). — ticked 2026-12-21: the operator's words in `docs/build/LEDGER.md § GATE DECISIONS` (HUMAN-H2, the rows of 2026-12-16T05:45:43Z, 05:49:09Z and 08:01:44Z; the confirmation of 2026-12-21T16:47:29Z) and `docs/build/readouts/HUMAN-H2.md`
- [x] Note that §3.8 line 1003 pairs this limit with per-job runner timeouts as hard bounds: a paid job without both stays blocked, with `STOP-PAID` in place (manifest § Operating rules, project rule 4). — ticked 2026-12-21: the operator's words in `docs/build/LEDGER.md § GATE DECISIONS` (HUMAN-H2, the rows of 2026-12-16T05:45:43Z, 05:49:09Z and 08:01:44Z; the confirmation of 2026-12-21T16:47:29Z) and `docs/build/readouts/HUMAN-H2.md`

## Exit criterion
The operator states that the limit is set, and the readout and `docs/build/LEDGER.md § GATE DECISIONS` record the words verbatim.

## DEFERRALS rule for tickets that run before this completes
A ticket that depends on this row but runs before it is ticked opens a `D-<TICKET>-<n>` row
(kind `P`) in `DEFERRALS.md` — why deferred = "H2 pending · withholds: <claim>", unblocked by =
"H2 · owner: <who> · trigger: <date -u +%F | ticket id>", how to verify — and reports "gate
pending": never a failure, never a fabricated pass, never a claim this row withholds (DEFERRALS
rule 5).
