# HUMAN-H5 — LV-12 runner pushes (up to 3), one focused question each

- **Kind:** human · **Phase:** 1b · human · **Sequence:** 121 of 148
- **Blocks:** T120, its LV-12 half. It never blocks round-1 exit: T120 is not an ancestor of GATE-G2 ([REQ-ARCH-1502](../2_canonical_spec.md#req-req-arch-1502) (2)).
- **Owner:** operator   **Scheduled:** before each LV-12 run, up to three
- **Withheld until done:** the Linux claim; the 15 LV-12 rows stay `platform-held`.
- **Deferrals so far:** 0   <!-- a second deferral stops the chain for an explicit operator choice -->
- **Readout:** `docs/build/readouts/HUMAN-H5.md` (from `templates/READOUT.md`)
- **Source:** Q-58; Q-66; [REQ-ARCH-1306](../2_canonical_spec.md#req-req-arch-1306); spec [§3.4.1](../2_canonical_spec.md#s3-4-1) (the LV-12 item) and [§3.7](../2_canonical_spec.md#s3-7); hand-off [§6](../decomposition-prompt.md#budget-r1) and [§7.1](../decomposition-prompt.md#linux-windows).

> **Operator work — NOT an `implement-spec` input.** These are actions only the operator can
> take (account registration, procurement, outreach, a credential).
> An operator or authorized human record supplies the decision; an agent must not sign or assume silence is approval.
> Code tickets may proceed past this row only by opening D-rows that cite it and name the claims
> they withhold. The row itself is never skipped by default. Deferring it again needs the
> operator's explicit words: keep with a new date, amend the spec, or waive by ADR.

## Checklist
- [ ] Push 1: one focused question with the content hand-off §6 lists for an LV-12 push (the exact source and workflow commits, an independent exact-commit review, the pre-push rechecks and a `STOP-PAID` release scoped to that run), on a new branch `codex/x4-lv12-<n>` with an n never used before. The post-run checks hand-off §6 lists are recorded in the readout. Model-free, no secrets, at most 30 minutes. <!-- tick with `date -u +%F` + evidence pointer when done -->
- [ ] Push 2, only if the operator is asked again: the same question on a new, never-used branch.
- [ ] Push 3, only if the operator is asked again: the same question on a new, never-used branch. The three consumed spike branches are never pushed or re-created (manifest § Operating rules, project rule 2).

## Exit criterion
LV-12 passes within the pushes the operator answered, or three pushes are answered (run or declined) without a pass. Then Linux stays a declared, unverified tier and the 15 LV-12 rows are reported `platform-held` (§3.4.1; [REQ-ARCH-1502](../2_canonical_spec.md#req-req-arch-1502) (2)). Each question and answer is recorded verbatim.

## DEFERRALS rule for tickets that run before this completes
A ticket that depends on this row but runs before it is ticked opens a `D-<TICKET>-<n>` row
(kind `P`) in `DEFERRALS.md` — why deferred = "H5 pending · withholds: <claim>", unblocked by =
"H5 · owner: <who> · trigger: <date -u +%F | ticket id>", how to verify — and reports "gate
pending": never a failure, never a fabricated pass, never a claim this row withholds (DEFERRALS
rule 5).
