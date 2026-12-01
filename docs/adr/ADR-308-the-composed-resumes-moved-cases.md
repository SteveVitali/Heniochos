# ADR-308: The composed resume's moved cases and its interim action table

- **Status:** Accepted
- **Date:** 2026-12-01
- **Ticket:** T94f
- **Requirement ids:** REQ-DX-110, as a part (T94f's records).
- **Spec:** §12.6. Amends ADR-307 decisions 8, 9 and 15 and its Revisit trigger, by the coordinator's worker ruling 3 for T94f (`docs/planning/work/_coordinator/2026-12-01-T94f-worker-ruling-3.txt`, SHA256 `a7181e067c85b967678d46b7150b7f2b9be45b1cce03ea7184e084c219a32e2f`). ADR-307 is frozen once committed (BM-ADR-01), so its corrections are this record.

## Context

T94f landed the composed run's resume with an action table that refuses every re-execution typed, and with several AC3 and AC5 cases not shown. ADR-307 decision 8 marked materialise's `rematerialize` and the test command's re-execution for REC.2, though deliverable 3 names both; a contract deliverable does not go to REC.2 by a worker's decision (ruling 3, point 2).

## Decision

1. **Decision 8, amended.** The action table's typed refusal (`recovery_unsupported`, naming the tool) is accepted as T94f's interim C0 behaviour: it fails closed, so recovery surfaces each in-doubt effect and re-executes nothing (ruling 3, point 1). The table's three executes land together at T94n (D-T94f-2): the built-ins' re-executed edit (worker ruling 1 for T94f), materialise's `rematerialize` and the test command's re-execution. Neither of the latter two is REC.2's.
2. **Decision 9, corrected.** The `sandbox` version is 0.8.0, a major, because `MACOS_BACKEND_VERSION`'s literal is in its API report; 0.7.1 was the first record and failed REQ-DX-167.
3. **Decision 15, extended** (ruling 3, point 3; D-T94f-2). Moved to T94n, each with its mutant:
   - the action table's `execute` through `rematerialize` and through the test command's re-execution;
   - from AC3: the crash-reconstructed stop (`driverStop: "crashed"`, `reconstructed: true`); re-dispatch through the revalidator, with the revoked-grant denial and the unfenced repeat denied `revalidation-failed`, `stop_evidence_unrecorded`; the fence record's read-back over the stand-in fence, with an uncommitted one reading `stop_evidence_unrecorded`; the refused hand-over's recurrence, with the lease released and the run left open; a resumed `any` run with no probe report refused at its first command-path call; an open materialisation reading `recovery_required` until recovery settles it; the checkpoint case over the composition; deliverable 3's mutants list;
   - from AC5: the usage charge and the release at its bound; the gap record (`egress.journal.gap` first after an unclean end); the durable spill handle's refold (`out:1` after the resume, then `out:2`).
   They are `sdk`-only, so if T94n overflows they are the first to move to T94o.
4. **The Revisit trigger, amended.** T94n binding the action table's three executes replaces its refusals; the action table's refusals leave ADR-307's REC.2 list, and D-T94f-1's reading (8) is withdrawn by its appended note.

## Consequences

- D-T94f-2 (kind H, T94n) holds the moved cases; D-T48-3, D-T61-4, D-T63-3 and D-T77a-1 carry correcting notes.
- Until T94n, an in-doubt effect on a composed resume is surfaced, never re-executed.

## Alternatives considered

- **Editing ADR-307 in place:** refused by the build-memory history check, since ADR-307 is committed on the ticket's branch and frozen.

## Revisit trigger

T94n's landing of D-T94f-2.
